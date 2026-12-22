/**
 * Phase 3 Playwright edge checks (fixtures + live profiles).
 * Requires GITWRAP_ALLOW_FIXTURES=1 on the production server for fixture-* users.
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

async function assertNoOverflow(page, label) {
  const overflow = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
  }));
  if (overflow.sw > overflow.iw + 1) {
    throw new Error(`overflow ${label}: ${JSON.stringify(overflow)}`);
  }
  return overflow;
}

async function assertNoStuckOpacity(page, label) {
  const stuck = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll("main *")].filter((el) => {
      const style = getComputedStyle(el);
      if (style.opacity !== "0") return false;
      if (style.display === "none" || style.visibility === "hidden") return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 8 && rect.height > 8;
    });
    return nodes
      .slice(0, 5)
      .map((el) => el.tagName + "." + (el.className || "").toString().slice(0, 40));
  });
  if (stuck.length) throw new Error(`stuck opacity-0 ${label}: ${stuck.join(" | ")}`);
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
  console.log("exported", outName);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  // p3-01 long names desktop
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto(`${BASE}/wrap/fixture-long?year=2026`, { waitUntil: "networkidle" });
    await waitStory(page);
    await assertNoOverflow(page, "p3-01-open");
    const text = await page.evaluate(() => document.body.innerText);
    if (!/Quiet Year|beginning|building|overflow|enterprise-distributed/i.test(text)) {
      console.warn("long fixture text sample", text.slice(0, 200));
    }
    const slides = await page.locator('button[aria-label^="Go to slide"]').count();
    for (const idx of [0, Math.min(3, slides - 1), slides - 1]) {
      await page.locator('button[aria-label^="Go to slide"]').nth(idx).click({ force: true });
      await page.waitForTimeout(500);
      await assertNoOverflow(page, `p3-01-slide-${idx}`);
    }
    await page.goto(`${BASE}/wrap/fixture-long?year=2026&mode=analytics`, {
      waitUntil: "networkidle",
    });
    await page.waitForSelector("text=Developer intelligence", { timeout: 60_000 });
    await assertNoOverflow(page, "p3-01-analytics");
    await page.screenshot({ path: `${OUT}/p3-01-desktop-edge-long-names.png`, fullPage: true });
    if (errors.length) throw new Error(`console p3-01: ${errors.join(" | ")}`);
    console.log("saved p3-01-desktop-edge-long-names");
    await ctx.close();
  }

  // p3-02 mobile quiet year
  {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${BASE}/wrap/fixture-quiet?year=2026`, { waitUntil: "networkidle" });
    await waitStory(page);
    await assertNoOverflow(page, "p3-02-quiet");
    const slides = await page.locator('button[aria-label^="Go to slide"]').count();
    // Identity slide carries the Quiet Year title
    await page.locator('button[aria-label^="Go to slide"]').nth(Math.min(1, slides - 1)).click({ force: true });
    await page.waitForTimeout(600);
    const body = await page.evaluate(() => document.body.innerText);
    if (!/Quiet Year/i.test(body)) throw new Error("expected Quiet Year archetype on fixture-quiet");
    if (/\bNaN\b|\bInfinity\b|0×/.test(body)) throw new Error("bad numeric text on quiet fixture");
    await assertNoOverflow(page, "p3-02-quiet-identity");
    await page.screenshot({ path: `${OUT}/p3-02-mobile-edge-quiet-year.png` });
    if (errors.length) throw new Error(`console p3-02: ${errors.join(" | ")}`);
    console.log("saved p3-02-mobile-edge-quiet-year");
    await ctx.close();
  }

  // p3-03 live torvalds / sindresorhus
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    let used = "torvalds";
    try {
      await page.goto(`${BASE}/wrap/torvalds?year=2026`, { waitUntil: "domcontentloaded" });
      await waitStory(page);
    } catch {
      used = "sindresorhus";
      await page.goto(`${BASE}/wrap/sindresorhus?year=2026`, { waitUntil: "domcontentloaded" });
      await waitStory(page);
    }
    await assertNoOverflow(page, `live-${used}`);
    const slides = await page.locator('button[aria-label^="Go to slide"]').count();
    await page
      .locator('button[aria-label^="Go to slide"]')
      .nth(Math.min(5, Math.max(0, slides - 2)))
      .click({ force: true });
    await page.waitForTimeout(800);
    await assertNoOverflow(page, `live-${used}-mid`);
    await page.screenshot({ path: `${OUT}/p3-03-desktop-torvalds-or-sindresorhus.png` });
    if (errors.length) throw new Error(`console p3-03: ${errors.join(" | ")}`);
    console.log("saved p3-03", used);
    await ctx.close();
  }

  // reduced motion + keyboard + sound
  {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${BASE}/wrap/mutasim-rehman?year=2026`, { waitUntil: "networkidle" });
    await waitStory(page);
    await page.waitForTimeout(300);
    await assertNoStuckOpacity(page, "reduced-open");
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(300);
    await assertNoStuckOpacity(page, "reduced-arrow");
    await page.keyboard.press(" ");
    await page.getByRole("button", { name: /sound/i }).first().click();
    await page.waitForTimeout(200);
    await assertNoOverflow(page, "reduced-motion");
    if (errors.length) throw new Error(`console reduced: ${errors.join(" | ")}`);
    console.log("ok reduced-motion + keyboard + sound");
    await ctx.close();
  }

  // p3-04 long-names square export
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/wrap/fixture-long?year=2026`, { waitUntil: "networkidle" });
    await waitStory(page);
    const slides = await page.locator('button[aria-label^="Go to slide"]').count();
    await page.locator('button[aria-label^="Go to slide"]').nth(slides - 1).click({ force: true });
    await page.waitForSelector("text=Share studio", { timeout: 30_000 });
    await captureExport(page, "Year in Review", "Square", "p3-04-export-long-names-square", {
      width: 1080,
      height: 1080,
    });
    await ctx.close();
  }

  // zero-external: ensure opensource slide absent
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/wrap/fixture-solo?year=2026`, { waitUntil: "networkidle" });
    await waitStory(page);
    const body = await page.evaluate(() => document.body.innerText);
    // Walk slides
    const slides = await page.locator('button[aria-label^="Go to slide"]').count();
    let sawOss = false;
    for (let i = 0; i < slides; i++) {
      await page.locator('button[aria-label^="Go to slide"]').nth(i).click({ force: true });
      await page.waitForTimeout(250);
      const t = await page.evaluate(() => document.body.innerText);
      if (/Beyond your own repos/i.test(t)) sawOss = true;
    }
    if (sawOss) throw new Error("OSS slide should be omitted for fixture-solo");
    console.log("ok zero-external omits OSS", { slides, bodyStart: body.slice(0, 80) });
    await ctx.close();
  }

  await browser.close();
  console.log("Phase 3 edge Playwright complete");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
