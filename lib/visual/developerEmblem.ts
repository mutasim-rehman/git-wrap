import type { FingerprintAxis } from "@/lib/intelligence/types";
import { FINGERPRINT_AXES } from "@/lib/intelligence/fingerprint";
import { hashSeed, mulberry32 } from "./fingerprintArt";

export type EmblemSpec = {
  size: number;
  seed: string;
  axes: Record<FingerprintAxis, number>;
  ink: string;
  bone: string;
  accent: string;
  secondary: string;
};

export type EmblemLayer =
  | { kind: "circle"; cx: number; cy: number; r: number; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number }
  | { kind: "path"; d: string; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number; fillRule?: "evenodd" }
  | { kind: "ring"; cx: number; cy: number; r: number; stroke: string; strokeWidth: number; opacity?: number; dash?: string };

/**
 * Sculptural generative emblem — overlapping orbital / spirograph rings
 * seeded by the developer's fingerprint axes. Not a radar chart.
 */
export function buildDeveloperEmblem(spec: EmblemSpec): EmblemLayer[] {
  const { size, axes, ink, bone, accent, secondary } = spec;
  const rand = mulberry32(
    hashSeed(`${spec.seed}|emblem|${FINGERPRINT_AXES.map((a) => axes[a]).join(",")}`),
  );
  const cx = size / 2;
  const cy = size / 2;
  const layers: EmblemLayer[] = [];

  layers.push({
    kind: "circle",
    cx,
    cy,
    r: size * 0.48,
    fill: ink,
  });

  const cadence = axes.cadence / 100;
  const intensity = axes.intensity / 100;
  const breadth = axes.breadth / 100;
  const collab = axes.collaboration / 100;
  const longevity = axes.longevity / 100;
  const exploration = axes.exploration / 100;
  const focus = axes.focus / 100;
  const momentum = axes.momentum / 100;

  // Outer orbital rings — count and eccentricity from breadth + collaboration
  const ringCount = 3 + Math.floor(breadth * 4) + Math.floor(collab * 2);
  for (let i = 0; i < ringCount; i += 1) {
    const base = size * (0.16 + i * 0.055 + cadence * 0.04);
    const rx = base * (1 + exploration * 0.25 + rand() * 0.08);
    const ry = base * (1 - focus * 0.2 + rand() * 0.06);
    const rot = (i / ringCount) * Math.PI + momentum * 0.8 + rand() * 0.3;
    layers.push({
      kind: "path",
      d: ellipsePath(cx, cy, rx, ry, rot),
      fill: "none",
      stroke: i % 2 === 0 ? accent : secondary,
      strokeWidth: 1.2 + intensity * 1.8,
      opacity: 0.35 + longevity * 0.35,
    });
  }

  // Spirograph petals — hypocycloid-ish paths from intensity × exploration
  const petals = 4 + Math.floor(intensity * 5) + Math.floor(exploration * 3);
  const R = size * (0.28 + cadence * 0.06);
  const r = R / (2.5 + focus * 2 + rand());
  const d = r * (0.6 + intensity * 0.8);
  layers.push({
    kind: "path",
    d: spiroPath(cx, cy, R, r, d, petals * 48),
    fill: "none",
    stroke: accent,
    strokeWidth: 1.6 + momentum * 1.2,
    opacity: 0.75,
  });

  // Secondary counter-orbit
  layers.push({
    kind: "path",
    d: spiroPath(cx, cy, R * 0.72, r * 1.15, d * 0.85, petals * 36),
    fill: "none",
    stroke: secondary,
    strokeWidth: 1.1,
    opacity: 0.45 + collab * 0.3,
  });

  // Axis beads on the inner orbit
  FINGERPRINT_AXES.forEach((axis, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / FINGERPRINT_AXES.length;
    const radius = size * (0.12 + (axes[axis] / 100) * 0.22);
    layers.push({
      kind: "circle",
      cx: cx + Math.cos(angle) * radius,
      cy: cy + Math.sin(angle) * radius,
      r: 2.2 + (axes[axis] / 100) * 3.5,
      fill: axis === "collaboration" || axis === "exploration" ? secondary : accent,
      opacity: 0.55 + (axes[axis] / 100) * 0.45,
    });
  });

  // Core torus hint
  layers.push({
    kind: "ring",
    cx,
    cy,
    r: size * (0.06 + focus * 0.04),
    stroke: bone,
    strokeWidth: 2 + intensity * 2,
    opacity: 0.85,
  });
  layers.push({
    kind: "circle",
    cx,
    cy,
    r: size * 0.028,
    fill: accent,
    opacity: 0.95,
  });

  return layers;
}

function ellipsePath(cx: number, cy: number, rx: number, ry: number, rot: number): string {
  const steps = 64;
  let d = "";
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    const x0 = Math.cos(t) * rx;
    const y0 = Math.sin(t) * ry;
    const x = cx + x0 * Math.cos(rot) - y0 * Math.sin(rot);
    const y = cy + x0 * Math.sin(rot) + y0 * Math.cos(rot);
    d += `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
  }
  return `${d}Z`;
}

/** Simplified hypotrochoid (spirograph) path. */
function spiroPath(
  cx: number,
  cy: number,
  R: number,
  r: number,
  d: number,
  samples: number,
): string {
  let path = "";
  for (let i = 0; i <= samples; i += 1) {
    const t = (i / samples) * Math.PI * 2 * Math.max(1, Math.round(R / Math.max(r, 1)));
    const x = cx + (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
    const y = cy + (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
    path += `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
  }
  return path;
}
