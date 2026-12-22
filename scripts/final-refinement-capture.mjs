/**
 * Final visual refinement captures for @mutasim-rehman 2026.
 * Saves under /opt/cursor/artifacts/final-refinement/
 */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = process.env.GITWRAP_BASE || "http://127.0.0.1:3000";
const OUT = "/opt/cursor/artifacts/final-refinement";
const USER = "mutasim-rehman";

const MOBILE_SLIDES = [
  { file: "m-01-opening.png", match: /year of building|2026 · @/i, prefer: 0 },
  { file: "m-02-evolution.png", match: /evolution|jan 1–dec 22/i, prefer: 1 },
  { file: "m-03-peak-week.png", match: /peak week/i, prefer: 2 },
  { file: "m-04-project-universe.png", match: /project universe/i, prefer: 3 },
  { file: "m-05-open-source.png", match: /open-source footprint|beyond your own|external constellation/i, prefer: 4 },
  { file: "m-06-identity.png", match: /developer identity/i, prefer: 5 },
  { file: "m-07-collectibles.png", match: /collectibles unlocked/i, prefer: 6 },
  { file: "m-08-share-studio.png", match: /share studio|exhibition prints/i, prefer: 7 },
];

const DESKTOP_SLIDES = [
  { file: "d-03-peak-week.png", match: /peak week/i, prefer: 2 },
  { file: "d-04-project-universe.png", match: /project universe/i, prefer: 3 },
  { file: "d-05-open-source.png", match: /open-source footprint|beyond your own|external constellation/i, prefer: 4 },
  { file: "d-06-identity.png", match: /developer identity/i, prefer: 5 },
  { file: "d-07-collectibles.png", match: /collectibles unlocked/i, prefer: 6 },
  { file: "d-08-share-studio.png", match: /share studio|exhibition prints/i, prefer: 7 },
];

async function waitStory(page) {
  await page.waitForFunction(
    () => {
      const text = document.body?.innerText ?? "";
      return (
        text.length > 40 &&
        !text.includes("Unwrapping") &&
        !text.includes("Loading GitWrap") &&
        document.querySelectorAll('button[aria-label^="Go to slide"]').length >= 2
      );
    },
    null,
    { timeout: 180_000 },
  );
  await page.waitForTimeout(800);
}

async function goToSlide(page, index) {
  await page.locator('button[aria-label^="Go to slide"]').nth(index).click({ force: true });
  await page.waitForTimeout(1000);
}

async function pause(page) {
  const pauseBtn = page.getByRole("button", { name: /Pause|Play/ });
  if (await pauseBtn.count()) {
    const label = await pauseBtn.first().getAttribute("aria-label");
    if (label?.includes("Pause")) await pauseBtn.first().click();
  }
}

async function findSlide(page, slideCount, match, prefer) {
  if (typeof prefer === "number") return prefer;
  for (let i = 0; i < slideCount; i++) {
    await goToSlide(page, i);
    const text = await page.locator("body").innerText();
    if (match.test(text)) return i;
  }
  return slideCount - 1;
}

async function captureExports(page) {
  // Ensure Share Studio is visible (last slide typically)
  const slideCount = await page.locator('button[aria-label^="Go to slide"]').count();
  await goToSlide(page, slideCount - 1);
  await page.waitForTimeout(600);

  // Select Year artwork
  await page.getByRole("button", { name: /^Year$/i }).click().catch(() => {});
  await page.waitForTimeout(200);

  const exports = [
    { format: "Square", out: "export-square-1080x1080.png", w: 1080, h: 1080 },
    { format: "Story", out: "export-story-1080x1920.png", w: 1080, h: 1920 },
    { format: "Wide", out: "export-landscape-1200x630.png", w: 1200, h: 630 },
  ];

  for (const exp of exports) {
    await page
      .locator("button")
      .filter({ hasText: new RegExp(`${exp.format}[\\s\\S]*\\d`, "i") })
      .first()
      .click();
    await page.waitForTimeout(900);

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
    if (!box) throw new Error(`export node missing for ${exp.out}`);

    await page.setViewportSize({
      width: Math.ceil(box.width) + 40,
      height: Math.ceil(box.height) + 40,
    });
    await page.waitForTimeout(250);
    await page.screenshot({
      path: `${OUT}/${exp.out}`,
      clip: {
        x: Math.max(0, box.x),
        y: Math.max(0, box.y),
        width: exp.w,
        height: exp.h,
      },
    });
    await page.evaluate(() => {
      const hidden = document.querySelector("div.pointer-events-none.fixed");
      if (hidden) {
        hidden.style.left = "-10000px";
        hidden.style.top = "0px";
      }
    });
    console.log("exported", exp.out);
  }
}

async function captureSet(browser, viewport, files, label) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: viewport.width <= 400 ? 2 : 1,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });

  await page.goto(`${BASE}/u/${USER}?year=2026`, { waitUntil: "networkidle", timeout: 180_000 });
  await waitStory(page);
  await pause(page);

  const slideCount = await page.locator('button[aria-label^="Go to slide"]').count();
  console.log(label, "slides", slideCount);

  for (const cap of files) {
    errors.length = 0;
    const idx = await findSlide(page, slideCount, cap.match, cap.prefer);
    await goToSlide(page, Math.min(idx, slideCount - 1));
    await page.waitForTimeout(500);
    if (errors.length) {
      console.warn("console noise", cap.file, errors.slice(0, 3));
    }
    await page.screenshot({ path: `${OUT}/${cap.file}` });
    console.log("saved", cap.file, "slide", idx);
  }

  if (label === "desktop") {
    // Restore viewport before export capture (exports resize page)
    await captureExports(page);
  }

  await ctx.close();
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  await captureSet(browser, { width: 390, height: 844 }, MOBILE_SLIDES, "mobile");
  await captureSet(browser, { width: 1440, height: 900 }, DESKTOP_SLIDES, "desktop");

  await browser.close();
  console.log("final-refinement complete →", OUT);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
