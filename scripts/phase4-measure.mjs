import { chromium } from "playwright";

const BASE = process.env.GITWRAP_BASE || "http://127.0.0.1:3000";

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${BASE}/wrap/mutasim-rehman?year=2026`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => !document.body.innerText.includes("Unwrapping"));
  await page.waitForTimeout(400);

  // Universe labels
  await page.locator('button[aria-label^="Go to slide"]').nth(3).click({ force: true });
  await page.waitForTimeout(800);
  const universe = await page.evaluate(() => {
    const svg = document.querySelector('svg[aria-label="Project universe bubble field"]');
    if (!svg) return { error: "no svg" };
    const circles = [...svg.querySelectorAll("circle")].filter((c) => +c.getAttribute("r") > 5);
    const texts = [...svg.querySelectorAll("text")].map((t) => ({
      text: t.textContent,
      x: +t.getAttribute("x"),
      y: +t.getAttribute("y"),
      fontSize: parseFloat(getComputedStyle(t).fontSize),
    }));
    const labeled = [];
    for (const t of texts) {
      const host = circles
        .map((c) => ({
          r: +c.getAttribute("r"),
          cx: +c.getAttribute("cx"),
          cy: +c.getAttribute("cy"),
          d: Math.hypot(+c.getAttribute("cx") - t.x, +c.getAttribute("cy") - t.y),
        }))
        .sort((a, b) => a.d - b.d)[0];
      if (!host) continue;
      const approxWidth = t.text.length * t.fontSize * 0.62;
      labeled.push({
        text: t.text,
        r: host.r,
        approxWidth,
        diameter: host.r * 2,
        overflows: approxWidth > host.r * 2 - 16,
      });
    }
    const smallLabeled = labeled.filter((l) => l.r < 34);
    return {
      circleCount: circles.length,
      labelCount: labeled.length,
      smallLabeled,
      overflowCount: labeled.filter((l) => l.overflows).length,
      sample: labeled.slice(0, 8),
    };
  });
  console.log("universe", JSON.stringify(universe, null, 2));

  // OSS extents
  await page.locator('button[aria-label^="Go to slide"]').nth(4).click({ force: true });
  await page.waitForTimeout(800);
  const oss = await page.evaluate(() => {
    const svg = document.querySelector('svg[aria-label="Open-source ecosystem starburst"]');
    if (!svg) return { error: "no svg" };
    const vb = svg.getAttribute("viewBox").split(/\s+/).map(Number);
    const [minX, minY, w, h] = vb;
    const maxX = minX + w;
    const maxY = minY + h;
    const circles = [...svg.querySelectorAll("circle")].map((c) => ({
      cx: +c.getAttribute("cx"),
      cy: +c.getAttribute("cy"),
      r: +c.getAttribute("r"),
    }));
    const texts = [...svg.querySelectorAll("text")].map((t) => ({
      text: t.textContent,
      x: +t.getAttribute("x"),
      y: +t.getAttribute("y"),
      fontSize: +t.getAttribute("fontSize") || 8,
    }));
    const points = [
      ...circles.map((c) => ({ x: c.cx, y: c.cy + c.r, kind: "circle-bottom", r: c.r })),
      ...texts.map((t) => ({ x: t.x, y: t.y + 2, kind: "text", text: t.text })),
    ];
    const outside = points.filter((p) => p.y > maxY - 0.5 || p.y < minY || p.x < minX || p.x > maxX);
    return { vb, maxY, outside, bottomMost: points.sort((a, b) => b.y - a.y).slice(0, 6) };
  });
  console.log("oss", JSON.stringify(oss, null, 2));

  // Crest in export
  const slides = await page.locator('button[aria-label^="Go to slide"]').count();
  await page.locator('button[aria-label^="Go to slide"]').nth(slides - 1).click({ force: true });
  await page.waitForSelector("text=Share studio");
  await page.getByRole("button", { name: "Year in Review", exact: true }).click();
  await page.waitForTimeout(500);
  const crest = await page.evaluate(() => {
    const hidden = document.querySelector("div.pointer-events-none.fixed");
    const svg = hidden?.querySelector("svg");
    if (!svg) return { error: "no crest svg" };
    const vb = svg.getAttribute("viewBox");
    const width = +svg.getAttribute("width");
    const height = +svg.getAttribute("height");
    const circles = [...svg.querySelectorAll("circle")].map((c) => ({
      cx: +c.getAttribute("cx"),
      cy: +c.getAttribute("cy"),
      r: +c.getAttribute("r"),
      sw: +(c.getAttribute("stroke-width") || 0),
      fill: c.getAttribute("fill"),
    }));
    const disc = circles.filter((c) => c.fill && c.fill !== "none").sort((a, b) => b.r - a.r)[0];
    const ring = circles.filter((c) => !c.fill || c.fill === "none").sort((a, b) => b.r - a.r)[0];
    const discExtent = disc ? disc.cx + disc.r : null;
    const ringExtent = ring ? ring.cx + ring.r + ring.sw / 2 : null;
    return { vb, width, height, disc, ring, discExtent, ringExtent, withinWidth: ringExtent != null && ringExtent <= width };
  });
  console.log("crest", JSON.stringify(crest, null, 2));

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
