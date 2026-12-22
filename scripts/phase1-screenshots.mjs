import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = process.env.GITWRAP_BASE || "http://127.0.0.1:3000";
const OUT = "/opt/cursor/artifacts";

const SHOTS = [];

async function waitStory(page) {
  await page.waitForSelector('text=GitWrap', { timeout: 90_000 });
  // Wait until loading copy is gone
  await page.waitForFunction(
    () => !document.body.innerText.includes("Unwrapping"),
    null,
    { timeout: 90_000 },
  );
  await page.waitForTimeout(600);
}

async function goToSlide(page, index) {
  const buttons = page.locator('button[aria-label^="Go to slide"]');
  const count = await buttons.count();
  if (index < count) {
    await buttons.nth(index).click({ force: true });
    await page.waitForTimeout(700);
  }
}

async function capture(page, name) {
  const path = `${OUT}/${name}.png`;
  await page.screenshot({ path, fullPage: false });
  SHOTS.push(path);
  console.log("saved", path);
}

async function assertNoOverflow(page, label) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return {
      scrollWidth: doc.scrollWidth,
      innerWidth: window.innerWidth,
      bodyScroll: document.body.scrollWidth,
    };
  });
  const bad =
    overflow.scrollWidth > overflow.innerWidth + 1 ||
    overflow.bodyScroll > overflow.innerWidth + 1;
  if (bad) {
    console.error("OVERFLOW", label, overflow);
    throw new Error(`Horizontal overflow on ${label}`);
  }
  console.log("overflow-ok", label, overflow);
}

async function runViewport(browser, { width, height, dpr, prefix, username, slides }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: dpr,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  await page.goto(`${BASE}/wrap/${username}?year=2026`, { waitUntil: "networkidle" });
  await waitStory(page);
  await assertNoOverflow(page, `${prefix}-load`);

  for (const [index, slug] of slides) {
    await goToSlide(page, index);
    await assertNoOverflow(page, `${prefix}-${slug}`);
    await capture(page, `${prefix}-${slug}`);
  }

  if (errors.length) {
    console.error("CONSOLE ERRORS", prefix, errors);
    throw new Error(`Console errors on ${prefix}: ${errors.join(" | ")}`);
  }

  await context.close();
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  const mutasimSlides = [
    [0, "01-opening"],
    [1, "02-evolution"],
    [2, "03-peak-week"],
    [3, "04-universe"],
    [4, "05-opensource"],
    [5, "06-identity"],
    [6, "07-achievements"],
  ];

  await runViewport(browser, {
    width: 390,
    height: 844,
    dpr: 2,
    prefix: "phase1-mobile-mutasim",
    username: "mutasim-rehman",
    slides: mutasimSlides,
  });

  await runViewport(browser, {
    width: 1440,
    height: 900,
    dpr: 1,
    prefix: "phase1-desktop-mutasim",
    username: "mutasim-rehman",
    slides: [
      [0, "01-opening"],
      [1, "02-evolution"],
      [2, "03-peak-week"],
      [3, "04-universe"],
      [4, "05-opensource"],
      [5, "06-identity-serial-launcher"],
      [6, "07-achievements"],
    ],
  });

  // Archetype contrast — torvalds Steady Craft vs mutasim Serial Launcher
  await runViewport(browser, {
    width: 1440,
    height: 900,
    dpr: 1,
    prefix: "phase1-desktop-torvalds",
    username: "torvalds",
    slides: [[5, "06-identity-steady-craft"]],
  });

  // If torvalds has fewer slides, identity may not be index 5 — probe archetype page by scanning.
  // Re-fetch and find identity slide index from API.
  const res = await fetch(`${BASE}/api/wrap?username=torvalds&year=2026`);
  const wrap = await res.json();
  const identityIndex = (wrap.slides || []).indexOf("identity");
  console.log("torvalds archetype", wrap.archetype?.id, "identityIndex", identityIndex);

  if (identityIndex >= 0) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    await page.goto(`${BASE}/wrap/torvalds?year=2026`, { waitUntil: "networkidle" });
    await waitStory(page);
    await goToSlide(page, identityIndex);
    await capture(page, "phase1-desktop-torvalds-identity");
    await context.close();
  }

  // Mobile identity for mutasim (already captured) + mobile torvalds identity
  if (identityIndex >= 0) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    await page.goto(`${BASE}/wrap/torvalds?year=2026`, { waitUntil: "networkidle" });
    await waitStory(page);
    await goToSlide(page, identityIndex);
    await capture(page, "phase1-mobile-torvalds-identity");
    await context.close();
  }

  await browser.close();
  console.log("SHOTS", JSON.stringify(SHOTS, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
