import type { FingerprintAxis } from "@/lib/intelligence/types";
import { FINGERPRINT_AXES } from "@/lib/intelligence/fingerprint";
import { hashSeed, mulberry32 } from "./fingerprintArt";

export type EmblemSpec = {
  size: number;
  seed: string;
  archetypeId: string;
  axes: Record<FingerprintAxis, number>;
  /** Personalization drivers from the live wrap. */
  personalization?: {
    newRepos?: number;
    languages?: number;
    activeWeeks?: number;
    peakIntensity?: number;
    externalOrgs?: number;
    mergedPrs?: number;
    languageShares?: { name: string; share: number; color: string | null }[];
  };
  ink: string;
  bone: string;
  accent: string;
  secondary: string;
};

export type EmblemLayer =
  | {
      kind: "circle";
      cx: number;
      cy: number;
      r: number;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      kind: "path";
      d: string;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
      fillRule?: "evenodd";
      strokeLinecap?: "round" | "square" | "butt";
      strokeLinejoin?: "round" | "miter" | "bevel";
    }
  | {
      kind: "ring";
      cx: number;
      cy: number;
      r: number;
      stroke: string;
      strokeWidth: number;
      opacity?: number;
      dash?: string;
    }
  | {
      kind: "text";
      x: number;
      y: number;
      text: string;
      fill: string;
      fontSize: number;
      fontFamily?: string;
      anchor?: "start" | "middle" | "end";
      opacity?: number;
      letterSpacing?: number;
    }
  | {
      /** Curved rim engraving along a circular SVG path. */
      kind: "textPath";
      id: string;
      d: string;
      text: string;
      fill: string;
      fontSize: number;
      fontFamily?: string;
      opacity?: number;
      letterSpacing?: number;
      startOffset?: string;
    }
  | {
      kind: "poly";
      points: string;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    };

/**
 * Heraldic / embroidered collectible crest — each archetype has a
 * fundamentally different geometric architecture (not shape variations
 * of one drawing). Personalized by the developer's live metrics.
 */
export function buildDeveloperEmblem(spec: EmblemSpec): EmblemLayer[] {
  const id = normalizeArchetype(spec.archetypeId);
  switch (id) {
    case "serial-launcher":
      return serialLauncherCrest(spec);
    case "steady-craft":
      return steadyCraftCrest(spec);
    case "burst-sprinter":
      return burstSprinterCrest(spec);
    case "open-source-bridge":
      return openSourceBridgeCrest(spec);
    case "flagship-focuser":
      return flagshipFocuserCrest(spec);
    case "wide-palette":
      return widePaletteCrest(spec);
    case "quiet-year":
      return quietYearCrest(spec);
    default:
      return measuredBuilderCrest(spec);
  }
}

function normalizeArchetype(id: string): string {
  if (id === "revisit-builder") return "flagship-focuser";
  if (id === "periodic-builder") return "steady-craft";
  if (id === "late-surge") return "burst-sprinter";
  if (id === "measured-builder") return "measured-builder";
  return id;
}

function sealChrome(
  spec: EmblemSpec,
  title: string,
  fill: string = spec.ink,
): EmblemLayer[] {
  const { size, bone, accent } = spec;
  const cx = size / 2;
  const cy = size / 2;
  // Keep the disc well inside the box so stroke + export AA never clip the rim.
  const outer = size * 0.42;
  const layers: EmblemLayer[] = [
    { kind: "circle", cx, cy, r: outer, fill },
    // Stitched patch rim
    {
      kind: "ring",
      cx,
      cy,
      r: outer - size * 0.018,
      stroke: bone,
      strokeWidth: size * 0.012,
      opacity: 0.92,
    },
    {
      kind: "ring",
      cx,
      cy,
      r: outer - size * 0.038,
      stroke: accent,
      strokeWidth: size * 0.006,
      opacity: 0.55,
      dash: `${size * 0.018} ${size * 0.014}`,
    },
    {
      kind: "ring",
      cx,
      cy,
      r: outer - size * 0.055,
      stroke: bone,
      strokeWidth: 1.2,
      opacity: 0.35,
    },
  ];

  // Curved rim engraving: bottom arc left→right so lettering reads upright.
  const rimR = outer - size * 0.072;
  const micro = `GITWRAP · ${title}`.toUpperCase();
  // sweep-flag 0 = counterclockwise from left point → travels along the bottom.
  const rimPath = `M ${cx - rimR} ${cy} A ${rimR} ${rimR} 0 0 0 ${cx + rimR} ${cy}`;
  const pathId = `rim-${spec.seed.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${title.replace(/\s+/g, "-").toLowerCase()}`;
  layers.push({
    kind: "textPath",
    id: pathId,
    d: rimPath,
    text: micro,
    fill: bone,
    fontSize: Math.max(6.5, size * 0.028),
    fontFamily: "ui-monospace, monospace",
    opacity: 0.82,
    letterSpacing: 1.8,
    startOffset: "8%",
  });

  return layers;
}

