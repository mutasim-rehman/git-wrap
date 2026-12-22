/**
 * Phase 3 visual verification — re-capture Phase 2 redesign shots + Phase 3 edge artifacts.
 */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = process.env.GITWRAP_BASE || "http://127.0.0.1:3000";
const OUT = "/opt/cursor/artifacts";

async function waitStory(page) {
  await page.waitForSelector("text=GitWrap", { timeout: 120_000 });
  await page.waitForFunction(() => !document.body.innerText.includes("Unwrapping"), null, {
    timeout: 120_000,
  });
  await page.waitForTimeout(500);
}

async function goToSlide(page, index) {
  const buttons = page.locator('button[aria-label^="Go to slide"]');
  await buttons.nth(index).click({ force: true });
  await page.waitForTimeout(700);
}

async function assertClean(page, label, errors) {
  const overflow = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
  }));
  if (overflow.sw > overflow.iw + 1) throw new Error(`overflow ${label} ${JSON.stringify(overflow)}`);
  if (errors.length) throw new Error(`console ${label}: ${errors.join(" | ")}`);
  console.log("ok", label, overflow);
}

async function captureExport(page, artifactLabel, formatLabel, outName, expected) {
  await page.getByRole("button", { name: artifactLabel, exact: true }).click();
  await page
    .locator("button")
    .filter({ hasText: new RegExp(`^${formatLabel}(\\s|\\d)`) })
    .first()
    .click();
  await page.waitForTimeout(600);
  const box = await page.evaluate(() => {
    const hidden = document.querySelector("div.pointer-events-none.fixed");
    const card = hidden?.querySelector(":scope > div > div");
    if (!card || !hidden) return null;
    hidden.style.left = "0px";
    hidden.style.top = "0px";
    hidden.style.zIndex = "9999";
    const rect = card.getBoundingClientRect();
    return { width: rect.width, height: rect.height, x: rect.x, y: rect.y };
  });
  if (!box) throw new Error(`export node missing for ${outName}`);
  await page.setViewportSize({
    width: Math.ceil(box.width) + 20,
    height: Math.ceil(box.height) + 20,
  });
  await page.waitForTimeout(150);
  await page.screenshot({
    path: `${OUT}/${outName}.png`,
    clip: {
      x: Math.max(0, box.x),
      y: Math.max(0, box.y),
      width: expected.width,
      height: expected.height,
    },
  });
  await page.evaluate(() => {
    const hidden = document.querySelector("div.pointer-events-none.fixed");
    if (hidden) {
      hidden.style.left = "-10000px";
      hidden.style.top = "0px";
    }
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  console.log("exported", outName, expected);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  // Phase 2 redesign re-verify on @mutasim-rehman
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto(`${BASE}/wrap/mutasim-rehman?year=2026`, { waitUntil: "networkidle" });
    await waitStory(page);
    const map = [
      [3, "p2-02-desktop-universe-packed"],
      [4, "p2-03-desktop-oss-starburst"],
      [5, "p2-04-desktop-identity-curved-patch"],
    ];
    for (const [idx, name] of map) {
      errors.length = 0;
      await goToSlide(page, idx);
      await assertClean(page, name, errors);
      await page.screenshot({ path: `${OUT}/${name}.png` });
      console.log("saved", name);
    }
    errors.length = 0;
    const slides = await page.locator('button[aria-label^="Go to slide"]').count();
    await goToSlide(page, slides - 1);
    await page.waitForSelector("text=Share studio", { timeout: 30_000 });
    await assertClean(page, "p2-05-desktop-share-studio", errors);
    await page.screenshot({ path: `${OUT}/p2-05-desktop-share-studio.png` });

    await captureExport(page, "Year in Review", "Square", "p2-10-export-year-square", {
      width: 1080,
      height: 1080,
    });
    await captureExport(page, "Identity Crest", "Story", "p2-11-export-identity-story", {
      width: 1080,
      height: 1920,
    });
    await captureExport(page, "Peak Discovery", "Landscape", "p2-12-export-discovery-landscape", {
      width: 1200,
      height: 630,
    });
    await ctx.close();
  }

  // Analytics
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto(`${BASE}/wrap/mutasim-rehman?year=2026&mode=analytics`, {
      waitUntil: "networkidle",
    });
    await page.waitForSelector("text=Developer intelligence", { timeout: 90_000 });
    await page.waitForTimeout(600);
    await assertClean(page, "p2-06-desktop-analytics-dashboard", errors);
    await page.screenshot({ path: `${OUT}/p2-06-desktop-analytics-dashboard.png` });
    await ctx.close();
  }

  // Mobile Phase 2
  {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${BASE}/wrap/mutasim-rehman?year=2026`, { waitUntil: "networkidle" });
    await waitStory(page);
    errors.length = 0;
    await goToSlide(page, 5);
    await assertClean(page, "p2-08-mobile-identity-curved-patch", errors);
    await page.screenshot({ path: `${OUT}/p2-08-mobile-identity-curved-patch.png` });
    errors.length = 0;
    const slides = await page.locator('button[aria-label^="Go to slide"]').count();
    await goToSlide(page, slides - 1);
    await page.waitForSelector("text=Share studio", { timeout: 30_000 });
    await assertClean(page, "p2-09-mobile-share-studio", errors);
    await page.screenshot({ path: `${OUT}/p2-09-mobile-share-studio.png` });
    await ctx.close();
  }

  await browser.close();
  console.log("Phase 3 redesign screenshots complete");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
