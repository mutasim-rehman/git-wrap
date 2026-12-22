import { chromium, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";

const OUT = "/opt/cursor/artifacts";
fs.mkdirSync(OUT, { recursive: true });

const BASE = process.env.GITWRAP_BASE || "http://127.0.0.1:3000";
const USER = "mutasim-rehman";
const YEAR = 2026;

async function waitForStory(page) {
  await page.goto(`${BASE}/wrap/${USER}?year=${YEAR}`, { waitUntil: "networkidle", timeout: 120_000 });
  await page.getByText("A year of building.").waitFor({ timeout: 120_000 });
}

async function noOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

async function captureMobile(browser) {
  const context = await browser.newContext({
    ...devices["iPhone 12"],
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  await waitForStory(page);
  const overflows = [];

  for (let i = 0; i < 12; i += 1) {
    const ok = await noOverflow(page);
    if (!ok) overflows.push(i);
    const headline = await page.locator("h1").first().textContent().catch(() => `slide-${i}`);
    const safe = String(headline || `slide-${i}`)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40);
    await page.screenshot({
      path: path.join(OUT, `mobile-${String(i + 1).padStart(2, "0")}-${safe || "slide"}.png`),
      fullPage: false,
    });
    // advance
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(700);
    const atPoster = await page.getByText(/Shareable discovery|Your 2026 poster|Open detailed analytics/i).count();
    if (atPoster > 0 && i >= 7) {
      await page.screenshot({
        path: path.join(OUT, "mobile-finale-poster.png"),
        fullPage: false,
      });
      const finaleOk = await noOverflow(page);
      if (!finaleOk) overflows.push("finale");
      break;
    }
  }

  await context.close();
  return { errors, overflows };
}

async function captureDesktop(browser) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  await waitForStory(page);
  await page.screenshot({ path: path.join(OUT, "desktop-01-opening.png") });

  const targets = [
    { match: /previous self|weekly pace/i, file: "desktop-02-evolution.png" },
    { match: /overdrive/i, file: "desktop-03-peak-week.png" },
    { match: /Beyond your own repos/i, file: "desktop-04-opensource.png" },
    { match: /Serial Launcher|Developer identity/i, file: "desktop-05-identity.png" },
  ];

  for (const target of targets) {
    for (let i = 0; i < 10; i += 1) {
      const hit = await page.getByText(target.match).count();
      if (hit > 0) {
        await page.screenshot({ path: path.join(OUT, target.file) });
        break;
      }
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(500);
    }
  }

  // Finale
  for (let i = 0; i < 12; i += 1) {
    const hit = await page.getByText(/Open detailed analytics/i).count();
    if (hit > 0) break;
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: path.join(OUT, "desktop-06-finale.png") });

  // Analytics mode via URL
  await page.goto(`${BASE}/wrap/${USER}?year=${YEAR}&mode=analytics`, {
    waitUntil: "networkidle",
  });
  await page.getByText(/Detailed analytics/i).waitFor({ timeout: 30_000 });
  await page.screenshot({ path: path.join(OUT, "desktop-07-analytics.png"), fullPage: false });
  await page.evaluate(() => window.scrollTo(0, 900));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, "desktop-07b-analytics-fingerprint.png"), fullPage: false });

  // Share PNG exports via API-less approach: click Square download after returning? Skip if finale hidden.
  // Render share cards by evaluating wrap page finale downloads is flaky; capture story mode share via html.
  await page.getByRole("button", { name: /^Story$/i }).click();
  await page.waitForTimeout(800);

  await context.close();
  return { errors };
}

async function captureShareCards(browser) {
  const wrap = await fetch(`${BASE}/api/wrap?username=${USER}&year=${YEAR}`).then((r) => r.json());
  const downloadDir = "/tmp/gitwrap-downloads";
  fs.mkdirSync(downloadDir, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  });
  const page = await context.newPage();
  await page.goto(`${BASE}/wrap/${USER}?year=${YEAR}`, { waitUntil: "networkidle" });
  await page.getByText("A year of building.").waitFor({ timeout: 120_000 });
  for (let i = 0; i < 15; i += 1) {
    if ((await page.getByText(/Open detailed analytics/i).count()) > 0) break;
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(350);
  }
  await page.screenshot({ path: path.join(OUT, "desktop-08-poster-preview.png") });

  for (const label of [/Download Square/i, /Download Story/i]) {
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 60_000 }),
      page.getByRole("button", { name: label }).click(),
    ]);
    const dest = path.join(
      OUT,
      label.source.includes("Square") ? "share-square.png" : "share-story.png",
    );
    await download.saveAs(dest);
  }

  const dims = await page.evaluate(() => ({
    preview: document.querySelector("[data-testid=poster-preview]")?.getBoundingClientRect(),
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));

  await context.close();
  return { wrapTotal: wrap.contributions?.total, verified: wrap.narrative?.verifiedTotal, dims };
}

const browser = await chromium.launch({ headless: true });
const mobile = await captureMobile(browser);
const desktop = await captureDesktop(browser);
const share = await captureShareCards(browser);
await browser.close();

const report = {
  mobileErrors: mobile.errors,
  mobileOverflows: mobile.overflows,
  desktopErrors: desktop.errors,
  share,
  artifacts: fs.readdirSync(OUT).filter((f) => f.endsWith(".png")).sort(),
};
fs.writeFileSync(path.join(OUT, "cycle4-report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (mobile.overflows.length || mobile.errors.length || desktop.errors.length) {
  process.exitCode = 1;
}