/** Isometric impossible-cube / modular architectural monolith. */
function serialLauncherCrest(spec: EmblemSpec): EmblemLayer[] {
  const { size, accent, secondary, bone, personalization } = spec;
  const cx = size / 2;
  const cy = size / 2;
  const layers = sealChrome(spec, "SERIAL LAUNCHER");
  const launches = Math.max(3, Math.min(9, personalization?.newRepos ?? 6));
  const langs = Math.max(1, Math.min(6, personalization?.languages ?? 3));
  // Keep the monolith inside the embroidered disc (inner track ~0.36·size).
  const unit = size * 0.038;

  // Isometric cube stack — launch grid facets
  for (let i = 0; i < launches; i += 1) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const ox = cx + (col - 1) * unit * 1.85 + row * unit * 0.22;
    const oy = cy - size * 0.015 + row * unit * 1.35 - col * unit * 0.22;
    const top = isoFace(ox, oy, unit, "top");
    const left = isoFace(ox, oy, unit, "left");
    const right = isoFace(ox, oy, unit, "right");
    layers.push({ kind: "poly", points: top, fill: accent, opacity: 0.95 });
    layers.push({
      kind: "poly",
      points: left,
      fill: i % 2 === 0 ? secondary : "#1a1915",
      opacity: 0.9,
    });
    layers.push({
      kind: "poly",
      points: right,
      fill: bone,
      opacity: 0.55 + (langs / 12) * (i % langs === 0 ? 0.35 : 0.1),
    });
  }

  // Impossible edge accent — stays inside the disc
  layers.push({
    kind: "path",
    d: `M${cx - unit * 2.4},${cy + unit * 0.6} L${cx},${cy - unit * 1.8} L${cx + unit * 2.4},${cy + unit * 0.6}`,
    fill: "none",
    stroke: accent,
    strokeWidth: 2,
    opacity: 0.85,
    strokeLinecap: "square",
  });

  return layers;
}

function isoFace(
  ox: number,
  oy: number,
  u: number,
  face: "top" | "left" | "right",
): string {
  if (face === "top") {
    return `${ox},${oy - u} ${ox + u * 1.6},${oy - u * 0.35} ${ox},${oy + u * 0.3} ${ox - u * 1.6},${oy - u * 0.35}`;
  }
  if (face === "left") {
    return `${ox - u * 1.6},${oy - u * 0.35} ${ox},${oy + u * 0.3} ${ox},${oy + u * 1.7} ${ox - u * 1.6},${oy + u * 1.05}`;
  }
  return `${ox + u * 1.6},${oy - u * 0.35} ${ox},${oy + u * 0.3} ${ox},${oy + u * 1.7} ${ox + u * 1.6},${oy + u * 1.05}`;
}

