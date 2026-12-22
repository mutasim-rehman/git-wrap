/**
 * Phase 4 polish verification captures.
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
  await page.locator('button[aria-label^="Go to slide"]').nth(index).click({ force: true });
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
  await page.waitForTimeout(700);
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
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });

  await page.goto(`${BASE}/wrap/mutasim-rehman?year=2026`, { waitUntil: "networkidle" });
  await waitStory(page);

  errors.length = 0;
  await goToSlide(page, 3);
  await assertClean(page, "p4-01-desktop-universe-clean", errors);
  await page.screenshot({ path: `${OUT}/p4-01-desktop-universe-clean.png` });

  errors.length = 0;
  await goToSlide(page, 4);
  await assertClean(page, "p4-02-desktop-oss-starburst-clean", errors);
  await page.screenshot({ path: `${OUT}/p4-02-desktop-oss-starburst-clean.png` });

  errors.length = 0;
  const slides = await page.locator('button[aria-label^="Go to slide"]').count();
  await goToSlide(page, slides - 1);
  await page.waitForSelector("text=Share studio", { timeout: 30_000 });
  await assertClean(page, "p4-03-desktop-share-studio-clean", errors);
  await page.screenshot({ path: `${OUT}/p4-03-desktop-share-studio-clean.png` });

  await captureExport(page, "Year in Review", "Square", "p4-04-export-year-square-clean", {
    width: 1080,
    height: 1080,
  });
  await captureExport(page, "Year in Review", "Story", "p4-05-export-year-story-clean", {
    width: 1080,
    height: 1920,
  });
  await captureExport(page, "Achievement Patch", "Square", "p4-06-export-achievement-square-clean", {
    width: 1080,
    height: 1080,
  });

  // Mobile overflow smoke on universe + share
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const mpage = await mobile.newPage();
  const merrors = [];
  mpage.on("pageerror", (e) => merrors.push(String(e)));
  await mpage.goto(`${BASE}/wrap/mutasim-rehman?year=2026`, { waitUntil: "networkidle" });
  await waitStory(mpage);
  await goToSlide(mpage, 3);
  await assertClean(mpage, "mobile-universe", merrors);
  await goToSlide(mpage, 4);
  await assertClean(mpage, "mobile-oss", merrors);
  const mslides = await mpage.locator('button[aria-label^="Go to slide"]').count();
  await goToSlide(mpage, mslides - 1);
  await mpage.waitForSelector("text=Share studio", { timeout: 30_000 });
  await assertClean(mpage, "mobile-share", merrors);
  await mobile.close();

  await ctx.close();
  await browser.close();
  console.log("Phase 4 screenshots complete");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
