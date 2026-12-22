import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const BASE = process.env.GITWRAP_BASE ?? "http://127.0.0.1:3000";
const OUT = process.env.ARTIFACT_DIR ?? "/opt/cursor/artifacts";
const PROFILES = (process.env.PROFILES ?? "mutasim-rehman,torvalds").split(",");
const YEAR = process.env.YEAR ?? "2026";

async function waitForWrap(page) {
  await page.waitForFunction(
    () => {
      const text = document.body?.innerText ?? "";
      if (/rate.?limit|Could not load|No GitHub user|This wrap could not/i.test(text)) {
        return "error";
      }
      if (/Unwrapping|Loading GitWrap/i.test(text)) return false;
      // Progress bar buttons appear once story loads
      const buttons = document.querySelectorAll('button[aria-label^="Go to slide"]');
      return buttons.length >= 2 ? "ready" : false;
    },
    { timeout: 180_000 },
  );
  const state = await page.evaluate(() => {
    const text = document.body?.innerText ?? "";
    if (/rate.?limit|Could not load|No GitHub user|This wrap could not/i.test(text)) return "error";
    return "ready";
  });
  if (state === "error") {
    throw new Error(`Wrap failed to load: ${(await page.locator("main").innerText()).slice(0, 240)}`);
  }
}

async function goToSlide(page, index) {
  const button = page.locator(`button[aria-label="Go to slide ${index + 1}"]`);
  await button.click({ force: true });
  await page.waitForTimeout(500);
}

async function slideCount(page) {
  return page.locator('button[aria-label^="Go to slide"]').count();
}

async function pause(page) {
  const pauseBtn = page.getByRole("button", { name: /Pause|Play/ });
  if (await pauseBtn.count()) {
    const label = await pauseBtn.first().getAttribute("aria-label");
    if (label?.includes("Pause")) await pauseBtn.first().click();
  }
}

async function captureProfile(browser, login) {
  const results = [];
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });

  const deskPage = await desktop.newPage();
  const consoleErrors = [];
  deskPage.on("pageerror", (err) => consoleErrors.push(String(err)));
  deskPage.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  const url = `${BASE}/wrap/${encodeURIComponent(login)}?year=${YEAR}`;
  console.log(`Loading ${url}`);
  await deskPage.goto(url, { waitUntil: "networkidle", timeout: 120_000 });
  await waitForWrap(deskPage);
  await pause(deskPage);

  const count = await slideCount(deskPage);
  console.log(`${login}: ${count} slides`);

  // Map slide indices by peeking at kicker / content
  const slideMeta = [];
  for (let i = 0; i < count; i += 1) {
    await goToSlide(deskPage, i);
    const text = await deskPage.locator("main").innerText();
    const head = text.split("\n").slice(0, 8).join(" | ");
    slideMeta.push({ i, head });
  }
  console.log(JSON.stringify(slideMeta, null, 2));

  const wanted = [
    { key: "landscape", match: /Contribution landscape|weekly pace|waveform/i },
    { key: "fingerprint", match: /Developer fingerprint|Cadence|fingerprint/i },
    { key: "galaxy", match: /Project DNA|lifecycle|flagship|launched/i },
    { key: "collab", match: /Collaboration network|external repositories/i },
    { key: "insight", match: /What stood out|Top discovery|pace shift/i },
    { key: "finale", match: /Discovery poster|Shareable|Square|Replay story/i },
    { key: "opening", match: /Your \d{4} on GitHub/i },
  ];

  const picked = new Map();
  for (const want of wanted) {
    const hit = slideMeta.find((s) => want.match.test(s.head));
    if (hit && !picked.has(want.key)) picked.set(want.key, hit.i);
  }
  // Always grab last as finale fallback
  if (!picked.has("finale")) picked.set("finale", count - 1);

  for (const [key, index] of picked) {
    await goToSlide(deskPage, index);
    await deskPage.waitForTimeout(700);
    const file = path.join(OUT, `${login}-desktop-${key}.png`);
    await deskPage.screenshot({ path: file, fullPage: false });
    results.push(file);
    console.log("saved", file);
  }

  // Export share square via download buttons on finale
  await goToSlide(deskPage, picked.get("finale"));
  await deskPage.waitForTimeout(800);
  const [download] = await Promise.all([
    deskPage.waitForEvent("download", { timeout: 60_000 }).catch(() => null),
    deskPage.getByRole("button", { name: /Download Square/i }).click(),
  ]);
  if (download) {
    const sharePath = path.join(OUT, `${login}-share-square.png`);
    await download.saveAs(sharePath);
    results.push(sharePath);
    console.log("saved", sharePath);
  } else {
    // Fallback: screenshot the preview
    const file = path.join(OUT, `${login}-share-square.png`);
    const preview = deskPage.locator('[data-testid="poster-preview"]');
    if (await preview.count()) {
      await preview.screenshot({ path: file });
      results.push(file);
      console.log("saved preview", file);
    }
  }

  // Mobile captures
  const mobPage = await mobile.newPage();
  await mobPage.goto(url, { waitUntil: "networkidle", timeout: 120_000 });
  await waitForWrap(mobPage);
  await pause(mobPage);
  const mobCount = await slideCount(mobPage);
  const mobileTargets = [
    { key: "opening", index: 0 },
    { key: "landscape", index: Math.min(2, mobCount - 1) },
    { key: "finale", index: mobCount - 1 },
  ];
  // Prefer matched slides when possible
  for (const [key, index] of picked) {
    if (key === "fingerprint" || key === "landscape") {
      mobileTargets.push({ key, index });
    }
  }
  const seen = new Set();
  for (const target of mobileTargets) {
    if (seen.has(target.key)) continue;
    seen.add(target.key);
    await goToSlide(mobPage, Math.min(target.index, mobCount - 1));
    await mobPage.waitForTimeout(600);
    const file = path.join(OUT, `${login}-mobile-${target.key}.png`);
    await mobPage.screenshot({ path: file, fullPage: false });
    results.push(file);
    console.log("saved", file);
  }

  await deskPage.close();
  await mobPage.close();
  await desktop.close();
  await mobile.close();

  return { login, results, consoleErrors, slideMeta, count };
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const all = [];
  for (const login of PROFILES) {
    try {
      all.push(await captureProfile(browser, login.trim()));
    } catch (error) {
      console.error(`FAILED ${login}:`, error);
      all.push({ login, error: String(error), results: [] });
    }
  }
  await browser.close();
  const report = path.join(OUT, "visual-capture-report.json");
  await writeFile(report, JSON.stringify(all, null, 2));
  console.log("report", report);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