/** Precision watchmaker / carved woodblock topographic strata. */
function steadyCraftCrest(spec: EmblemSpec): EmblemLayer[] {
  const { size, accent, bone, secondary, axes, personalization } = spec;
  const cx = size / 2;
  const cy = size / 2;
  const layers = sealChrome(spec, "STEADY CRAFT", "#14120f");
  const steadiness = (axes.cadence / 100) * 0.7 + 0.3;
  const weeks = Math.max(4, Math.min(10, personalization?.activeWeeks ?? 7));
  const rand = mulberry32(hashSeed(`${spec.seed}|steady`));

  for (let i = weeks; i >= 1; i -= 1) {
    const r = size * (0.08 + i * 0.032 * steadiness);
    const wobble = 0.04 + rand() * 0.05;
    layers.push({
      kind: "path",
      d: topoRing(cx, cy, r, 48, wobble, i * 0.4),
      fill: "none",
      stroke: i % 2 === 0 ? accent : bone,
      strokeWidth: i === 1 ? 2.4 : 1.3,
      opacity: 0.35 + (1 - i / weeks) * 0.55,
    });
  }

  // Watchmaker tick marks
  for (let i = 0; i < 12; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 12;
    const r0 = size * 0.34;
    const r1 = size * (i % 3 === 0 ? 0.39 : 0.37);
    layers.push({
      kind: "path",
      d: `M${cx + Math.cos(a) * r0},${cy + Math.sin(a) * r0} L${cx + Math.cos(a) * r1},${cy + Math.sin(a) * r1}`,
      fill: "none",
      stroke: secondary,
      strokeWidth: i % 3 === 0 ? 2.2 : 1.1,
      opacity: 0.7,
    });
  }

  layers.push({
    kind: "circle",
    cx,
    cy,
    r: size * 0.04,
    fill: accent,
  });
  layers.push({
    kind: "path",
    d: `M${cx},${cy} L${cx + size * 0.12},${cy - size * 0.02}`,
    fill: "none",
    stroke: bone,
    strokeWidth: 2,
  });
  layers.push({
    kind: "path",
    d: `M${cx},${cy} L${cx - size * 0.02},${cy - size * 0.16}`,
    fill: "none",
    stroke: accent,
    strokeWidth: 1.6,
  });

  return layers;
}

