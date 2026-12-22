import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const BASE = "http://127.0.0.1:3000";
const OUT = "/opt/cursor/artifacts";

async function waitForWrap(page) {
  await page.waitForFunction(() => {
    const text = document.body?.innerText ?? "";
    if (/rate.?limit|Could not load|No GitHub user|This wrap could not/i.test(text)) return "error";
    if (/Unwrapping|Loading GitWrap/i.test(text)) return false;
    return document.querySelectorAll('button[aria-label^="Go to slide"]').length >= 2 ? "ready" : false;
  }, { timeout: 180_000 });
}

async function go(page, index) {
  await page.locator(`button[aria-label="Go to slide ${index + 1}"]`).click({ force: true });
  await page.waitForTimeout(600);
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

async function capture(login) {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });

  await page.goto(`${BASE}/wrap/${login}?year=2026`, { waitUntil: "networkidle", timeout: 120_000 });
  await waitForWrap(page);
  const pause = page.getByRole("button", { name: /Pause/ });
  if (await pause.count()) await pause.click();

  const fingerprint = await findSlide(page, /DEVELOPER FINGERPRINT/i);
  await go(page, fingerprint);
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT, `${login}-desktop-fingerprint.png`) });

  const landscape = await findSlide(page, /CONTRIBUTION LANDSCAPE/i);
  await go(page, landscape);
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT, `${login}-desktop-landscape.png`) });

  const finale = await findSlide(page, /DISCOVERY POSTER|Replay story/i);
  await go(page, finale);
  await page.waitForTimeout(1200);
  // Wait for poster preview to have non-trivial size
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="poster-preview"]');
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 120 && r.height > 120;
  }, { timeout: 15_000 });
  await page.screenshot({ path: path.join(OUT, `${login}-desktop-finale.png`) });

  // Download square PNG
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 90_000 }),
    page.getByRole("button", { name: /Download Square/i }).click(),
  ]);
  const sharePath = path.join(OUT, `${login}-share-square.png`);
  await download.saveAs(sharePath);
  console.log({ login, sharePath, errors: errors.slice(0, 8) });

  // Also landscape + story exports smoke
  for (const label of ["Download Story", "Download Landscape"]) {
    const [dl] = await Promise.all([
      page.waitForEvent("download", { timeout: 90_000 }),
      page.getByRole("button", { name: new RegExp(label, "i") }).click(),
    ]);
    const dest = path.join(OUT, `${login}-share-${label.split(" ")[1].toLowerCase()}.png`);
    await dl.saveAs(dest);
    console.log("saved", dest);
  }

  // Mobile fingerprint + finale
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const m = await mobile.newPage();
  await m.goto(`${BASE}/wrap/${login}?year=2026`, { waitUntil: "networkidle", timeout: 120_000 });
  await waitForWrap(m);
  const mp = m.getByRole("button", { name: /Pause/ });
  if (await mp.count()) await mp.click();
  const mf = await findSlide(m, /DEVELOPER FINGERPRINT/i);
  await go(m, mf);
  await m.screenshot({ path: path.join(OUT, `${login}-mobile-fingerprint.png`) });
  const mfin = await findSlide(m, /DISCOVERY POSTER|Replay story/i);
  await go(m, mfin);
  await m.waitForTimeout(900);
  await m.screenshot({ path: path.join(OUT, `${login}-mobile-finale.png`) });

  await browser.close();
}

await mkdir(OUT, { recursive: true });
for (const login of ["mutasim-rehman", "torvalds"]) {
  await capture(login);
}
