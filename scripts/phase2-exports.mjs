import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = "http://127.0.0.1:3000";
const OUT = "/opt/cursor/artifacts";

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/wrap/mutasim-rehman?year=2026`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => !document.body.innerText.includes("Unwrapping"), null, {
    timeout: 90_000,
  });
  const buttons = page.locator('button[aria-label^="Go to slide"]');
  await buttons.nth((await buttons.count()) - 1).click({ force: true });
  await page.waitForSelector("text=Share studio", { timeout: 30_000 });

  async function captureExport(artifactLabel, formatLabel, outName, expected) {
    await page.getByRole("button", { name: artifactLabel, exact: true }).click();
    // Format buttons render label + ratio on separate lines; match accessible name.
    await page.getByRole("button", { name: new RegExp(`^${formatLabel}\\b`) }).last().click();
    await page.waitForTimeout(700);

    await page.evaluate(() => {
      const hidden = document.querySelector("div.pointer-events-none.fixed");
      if (!hidden) return;
      hidden.style.left = "0px";
      hidden.style.top = "0px";
      hidden.style.zIndex = "9999";
    });
    await page.setViewportSize({
      width: expected.width + 40,
      height: expected.height + 40,
    });
    await page.waitForTimeout(250);
    const box = await page.evaluate(() => {
      const hidden = document.querySelector("div.pointer-events-none.fixed");
      const card = hidden?.querySelector(":scope > div > div");
      if (!card) return null;
      const rect = card.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    });
    if (!box) throw new Error(`missing export node for ${outName}`);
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
    console.log("exported", outName, box.width, box.height);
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

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
