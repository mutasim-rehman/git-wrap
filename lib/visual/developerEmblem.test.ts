import { describe, expect, it } from "vitest";
import { buildDeveloperEmblem } from "./developerEmblem";

const axes = {
  cadence: 70,
  intensity: 80,
  breadth: 55,
  collaboration: 40,
  longevity: 60,
  exploration: 85,
  focus: 35,
  momentum: 50,
};

function layersFor(archetypeId: string) {
  return buildDeveloperEmblem({
    size: 320,
    seed: "mutasim-rehman-2026",
    archetypeId,
    axes,
    personalization: {
      newRepos: 24,
      languages: 5,
      activeWeeks: 30,
      peakIntensity: 90,
      externalOrgs: 4,
      mergedPrs: 3,
      languageShares: [
        { name: "TypeScript", share: 0.4, color: "#3178c6" },
        { name: "Python", share: 0.3, color: "#3572A5" },
        { name: "Go", share: 0.3, color: "#00ADD8" },
      ],
    },
    ink: "#0c0b09",
    bone: "#f3eee4",
    accent: "#d6ff3f",
    secondary: "#2457ff",
  });
}

describe("heraldic crest systems", () => {
  const ids = [
    "serial-launcher",
    "steady-craft",
    "burst-sprinter",
    "open-source-bridge",
    "flagship-focuser",
    "wide-palette",
    "quiet-year",
  ];

  it("builds a crest for every primary archetype", () => {
    for (const id of ids) {
      const layers = layersFor(id);
      expect(layers.length).toBeGreaterThan(5);
      expect(layers.some((layer) => layer.kind === "circle")).toBe(true);
      expect(layers.some((layer) => layer.kind === "textPath")).toBe(true);
    }
  });

  it("uses fundamentally different geometry across archetypes", () => {
    const serial = layersFor("serial-launcher");
    const steady = layersFor("steady-craft");
    const burst = layersFor("burst-sprinter");
    const bridge = layersFor("open-source-bridge");
    const flagship = layersFor("flagship-focuser");
    const palette = layersFor("wide-palette");

    expect(serial.some((l) => l.kind === "poly")).toBe(true);
    expect(steady.some((l) => l.kind === "path")).toBe(true);
    expect(burst.some((l) => l.kind === "path" && "d" in l && l.d.includes("L"))).toBe(true);
    expect(bridge.filter((l) => l.kind === "circle").length).toBeGreaterThan(4);
    expect(flagship.some((l) => l.kind === "poly")).toBe(true);
    expect(palette.some((l) => l.kind === "path" && "d" in l && String(l.d).includes("A"))).toBe(
      true,
    );
    // Distinct layer signatures — not the same orbital drawing remixed.
    const signatures = [serial, steady, burst, bridge, flagship, palette].map((layers) =>
      layers.map((layer) => layer.kind).join(","),
    );
    expect(new Set(signatures).size).toBe(signatures.length);
  });

  it("personalizes serial launcher facet count from new repos", () => {
    const few = buildDeveloperEmblem({
      size: 200,
      seed: "a",
      archetypeId: "serial-launcher",
      axes,
      personalization: { newRepos: 3, languages: 1 },
      ink: "#000",
      bone: "#fff",
      accent: "#d6ff3f",
      secondary: "#f00",
    });
    const many = buildDeveloperEmblem({
      size: 200,
      seed: "a",
      archetypeId: "serial-launcher",
      axes,
      personalization: { newRepos: 12, languages: 6 },
      ink: "#000",
      bone: "#fff",
      accent: "#d6ff3f",
      secondary: "#f00",
    });
    expect(many.filter((l) => l.kind === "poly").length).toBeGreaterThan(
      few.filter((l) => l.kind === "poly").length,
    );
  });
});
