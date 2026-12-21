import type { FingerprintAxis } from "@/lib/intelligence/types";
import { FINGERPRINT_AXES } from "@/lib/intelligence/fingerprint";
import type { VisualMotif } from "./archetypeTheme";

/** Deterministic 32-bit mix from a seed string. */
export function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Mulberry32 PRNG. */
export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export type FingerprintArtSpec = {
  size: number;
  seed: string;
  axes: Record<FingerprintAxis, number>;
  accent: string;
  secondary: string;
  ink: string;
  bone: string;
  motif: VisualMotif;
};

export type ArtLayer =
  | { kind: "rect"; x: number; y: number; w: number; h: number; fill: string; opacity?: number; rotate?: number }
  | { kind: "circle"; cx: number; cy: number; r: number; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number }
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number; stroke: string; strokeWidth: number; opacity?: number }
  | { kind: "polygon"; points: string; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number }
  | { kind: "path"; d: string; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number };

function axisRing(axes: Record<FingerprintAxis, number>, cx: number, cy: number, radius: number): string {
  return FINGERPRINT_AXES.map((axis, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / FINGERPRINT_AXES.length;
    const r = radius * (0.22 + (axes[axis] / 100) * 0.78);
    return `${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`;
  }).join(" ");
}

/**
 * Build a unique, data-driven geometric emblem from the 8 orthogonal axes
 * and an archetype motif. Same inputs always produce the same art.
 */
