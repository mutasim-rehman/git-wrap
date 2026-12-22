import { chromium } from "playwright";

const OUT = "/opt/cursor/artifacts";
const BASE = "http://127.0.0.1:3000";

async function shot(browser, vp, name, slide) {
  const ctx = await browser.newContext({
    viewport: vp,
    deviceScaleFactor: vp.width < 500 ? 2 : 1,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(`${BASE}/wrap/mutasim-rehman?year=2026`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => !document.body.innerText.includes("Unwrapping"), null, {
    timeout: 90_000,
  });
  await page.waitForTimeout(500);
  const buttons = page.locator('button[aria-label^="Go to slide"]');
  await buttons.nth(slide).click({ force: true });
  await page.waitForTimeout(900);
  const overflow = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
  }));
  if (overflow.sw > overflow.iw + 1) {
    throw new Error(`overflow ${name} ${JSON.stringify(overflow)}`);
  }
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log("saved", name, "errors", errors.length);
  if (errors.length) throw new Error(errors.join(" | "));
  await ctx.close();
}

const browser = await chromium.launch({ headless: true });
await shot(browser, { width: 1440, height: 900 }, "phase1-desktop-mutasim-03-peak-week", 2);
await shot(browser, { width: 1440, height: 900 }, "phase1-desktop-mutasim-04-universe", 3);
await shot(browser, { width: 390, height: 844 }, "phase1-mobile-mutasim-03-peak-week", 2);
await shot(browser, { width: 390, height: 844 }, "phase1-mobile-mutasim-04-universe", 3);
await browser.close();