function topoRing(
  cx: number,
  cy: number,
  r: number,
  steps: number,
  wobble: number,
  phase: number,
): string {
  let d = "";
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    const rr = r * (1 + Math.sin(t * 3 + phase) * wobble + Math.cos(t * 5 - phase) * wobble * 0.5);
    const x = cx + Math.cos(t) * rr;
    const y = cy + Math.sin(t) * rr;
    d += `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
  }
  return `${d}Z`;
}

/** Dynamic angular lightning-ridge / kinetic chevron crest. */
function burstSprinterCrest(spec: EmblemSpec): EmblemLayer[] {
  const { size, accent, secondary, bone, personalization } = spec;
  const cx = size / 2;
  const cy = size / 2;
  const layers = sealChrome(spec, "BURST SPRINTER", "#160e0c");
  const intensity = Math.min(
    1,
    (personalization?.peakIntensity ?? spec.axes.intensity) / 100,
  );
  const waves = 3 + Math.floor(intensity * 4);

  for (let w = 0; w < waves; w += 1) {
    const inset = w * size * 0.035;
    const amp = size * (0.08 + intensity * 0.1) * (1 - w * 0.12);
    layers.push({
      kind: "path",
      d: chevronBolt(cx, cy - size * 0.05 + inset * 0.3, size * 0.32 - inset, amp, 5 + w),
      fill: "none",
      stroke: w === 0 ? accent : w % 2 === 0 ? secondary : bone,
      strokeWidth: 3.5 - w * 0.45,
      opacity: 0.95 - w * 0.12,
      strokeLinejoin: "miter",
      strokeLinecap: "square",
    });
  }

  // Angular ridge fill
  layers.push({
    kind: "path",
    d: `M${cx - size * 0.22},${cy + size * 0.18} L${cx},${cy - size * 0.22} L${cx + size * 0.22},${cy + size * 0.18} Z`,
    fill: accent,
    opacity: 0.18,
  });

  return layers;
}

function chevronBolt(
  cx: number,
  cy: number,
  width: number,
  amp: number,
  zigs: number,
): string {
  let d = `M${(cx - width).toFixed(2)},${(cy + amp).toFixed(2)}`;
  for (let i = 0; i < zigs; i += 1) {
    const t = (i + 1) / zigs;
    const x = cx - width + t * width * 2;
    const y = cy + (i % 2 === 0 ? -amp : amp) * (1 - t * 0.15);
    d += ` L${x.toFixed(2)},${y.toFixed(2)}`;
  }
  return d;
}

/** Interlocking architectural truss / Celtic-modern geometric knot. */
function openSourceBridgeCrest(spec: EmblemSpec): EmblemLayer[] {
  const { size, accent, secondary, bone, personalization } = spec;
  const cx = size / 2;
  const cy = size / 2;
  const layers = sealChrome(spec, "OPEN SOURCE BRIDGE");
  const strands = Math.max(
    3,
    Math.min(7, (personalization?.externalOrgs ?? 3) + (personalization?.mergedPrs ? 1 : 0)),
  );

  // Truss frame
  const r = size * 0.28;
  for (let i = 0; i < strands; i += 1) {
    const a0 = -Math.PI / 2 + (i * Math.PI * 2) / strands;
    const a1 = -Math.PI / 2 + ((i + 2) * Math.PI * 2) / strands;
    const x0 = cx + Math.cos(a0) * r;
    const y0 = cy + Math.sin(a0) * r;
    const x1 = cx + Math.cos(a1) * r;
    const y1 = cy + Math.sin(a1) * r;
    layers.push({
      kind: "path",
      d: `M${x0},${y0} Q${cx},${cy} ${x1},${y1}`,
      fill: "none",
      stroke: i % 2 === 0 ? accent : secondary,
      strokeWidth: 3.2,
      opacity: 0.85,
    });
  }

  // Knot crossings
  for (let i = 0; i < strands; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / strands + Math.PI / strands;
    layers.push({
      kind: "circle",
      cx: cx + Math.cos(a) * r * 0.55,
      cy: cy + Math.sin(a) * r * 0.55,
      r: size * 0.028,
      fill: bone,
      stroke: accent,
      strokeWidth: 1.5,
    });
  }

  layers.push({
    kind: "circle",
    cx,
    cy,
    r: size * 0.06,
    fill: secondary,
    opacity: 0.9,
  });
  layers.push({
    kind: "circle",
    cx,
    cy,
    r: size * 0.028,
    fill: accent,
  });

  return layers;
}

/** Deep concentric geological core / monumental heraldic monolith. */
function flagshipFocuserCrest(spec: EmblemSpec): EmblemLayer[] {
  const { size, accent, secondary, bone, axes } = spec;
  const cx = size / 2;
  const cy = size / 2;
  const layers = sealChrome(spec, "FLAGSHIP FOCUSER", "#0a121c");
  const depth = 4 + Math.floor((axes.focus / 100) * 4);

  for (let i = depth; i >= 1; i -= 1) {
    const r = size * (0.06 + i * 0.055);
    layers.push({
      kind: "circle",
      cx,
      cy: cy + (depth - i) * 1.2,
      r,
      fill: i % 2 === 0 ? secondary : "#122038",
      opacity: 0.55 + (1 - i / depth) * 0.4,
    });
    layers.push({
      kind: "ring",
      cx,
      cy: cy + (depth - i) * 1.2,
      r: r * 0.92,
      stroke: bone,
      strokeWidth: 1,
      opacity: 0.25,
    });
  }

  // Monolith seal
  const mw = size * 0.12;
  const mh = size * 0.28;
  layers.push({
    kind: "poly",
    points: `${cx - mw},${cy + mh * 0.35} ${cx - mw * 0.7},${cy - mh} ${cx + mw * 0.7},${cy - mh} ${cx + mw},${cy + mh * 0.35}`,
    fill: accent,
    opacity: 0.95,
  });
  layers.push({
    kind: "path",
    d: `M${cx},${cy - mh * 0.85} L${cx},${cy + mh * 0.2}`,
    fill: "none",
    stroke: bone,
    strokeWidth: 2,
    opacity: 0.7,
  });

  return layers;
}

/** Bauhaus chromatic prism / risograph mosaic from language shares. */
function widePaletteCrest(spec: EmblemSpec): EmblemLayer[] {
  const { size, accent, bone, personalization } = spec;
  const cx = size / 2;
  const cy = size / 2;
  const layers = sealChrome(spec, "WIDE PALETTE", "#12110f");
  const shares = personalization?.languageShares?.slice(0, 6) ?? [
    { name: "A", share: 0.35, color: accent },
    { name: "B", share: 0.25, color: "#2457ff" },
    { name: "C", share: 0.2, color: "#ff4a2a" },
    { name: "D", share: 0.2, color: bone },
  ];
  const total = shares.reduce((s, x) => s + x.share, 0) || 1;
  let angle = -Math.PI / 2;

  shares.forEach((share, index) => {
    const sweep = (share.share / total) * Math.PI * 2;
    const r = size * (0.18 + (index % 3) * 0.04);
    layers.push({
      kind: "path",
      d: wedge(cx, cy, r, angle, angle + sweep),
      fill: share.color || paletteFallback(index),
      opacity: 0.9,
      stroke: bone,
      strokeWidth: 1.5,
    });
    angle += sweep;
  });

  // Bauhaus bars
  layers.push({
    kind: "path",
    d: `M${cx - size * 0.2},${cy + size * 0.22} h${size * 0.4}`,
    fill: "none",
    stroke: accent,
    strokeWidth: 6,
    opacity: 0.85,
  });
  layers.push({
    kind: "circle",
    cx: cx - size * 0.12,
    cy: cy - size * 0.08,
    r: size * 0.045,
    fill: bone,
  });
  layers.push({
    kind: "poly",
    points: `${cx + size * 0.05},${cy - size * 0.16} ${cx + size * 0.18},${cy - size * 0.02} ${cx + size * 0.02},${cy - size * 0.02}`,
    fill: "#ff4a2a",
  });

  return layers;
}

function wedge(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const x0 = cx + Math.cos(a0) * r;
  const y0 = cy + Math.sin(a0) * r;
  const x1 = cx + Math.cos(a1) * r;
  const y1 = cy + Math.sin(a1) * r;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${cx},${cy} L${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} Z`;
}

