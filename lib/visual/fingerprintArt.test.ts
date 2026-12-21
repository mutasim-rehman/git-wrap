import { describe, expect, it } from "vitest";
import { buildFingerprintArt, hashSeed } from "./fingerprintArt";
import type { FingerprintAxis } from "@/lib/intelligence/types";

const axes: Record<FingerprintAxis, number> = {
  cadence: 80,
  intensity: 40,
  breadth: 70,
  collaboration: 20,
  longevity: 55,
  exploration: 90,
  focus: 35,
  momentum: 60,
};

describe("fingerprintArt", () => {
  it("is deterministic for the same seed and axes", () => {
    const a = buildFingerprintArt({
      size: 320,
      seed: "mutasim-rehman-2026",
      axes,
      accent: "#d6ff3f",
      secondary: "#ff4a2a",
      ink: "#0c0b09",
      bone: "#f3eee4",
      motif: "launch-steps",
    });
    const b = buildFingerprintArt({
      size: 320,
      seed: "mutasim-rehman-2026",
      axes,
      accent: "#d6ff3f",
      secondary: "#ff4a2a",
      ink: "#0c0b09",
      bone: "#f3eee4",
      motif: "launch-steps",
    });
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(8);
  });

  it("differs across developers and motifs", () => {
    const a = buildFingerprintArt({
      size: 320,
      seed: "mutasim-rehman-2026",
      axes,
      accent: "#d6ff3f",
      secondary: "#ff4a2a",
      ink: "#0c0b09",
      bone: "#f3eee4",
      motif: "launch-steps",
    });
    const b = buildFingerprintArt({
      size: 320,
      seed: "torvalds-2026",
      axes: { ...axes, focus: 95, exploration: 10 },
      accent: "#2457ff",
      secondary: "#d6ff3f",
      ink: "#0c0b09",
      bone: "#f3eee4",
      motif: "flagship-axis",
    });
    expect(JSON.stringify(a)).not.toEqual(JSON.stringify(b));
    expect(hashSeed("a")).not.toEqual(hashSeed("b"));
  });
});