export function buildFingerprintArt(spec: FingerprintArtSpec): ArtLayer[] {
  const { size, axes, accent, secondary, ink, bone, motif } = spec;
  const rand = mulberry32(hashSeed(`${spec.seed}|${motif}|${FINGERPRINT_AXES.map((a) => axes[a]).join(",")}`));
  const cx = size / 2;
  const cy = size / 2;
  const layers: ArtLayer[] = [];

  layers.push({ kind: "rect", x: 0, y: 0, w: size, h: size, fill: ink });

  const mean =
    FINGERPRINT_AXES.reduce((sum, axis) => sum + axes[axis], 0) / FINGERPRINT_AXES.length;
  const peak = Math.max(...FINGERPRINT_AXES.map((axis) => axes[axis]));
  const spread = stdev(FINGERPRINT_AXES.map((axis) => axes[axis]));

  // Motif-specific scaffolding
  if (motif === "burst-rays" || motif === "diagonal-slash") {
    const rays = 6 + Math.floor(peak / 18);
    for (let i = 0; i < rays; i += 1) {
      const angle = (i / rays) * Math.PI * 2 + rand() * 0.2;
      const len = size * (0.28 + (peak / 100) * 0.28 + rand() * 0.08);
      layers.push({
        kind: "line",
        x1: cx,
        y1: cy,
        x2: cx + Math.cos(angle) * len,
        y2: cy + Math.sin(angle) * len,
        stroke: i % 2 === 0 ? accent : secondary,
        strokeWidth: 1.5 + (axes.intensity / 100) * 3,
        opacity: 0.35 + (axes.momentum / 100) * 0.35,
      });
    }
  }

  if (motif === "concentric" || motif === "quiet-void") {
    const rings = 3 + Math.floor(axes.cadence / 28);
    for (let i = 1; i <= rings; i += 1) {
      layers.push({
        kind: "circle",
        cx,
        cy,
        r: (size * 0.12 * i) / rings + size * 0.18,
        fill: "none",
        stroke: i % 2 === 0 ? accent : bone,
        strokeWidth: 1.2,
        opacity: 0.2 + i * 0.08,
      });
    }
  }

  if (motif === "steady-bands") {
    // Horizontal ledger lines — calm, even, editorial.
    for (let i = 0; i < 7; i += 1) {
      const y = size * (0.16 + i * 0.1);
      layers.push({
        kind: "line",
        x1: size * 0.12,
        y1: y,
        x2: size * (0.55 + (axes.cadence / 100) * 0.3),
        y2: y,
        stroke: i % 2 === 0 ? accent : bone,
        strokeWidth: 1 + (i === 3 ? 2 : 0),
        opacity: 0.22 + (axes.cadence / 100) * 0.25,
      });
    }
  }

  if (motif === "bridge-arcs") {
    for (let i = 0; i < 5; i += 1) {
      const y = size * (0.22 + i * 0.12);
      const bulge = 20 + axes.collaboration * 0.6 + rand() * 18;
      layers.push({
        kind: "path",
        d: `M ${size * 0.12} ${y} Q ${cx} ${y - bulge} ${size * 0.88} ${y}`,
        fill: "none",
        stroke: i % 2 === 0 ? accent : secondary,
        strokeWidth: 1.5 + i * 0.3,
        opacity: 0.35 + axes.collaboration / 200,
      });
    }
  }

  if (motif === "palette-stripes" || motif === "launch-steps") {
    const stripes = 5 + Math.floor(axes.breadth / 20);
    for (let i = 0; i < stripes; i += 1) {
      const y = size * (0.12 + (i / stripes) * 0.76);
      const h = 4 + (axes.exploration / 100) * 10 + rand() * 4;
      layers.push({
        kind: "rect",
        x: size * 0.1,
        y,
        w: size * (0.35 + (axes.exploration / 100) * 0.45 + rand() * 0.1),
        h,
        fill: i % 3 === 0 ? accent : i % 3 === 1 ? secondary : bone,
        opacity: 0.45 + rand() * 0.35,
      });
    }
  }

  if (motif === "flagship-axis") {
    layers.push({
      kind: "rect",
      x: cx - 3,
      y: size * 0.1,
      w: 6,
      h: size * 0.8,
      fill: accent,
      opacity: 0.55,
    });
    layers.push({
      kind: "rect",
      x: size * 0.1,
      y: cy - 2,
      w: size * 0.8,
      h: 4,
      fill: secondary,
      opacity: 0.35,
    });
  }

  // Core polygon driven by the eight axes
  const coreRadius = size * (0.22 + (mean / 100) * 0.18);
  layers.push({
    kind: "polygon",
    points: axisRing(axes, cx, cy, coreRadius),
    fill: accent,
    opacity: 0.28 + (axes.focus / 100) * 0.2,
    stroke: accent,
    strokeWidth: 2.5,
  });

  // Outer dashed frame from spread
  const outer = axisRing(axes, cx, cy, coreRadius * (1.15 + spread / 200));
  layers.push({
    kind: "polygon",
    points: outer,
    fill: "none",
    stroke: bone,
    strokeWidth: 1.2,
    opacity: 0.35,
  });

  // Axis tick marks with weight
  FINGERPRINT_AXES.forEach((axis, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / FINGERPRINT_AXES.length;
    const r0 = coreRadius * 0.15;
    const r1 = coreRadius * (0.55 + (axes[axis] / 100) * 0.55);
    layers.push({
      kind: "line",
      x1: cx + Math.cos(angle) * r0,
      y1: cy + Math.sin(angle) * r0,
      x2: cx + Math.cos(angle) * r1,
      y2: cy + Math.sin(angle) * r1,
      stroke: axes[axis] >= peak - 2 ? accent : bone,
      strokeWidth: 1 + (axes[axis] / 100) * 2,
      opacity: 0.45 + (axes[axis] / 100) * 0.4,
    });
    layers.push({
      kind: "circle",
      cx: cx + Math.cos(angle) * r1,
      cy: cy + Math.sin(angle) * r1,
      r: 2.5 + (axes[axis] / 100) * 3.5,
      fill: axes[axis] >= 70 ? accent : secondary,
      opacity: 0.85,
    });
  });

  // Seed-unique corner hash marks
  for (let i = 0; i < 4; i += 1) {
    const cornerX = i % 2 === 0 ? size * 0.06 : size * 0.86;
    const cornerY = i < 2 ? size * 0.06 : size * 0.86;
    layers.push({
      kind: "rect",
      x: cornerX,
      y: cornerY,
      w: size * (0.04 + rand() * 0.06),
      h: 3,
      fill: i % 2 === 0 ? accent : secondary,
      opacity: 0.7,
    });
  }

  return layers;
}

function stdev(values: number[]): number {
  if (!values.length) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

export function artAriaLabel(axes: Record<FingerprintAxis, number>, archetype: string): string {
  const ranked = FINGERPRINT_AXES.map((axis) => ({ axis, value: axes[axis] }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 3)
    .map((item) => `${item.axis} ${item.value}`)
    .join(", ");
  return `Generative developer fingerprint for ${archetype}. Strongest axes: ${ranked}.`;
}
