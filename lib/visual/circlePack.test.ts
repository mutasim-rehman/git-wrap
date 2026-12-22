import { describe, expect, it } from "vitest";
import { circlesOverlap, MIN_CIRCLE_GAP, packCircles } from "./circlePack";

describe("collision-free circle packing", () => {
  it("produces zero overlaps with ≥6px gap", () => {
    const items = Array.from({ length: 18 }, (_, i) => ({
      id: `repo-${i}`,
      weight: 10 + (i % 7) * 12 + i,
      meta: { name: `repo-${i}`, status: i % 4 === 0 ? "started" : "maintained" },
    }));
    const packed = packCircles({
      items,
      width: 640,
      height: 400,
      seed: "mutasim-universe-test",
      gap: MIN_CIRCLE_GAP,
      minR: 16,
      maxR: 70,
      padding: 12,
    });
    expect(packed.length).toBeGreaterThan(10);
    expect(circlesOverlap(packed, MIN_CIRCLE_GAP)).toBe(false);
    for (const circle of packed) {
      expect(circle.x - circle.r).toBeGreaterThanOrEqual(12 - 0.5);
      expect(circle.y - circle.r).toBeGreaterThanOrEqual(12 - 0.5);
      expect(circle.x + circle.r).toBeLessThanOrEqual(640 - 12 + 0.5);
      expect(circle.y + circle.r).toBeLessThanOrEqual(400 - 12 + 0.5);
    }
  });

  it("keeps larger weights as larger radii when space allows", () => {
    const packed = packCircles({
      items: [
        { id: "big", weight: 100 },
        { id: "small", weight: 10 },
        { id: "mid", weight: 40 },
      ],
      width: 500,
      height: 400,
      seed: "size-test",
      gap: 6,
    });
    const big = packed.find((c) => c.id === "big")!;
    const small = packed.find((c) => c.id === "small")!;
    expect(big.r).toBeGreaterThan(small.r);
  });
});
