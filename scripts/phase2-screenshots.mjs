import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
// html-to-image runs in browser; for export captures we render ShareCard via page.

const BASE = process.env.GITWRAP_BASE || "http://127.0.0.1:3000";
const OUT = "/opt/cursor/artifacts";

async function waitStory(page) {
  await page.waitForSelector("text=GitWrap", { timeout: 90_000 });
  await page.waitForFunction(() => !document.body.innerText.includes("Unwrapping"), null, {
    timeout: 90_000,
  });
  await page.waitForTimeout(500);
}

async function goToSlide(page, index) {
  const buttons = page.locator('button[aria-label^="Go to slide"]');
  await buttons.nth(index).click({ force: true });
  await page.waitForTimeout(800);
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

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  // Desktop story slides
  {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto(`${BASE}/wrap/mutasim-rehman?year=2026`, { waitUntil: "networkidle" });
    await waitStory(page);

    const map = [
      [0, "p2-01-desktop-opening-bold"],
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

    // Finale / share studio
    errors.length = 0;
    const slides = await page.locator('button[aria-label^="Go to slide"]').count();
    await goToSlide(page, slides - 1);
    await page.waitForSelector("text=Share studio", { timeout: 30_000 });
    await assertClean(page, "p2-05-desktop-share-studio", errors);
    await page.screenshot({ path: `${OUT}/p2-05-desktop-share-studio.png` });
    console.log("saved p2-05-desktop-share-studio");

    await ctx.close();
  }

  // Analytics
  {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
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
    await page.waitForTimeout(800);
    await assertClean(page, "p2-06-desktop-analytics-dashboard", errors);
    await page.screenshot({ path: `${OUT}/p2-06-desktop-analytics-dashboard.png` });
    console.log("saved p2-06-desktop-analytics-dashboard");
    await ctx.close();
  }

  // Mobile
  {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    });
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
    await assertClean(page, "p2-07-mobile-universe-packed", errors);
    await page.screenshot({ path: `${OUT}/p2-07-mobile-universe-packed.png` });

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

  // Export PNGs via page evaluation of html-to-image on offscreen cards
  {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/wrap/mutasim-rehman?year=2026`, { waitUntil: "networkidle" });
    await waitStory(page);
    const slides = await page.locator('button[aria-label^="Go to slide"]').count();
    await goToSlide(page, slides - 1);
    await page.waitForSelector("text=Share studio", { timeout: 30_000 });

    // Select Year + Square and download via click — then capture from export node using toPng in page
    // Prefer rendering the hidden export node dimensions via screenshot of scaled preview after selecting types.

    async function captureExport(artifactLabel, formatLabel, outName, expected) {
      await page.getByRole("button", { name: artifactLabel, exact: true }).click();
      // Format buttons stack label + ratio ("Square" / "1:1") — text may be Square1:1.
      await page
        .locator("button")
        .filter({ hasText: new RegExp(`^${formatLabel}(\\s|\\d)`) })
        .first()
        .click();
      await page.waitForTimeout(700);

      const box = await page.evaluate(() => {
        const hidden = document.querySelector("div.pointer-events-none.fixed");
        const card = hidden?.querySelector(":scope > div > div");
        if (!card) return null;
        const host = hidden;
        host.style.left = "0px";
        host.style.top = "0px";
        host.style.zIndex = "9999";
        host.style.pointerEvents = "none";
        const rect = card.getBoundingClientRect();
        return { width: rect.width, height: rect.height, x: rect.x, y: rect.y };
      });
      if (!box) throw new Error(`export node missing for ${outName}`);
      await page.setViewportSize({
        width: Math.ceil(box.width) + 20,
        height: Math.ceil(box.height) + 20,
      });
      await page.waitForTimeout(200);
      await page.screenshot({
        path: `${OUT}/${outName}.png`,
        clip: {
          x: Math.max(0, box.x),
          y: Math.max(0, box.y),
          width: expected.width,
          height: expected.height,
        },
      });
      // Reset host offscreen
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

    await captureExport("Year in Review", "Square", "p2-10-export-year-square", {
      width: 1080,
      height: 1080,
    });
    await captureExport("Identity Crest", "Story", "p2-11-export-identity-story", {
      width: 1080,
      height: 1920,
    });
    await captureExport("Peak Discovery", "Landscape", "p2-12-export-discovery-landscape", {
      width: 1200,
      height: 630,
    });

    await ctx.close();
  }

  await browser.close();
  console.log("Phase 2 screenshots complete");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
