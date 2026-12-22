/**
 * Pass 2 launch verification: mobile story walkthrough + exports + OG card.
 */
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";

const BASE = process.env.GITWRAP_BASE || "http://127.0.0.1:3000";
const OUT = "/opt/cursor/artifacts";
const USER = "mutasim-rehman";

async function waitStory(page) {
  await page.waitForFunction(
    () => {
      const text = document.body?.innerText ?? "";
      return text.length > 40 && !text.includes("Unwrapping") && !text.includes("Loading GitWrap");
    },
    null,
    { timeout: 120_000 },
  );
  await page.waitForTimeout(700);
}

async function goToSlide(page, index) {
  await page.locator('button[aria-label^="Go to slide"]').nth(index).click({ force: true });
  await page.waitForTimeout(900);
}

async function assertClean(page, label, errors) {
  const overflow = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
  }));
  if (overflow.sw > overflow.iw + 1) {
    throw new Error(`overflow ${label} ${JSON.stringify(overflow)}`);
  }
  if (errors.length) throw new Error(`console ${label}: ${errors.join(" | ")}`);
  console.log("ok", label, overflow);
}

async function captureExport(page, artifactLabel, formatLabel, outName, expected) {
  await page.getByRole("button", { name: new RegExp(`^${artifactLabel}$`, "i") }).click();
  await page.waitForTimeout(300);
  // Format buttons include ratio (e.g. "SQUARE 1:1") — avoid matching nav "Story mode".
  await page
    .locator("button")
    .filter({ hasText: new RegExp(`${formatLabel}[\\s\\S]*\\d`, "i") })
    .first()
    .click();
  await page.waitForTimeout(800);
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
    width: Math.ceil(box.width) + 40,
    height: Math.ceil(box.height) + 40,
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
  await page.evaluate(() => {
    const hidden = document.querySelector("div.pointer-events-none.fixed");
    if (hidden) {
      hidden.style.left = "-10000px";
      hidden.style.top = "0px";
    }
  });
  console.log("exported", outName, expected);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  // --- Mobile story walkthrough ---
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

    await page.goto(`${BASE}/u/${USER}?year=2026`, { waitUntil: "networkidle" });
    await waitStory(page);

    // Discover slide order from progress buttons + body text heuristics after each click
    const slideCount = await page.locator('button[aria-label^="Go to slide"]').count();
    console.log("mobile slides", slideCount);

    const captures = [
      { name: "launch-01-mobile-opening", match: /opening|wrapped|year/i, prefer: 0 },
      { name: "launch-02-mobile-evolution", match: /evolution|grew|yoy|year-over|pace/i },
      { name: "launch-03-mobile-peak", match: /peak/i },
      { name: "launch-04-mobile-universe", match: /universe|repositories created|orbit/i },
      { name: "launch-05-mobile-oss", match: /beyond your own|external|open.source|pull request/i },
      { name: "launch-06-mobile-identity", match: /identity|architect|launcher|forger|cartographer|conductor/i },
      { name: "launch-07-mobile-collectibles", match: /collectible|unlocked|achievement/i },
    ];

    // Fallback indices for typical mutasim-rehman 2026 story
    const fallbackIdx = {
      "launch-01-mobile-opening": 0,
      "launch-02-mobile-evolution": 1,
      "launch-03-mobile-peak": 2,
      "launch-04-mobile-universe": 3,
      "launch-05-mobile-oss": 4,
      "launch-06-mobile-identity": 5,
      "launch-07-mobile-collectibles": 6,
    };

    for (const cap of captures) {
      let found = typeof cap.prefer === "number" ? cap.prefer : -1;
      if (found < 0) {
        for (let i = 0; i < slideCount - 1; i++) {
          await goToSlide(page, i);
          const text = await page.locator("body").innerText();
          if (cap.match.test(text)) {
            found = i;
            break;
          }
        }
      }
      if (found < 0) found = fallbackIdx[cap.name] ?? 0;
      errors.length = 0;
      await goToSlide(page, Math.min(found, slideCount - 1));
      await assertClean(page, cap.name, errors);
      await page.screenshot({ path: `${OUT}/${cap.name}.png` });
      console.log("saved", cap.name, "slide", found);
    }

    errors.length = 0;
    await goToSlide(page, slideCount - 1);
    await page.waitForSelector("text=Share studio", { timeout: 30_000 });
    await assertClean(page, "launch-08-mobile-share-studio", errors);
    await page.screenshot({ path: `${OUT}/launch-08-mobile-share-studio.png` });
    console.log("saved launch-08-mobile-share-studio");

    await ctx.close();
  }

  // --- Desktop exports + overflow smoke ---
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

    await page.goto(`${BASE}/u/${USER}?year=2026`, { waitUntil: "networkidle" });
    await waitStory(page);
    errors.length = 0;
    await assertClean(page, "desktop-opening", errors);

    const slides = await page.locator('button[aria-label^="Go to slide"]').count();
    await goToSlide(page, slides - 1);
    await page.waitForSelector("text=Share studio", { timeout: 30_000 });
    errors.length = 0;
    await assertClean(page, "desktop-share-studio", errors);

    await captureExport(page, "Year in Review", "Square", "launch-09-export-year-square", {
      width: 1080,
      height: 1080,
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await captureExport(page, "Identity Artwork", "Story", "launch-10-export-identity-story", {
      width: 1080,
      height: 1920,
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await captureExport(
      page,
      "Signature Discovery",
      "Wide",
      "launch-11-export-discovery-landscape",
      { width: 1200, height: 630 },
    );

    await ctx.close();
  }

  // --- OG card ---
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    const res = await page.goto(`${BASE}/api/og/${USER}`, { waitUntil: "networkidle" });
    if (!res || !res.ok()) throw new Error(`OG status ${res?.status()}`);
    const buf = await res.body();
    await writeFile(`${OUT}/launch-12-og-card.png`, buf);
    console.log("saved launch-12-og-card.png", buf.length);
    await ctx.close();
  }

  // Landing + error smoke
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.waitForSelector("text=GIT", { timeout: 30_000 });
    await assertClean(page, "landing-mobile", errors);
    await page.goto(`${BASE}/u/this-user-should-not-exist-zzz999`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    await assertClean(page, "invalid-user", errors);
    await ctx.close();
  }

  await browser.close();
  console.log("Pass 2 launch captures complete");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
