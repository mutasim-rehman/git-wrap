import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const BASE = "http://127.0.0.1:3000";
const OUT = "/opt/cursor/artifacts";

async function waitForWrap(page) {
  await page.waitForFunction(() => {
    const text = document.body?.innerText ?? "";
    if (/rate.?limit|Could not load|No GitHub user|This wrap could not/i.test(text)) return "error";
    if (/Unwrapping|Loading GitWrap/i.test(text)) return false;
    return document.querySelectorAll('button[aria-label^="Go to slide"]').length >= 2
      ? "ready"
      : false;
  }, { timeout: 180_000 });
  const text = await page.locator("main").innerText();
  if (/rate.?limit|Could not load|No GitHub user|This wrap could not/i.test(text)) {
    throw new Error(`Wrap failed: ${text.slice(0, 200)}`);
  }
}

async function go(page, index) {
  await page.locator(`button[aria-label="Go to slide ${index + 1}"]`).click({ force: true });
  await page.waitForTimeout(700);
}

async function findSlide(page, pattern) {
  const count = await page.locator('button[aria-label^="Go to slide"]').count();
  for (let i = 0; i < count; i += 1) {
    await go(page, i);
    const text = await page.locator("main").innerText();
    if (pattern.test(text)) return i;
  }
  return count - 1;
}

async function pause(page) {
  const btn = page.getByRole("button", { name: /Pause/ });
  if (await btn.count()) await btn.click();
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const report = { errors: [], files: [] };

  // --- mutasim desktop ---
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => report.errors.push(`mutasim: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error") report.errors.push(`mutasim console: ${m.text()}`);
    });
    await page.goto(`${BASE}/wrap/mutasim-rehman?year=2026`, {
      waitUntil: "networkidle",
      timeout: 180_000,
    });
    await waitForWrap(page);
    await pause(page);

    const badge = await page.locator("text=1 Issue").count();
    if (badge) report.errors.push("dev issue badge visible on production");

    const shots = [
      ["01-desktop-landscape-mutasim.png", /CONTRIBUTION LANDSCAPE/i],
      ["02-desktop-fingerprint-mutasim.png", /DEVELOPER FINGERPRINT/i],
      ["03-desktop-project-dna-mutasim.png", /PROJECT DNA/i],
      ["04-desktop-collab-network-mutasim.png", /COLLABORATION NETWORK|external repositories/i],
      ["05-desktop-discovery-poster-finale-mutasim.png", /DISCOVERY POSTER|Replay story/i],
    ];
    for (const [file, pattern] of shots) {
      const idx = await findSlide(page, pattern);
      await go(page, idx);
      await page.waitForTimeout(900);
      if (file.includes("finale")) {
        await page.waitForFunction(() => {
          const el = document.querySelector('[data-testid="poster-preview"]');
          if (!el) return false;
          const r = el.getBoundingClientRect();
          return r.width > 160 && r.height > 160;
        }, { timeout: 15_000 });
      }
      const dest = path.join(OUT, file);
      await page.screenshot({ path: dest, fullPage: false });
      report.files.push(dest);
      console.log("saved", dest);
    }

    // Share exports
    const finale = await findSlide(page, /DISCOVERY POSTER|Replay story/i);
    await go(page, finale);
    await page.waitForTimeout(800);
    for (const [label, file] of [
      ["Download Square", "09-share-square.png"],
      ["Download Story", "10-share-story.png"],
    ]) {
      const [download] = await Promise.all([
        page.waitForEvent("download", { timeout: 90_000 }),
        page.getByRole("button", { name: new RegExp(label, "i") }).click(),
      ]);
      const dest = path.join(OUT, file);
      await download.saveAs(dest);
      report.files.push(dest);
      console.log("saved", dest);
    }
    await ctx.close();
  }

  // --- mutasim mobile ---
  {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const page = await ctx.newPage();
    page.on("console", (m) => {
      if (m.type() === "error") report.errors.push(`mobile console: ${m.text()}`);
    });
    await page.goto(`${BASE}/wrap/mutasim-rehman?year=2026`, {
      waitUntil: "networkidle",
      timeout: 180_000,
    });
    await waitForWrap(page);
    await pause(page);

    for (const [file, pattern] of [
      ["06-mobile-landscape-mutasim.png", /CONTRIBUTION LANDSCAPE/i],
      ["07-mobile-fingerprint-mutasim.png", /DEVELOPER FINGERPRINT/i],
    ]) {
      const idx = await findSlide(page, pattern);
      await go(page, idx);
      await page.waitForTimeout(800);
      const dest = path.join(OUT, file);
      await page.screenshot({ path: dest, fullPage: false });
      report.files.push(dest);
      console.log("saved", dest);
    }
    await ctx.close();
  }

  // --- torvalds desktop fingerprint ---
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on("console", (m) => {
      if (m.type() === "error") report.errors.push(`torvalds console: ${m.text()}`);
    });
    await page.goto(`${BASE}/wrap/torvalds?year=2026`, {
      waitUntil: "networkidle",
      timeout: 180_000,
    });
    await waitForWrap(page);
    await pause(page);
    const idx = await findSlide(page, /DEVELOPER FINGERPRINT/i);
    await go(page, idx);
    await page.waitForTimeout(800);
    const dest = path.join(OUT, "08-desktop-fingerprint-torvalds-steady-craft.png");
    await page.screenshot({ path: dest, fullPage: false });
    report.files.push(dest);
    console.log("saved", dest);
    await ctx.close();
  }

  await browser.close();
  await writeFile(path.join(OUT, "cycle3-report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (report.errors.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