function paletteFallback(index: number): string {
  return ["#d6ff3f", "#2457ff", "#ff4a2a", "#e8c547", "#f3eee4", "#9a9286"][index % 6]!;
}

/** Refined minimalist compass-star / delicate ink-seal. */
function quietYearCrest(spec: EmblemSpec): EmblemLayer[] {
  const { size, accent, bone, secondary } = spec;
  const cx = size / 2;
  const cy = size / 2;
  const layers = sealChrome(spec, "QUIET YEAR", "#141310");

  // Compass rose
  const tips = 8;
  let star = "";
  for (let i = 0; i < tips * 2; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / tips;
    const r = i % 2 === 0 ? size * 0.3 : size * 0.12;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    star += `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
  }
  layers.push({
    kind: "path",
    d: `${star}Z`,
    fill: bone,
    opacity: 0.15,
    stroke: accent,
    strokeWidth: 1.6,
  });

  layers.push({
    kind: "path",
    d: `M${cx},${cy - size * 0.32} L${cx},${cy + size * 0.32} M${cx - size * 0.32},${cy} L${cx + size * 0.32},${cy}`,
    fill: "none",
    stroke: secondary,
    strokeWidth: 1.2,
    opacity: 0.7,
  });
  layers.push({
    kind: "circle",
    cx,
    cy,
    r: size * 0.035,
    fill: accent,
  });
  layers.push({
    kind: "ring",
    cx,
    cy,
    r: size * 0.14,
    stroke: bone,
    strokeWidth: 1,
    opacity: 0.4,
  });

  return layers;
}

/** Fallback measured builder — diagonal slash seal (still distinct). */
function measuredBuilderCrest(spec: EmblemSpec): EmblemLayer[] {
  const { size, accent, secondary, bone, axes } = spec;
  const cx = size / 2;
  const cy = size / 2;
  const layers = sealChrome(spec, "MEASURED BUILDER");
  const top = FINGERPRINT_AXES.slice()
    .sort((a, b) => axes[b] - axes[a])
    .slice(0, 3);

  layers.push({
    kind: "path",
    d: `M${cx - size * 0.28},${cy + size * 0.22} L${cx + size * 0.28},${cy - size * 0.22}`,
    fill: "none",
    stroke: accent,
    strokeWidth: 10,
    opacity: 0.9,
    strokeLinecap: "square",
  });
  layers.push({
    kind: "path",
    d: `M${cx - size * 0.22},${cy + size * 0.26} L${cx + size * 0.22},${cy - size * 0.18}`,
    fill: "none",
    stroke: secondary,
    strokeWidth: 3,
    opacity: 0.7,
  });

  top.forEach((axis, index) => {
    const y = cy - size * 0.12 + index * size * 0.09;
    layers.push({
      kind: "circle",
      cx: cx - size * 0.18,
      cy: y,
      r: 3 + (axes[axis] / 100) * 5,
      fill: index === 0 ? accent : bone,
      opacity: 0.85,
    });
  });

  return layers;
}
