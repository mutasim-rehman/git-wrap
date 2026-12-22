"use client";

import { useId, useMemo } from "react";
import { useReducedMotion } from "framer-motion";
import { hashSeed, mulberry32 } from "@/lib/visual/fingerprintArt";
import { ACID, BONE, COBALT, INK } from "@/lib/visual/archetypeTheme";

const W = 1200;
const H = 720;

const TERRA = "#c45c26";
const CADMIUM = "#e8c547";

export type ArchetypeArchitectureProps = {
  archetypeId: string;
  title: string;
  axes?: Record<string, number>;
  personalization?: {
    newRepos?: number;
    languages?: number;
    peakIntensity?: number;
    externalOrgs?: number;
  };
  className?: string;
};

function normalizeArchetype(id: string): string {
  if (id === "revisit-builder") return "flagship-focuser";
  if (id === "periodic-builder") return "steady-craft";
  if (id === "late-surge") return "burst-sprinter";
  return id;
}

function axisVal(axes: Record<string, number> | undefined, key: string, fallback: number) {
  return axes?.[key] ?? fallback;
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

function topoRing(cx: number, cy: number, r: number, steps: number, wobble: number, phase: number): string {
  let d = "";
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    const rr = r * (1 + Math.sin(t * 3 + phase) * wobble + Math.cos(t * 5 - phase) * wobble * 0.5);
    const x = cx + Math.cos(t) * rr;
    const y = cy + Math.sin(t) * rr;
    d += `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
  }
  return `${d}Z`;
}

function checkerboard(x: number, y: number, size: number, cols: number, rows: number) {
  const cells: { x: number; y: number }[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if ((row + col) % 2 === 0) cells.push({ x: x + col * size, y: y + row * size });
    }
  }
  return cells;
}

export function ArchetypeArchitecture({
  archetypeId,
  title,
  axes,
  personalization,
  className = "",
}: ArchetypeArchitectureProps) {
  const uid = useId().replace(/:/g, "");
  const reduceMotion = useReducedMotion();
  const id = normalizeArchetype(archetypeId);

  const content = useMemo(() => {
    const p = personalization ?? {};
    const langs = Math.max(1, p.languages ?? 4);
    const launches = Math.min(9, Math.max(3, p.newRepos ?? 5));
    const intensity = Math.min(100, p.peakIntensity ?? axisVal(axes, "intensity", 55));
    const strands = Math.max(3, Math.min(8, p.externalOrgs ?? 4));
    const rand = mulberry32(hashSeed(`${archetypeId}|arch`));

    switch (id) {
      case "serial-launcher": {
        const unit = 52;
        const cx = W * 0.42;
        const cy = H * 0.52;
        const blocks = [];
        for (let i = 0; i < launches; i += 1) {
          const col = i % 3;
          const row = Math.floor(i / 3);
          const ox = cx + (col - 1) * unit * 2.1 + row * unit * 0.35;
          const oy = cy - 40 + row * unit * 1.6 - col * unit * 0.35;
          blocks.push(
            <g key={i} opacity={0.95 - row * 0.05}>
              <polygon points={isoFace(ox, oy, unit, "top")} fill={ACID} />
              <polygon points={isoFace(ox, oy, unit, "left")} fill={i % 2 === 0 ? TERRA : INK} />
              <polygon points={isoFace(ox, oy, unit, "right")} fill={BONE} opacity={0.7} />
            </g>,
          );
        }
        const checkCells = checkerboard(W * 0.58, H * 0.12, 36, 12, 8);
        return (
          <>
            <rect width={W} height={H} fill={INK} />
            <polygon points={`0,${H} ${W * 0.35},${H * 0.55} ${W},${H * 0.72} ${W},${H}`} fill="#14120f" />
            {checkCells.map((c, i) => (
              <rect key={i} x={c.x} y={c.y} width={34} height={34} fill={i % 3 === 0 ? CADMIUM : COBALT} opacity={0.35} />
            ))}
            {blocks}
            <path
              d={`M120,${H - 80} L${W * 0.55},${H * 0.38} L${W - 60},${H * 0.55}`}
              fill="none"
              stroke={TERRA}
              strokeWidth={5}
              opacity={0.85}
            />
          </>
        );
      }
      case "steady-craft": {
        const cx = W * 0.5;
        const cy = H * 0.48;
        const rings = [];
        const weeks = 8 + Math.min(6, langs);
        for (let i = weeks; i >= 1; i -= 1) {
          const r = 40 + i * 38;
          rings.push(
            <path
              key={i}
              d={topoRing(cx, cy, r, 64, 0.035 + rand() * 0.04, i * 0.35)}
              fill="none"
              stroke={i % 2 === 0 ? ACID : BONE}
              strokeWidth={i < 3 ? 3 : 1.8}
              opacity={0.25 + (1 - i / weeks) * 0.55}
            />,
          );
        }
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-relief`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1a1915" />
                <stop offset="100%" stopColor={INK} />
              </linearGradient>
            </defs>
            <rect width={W} height={H} fill={`url(#${uid}-relief)`} />
            {rings}
            <ellipse cx={cx} cy={cy + 20} rx={W * 0.42} ry={H * 0.12} fill="#000" opacity={0.35} />
            {[0, 1, 2].map((layer) => (
              <path
                key={layer}
                d={`M80,${H - 120 - layer * 40} Q${W / 2},${H - 220 - layer * 60} ${W - 80},${H - 100 - layer * 35}`}
                fill="none"
                stroke={COBALT}
                strokeWidth={2}
                opacity={0.2 + layer * 0.1}
              />
            ))}
          </>
        );
      }
      case "burst-sprinter": {
        const slabs = [];
        const count = 5 + Math.floor(intensity / 18);
        for (let i = 0; i < count; i += 1) {
          const y = H * 0.2 + i * (H * 0.11);
          const skew = 28 + i * 4;
          slabs.push(
            <polygon
              key={i}
              points={`${60 + i * 20},${y} ${W - 40},${y - 30} ${W - 20},${y + 80} ${40 + i * 15},${y + skew + 60}`}
              fill={i % 3 === 0 ? "#ff4a2a" : i % 3 === 1 ? ACID : INK}
              opacity={0.75 - i * 0.06}
              stroke={BONE}
              strokeWidth={1.5}
            />,
          );
        }
        return (
          <>
            <rect width={W} height={H} fill="#160e0c" />
            {slabs}
            <path
              d={`M0,${H * 0.65} L${W * 0.4},${H * 0.35} L${W},${H * 0.5}`}
              fill="none"
              stroke={CADMIUM}
              strokeWidth={6}
              strokeLinecap="square"
            />
          </>
        );
      }
      case "open-source-bridge": {
        const deckY = H * 0.42;
        return (
          <>
            <rect width={W} height={H} fill={INK} />
            <polygon points={`0,${deckY + 120} 0,${H} ${W},${H} ${W},${deckY + 80}`} fill="#14120f" />
            <path
              d={`M80,${deckY} Q${W / 2},${deckY - 180} ${W - 80},${deckY}`}
              fill="none"
              stroke={COBALT}
              strokeWidth={14}
              strokeLinecap="square"
            />
            <path
              d={`M80,${deckY + 28} Q${W / 2},${deckY - 152} ${W - 80},${deckY + 28}`}
              fill="none"
              stroke={ACID}
              strokeWidth={6}
            />
            {Array.from({ length: strands }).map((_, i) => {
              const x = 120 + (i * (W - 240)) / Math.max(strands - 1, 1);
              return (
                <g key={i}>
                  <line x1={x} y1={deckY} x2={x} y2={deckY + 140} stroke={BONE} strokeWidth={3} opacity={0.5} />
                  <path
                    d={`M${x - 40},${deckY + 50} L${x},${deckY} L${x + 40},${deckY + 50}`}
                    fill="none"
                    stroke={TERRA}
                    strokeWidth={2.5}
                  />
                </g>
              );
            })}
            <rect x={W * 0.15} y={deckY + 18} width={W * 0.7} height={22} fill={CADMIUM} opacity={0.85} />
            <polygon points={`${W * 0.08},${deckY + 40} ${W * 0.12},${deckY - 60} ${W * 0.18},${deckY + 40}`} fill={COBALT} />
            <polygon points={`${W * 0.82},${deckY + 40} ${W * 0.88},${deckY - 60} ${W * 0.92},${deckY + 40}`} fill={COBALT} />
          </>
        );
      }
      case "flagship-focuser": {
        const layers = 7 + Math.min(4, launches);
        const strata = [];
        for (let i = 0; i < layers; i += 1) {
          const y = H * 0.22 + i * 52;
          strata.push(
            <rect
              key={i}
              x={W * 0.28}
              y={y}
              width={W * 0.44}
              height={48}
              fill={i % 2 === 0 ? "#2a2824" : "#1c1a16"}
              stroke={i === layers - 1 ? ACID : BONE}
              strokeWidth={i === layers - 1 ? 3 : 1}
              opacity={0.9 - i * 0.04}
            />,
          );
        }
        return (
          <>
            <rect width={W} height={H} fill={INK} />
            <rect x={W * 0.22} y={H * 0.15} width={W * 0.56} height={H * 0.7} fill="#0a0908" opacity={0.6} />
            {strata}
            <line x1={W * 0.5} y1={H * 0.12} x2={W * 0.5} y2={H * 0.88} stroke={COBALT} strokeWidth={2} opacity={0.35} />
          </>
        );
      }
      case "wide-palette": {
        const colors = [ACID, COBALT, TERRA, CADMIUM, "#ff4a2a", BONE];
        const grid = [];
        const cols = 6;
        const rows = 4;
        const cellW = W / cols;
        const cellH = H * 0.55 / rows;
        for (let row = 0; row < rows; row += 1) {
          for (let col = 0; col < cols; col += 1) {
            const ci = (row * cols + col) % colors.length;
            grid.push(
              <rect
                key={`${row}-${col}`}
                x={col * cellW + 8}
                y={H * 0.2 + row * cellH + 8}
                width={cellW - 16}
                height={cellH - 16}
                fill={colors[ci]}
                opacity={0.55 + (col / cols) * 0.35}
              />,
            );
          }
        }
        return (
          <>
            <rect width={W} height={H} fill={BONE} />
            <rect x={0} y={0} width={W} height={H * 0.18} fill={INK} />
            {grid}
            <circle cx={W * 0.78} cy={H * 0.78} r={90} fill={COBALT} opacity={0.25} />
            <rect x={W * 0.12} y={H * 0.82} width={W * 0.35} height={14} fill={INK} />
          </>
        );
      }
      case "quiet-year": {
        const cx = W * 0.62;
        const cy = H * 0.42;
        return (
          <>
            <rect width={W} height={H} fill="#f8f5ef" />
            <line x1={W * 0.2} y1={H} x2={W * 0.2} y2={H * 0.25} stroke={INK} strokeWidth={8} />
            <line x1={W * 0.18} y1={H * 0.28} x2={cx} y2={cy} stroke={INK} strokeWidth={3} />
            <ellipse cx={cx} cy={cy + 8} rx={140} ry={28} fill={INK} opacity={0.08} />
            {[0, 1, 2, 3].map((tick) => {
              const a = -Math.PI / 2 + (tick * Math.PI) / 6;
              return (
                <line
                  key={tick}
                  x1={cx + Math.cos(a) * 100}
                  y1={cy + Math.sin(a) * 100}
                  x2={cx + Math.cos(a) * 120}
                  y2={cy + Math.sin(a) * 120}
                  stroke={INK}
                  strokeWidth={2}
                />
              );
            })}
            <circle cx={cx} cy={cy} r={118} fill="none" stroke={INK} strokeWidth={2} opacity={0.35} />
            <polygon points={`${W * 0.08},${H - 40} ${W * 0.35},${H - 40} ${W * 0.28},${H * 0.88} ${W * 0.15},${H * 0.88}`} fill={INK} opacity={0.06} />
          </>
        );
      }
      default: {
        return (
          <>
            <rect width={W} height={H} fill={INK} />
            <polygon points={`0,0 ${W},0 ${W * 0.72},${H} 0,${H}`} fill="#1c1a16" opacity={0.9} />
            <polygon points={`${W * 0.35},0 ${W},0 ${W},${H * 0.65}`} fill={COBALT} opacity={0.22} />
            <line x1={0} y1={H * 0.7} x2={W} y2={H * 0.25} stroke={ACID} strokeWidth={4} />
            <line x1={0} y1={H * 0.78} x2={W} y2={H * 0.33} stroke={BONE} strokeWidth={1.5} opacity={0.5} />
          </>
        );
      }
    }
  }, [archetypeId, axes, id, personalization, uid]);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`h-auto w-full max-w-none ${className}`}
      role="img"
      aria-label={`${title} architectural composition`}
      style={reduceMotion ? undefined : { willChange: "transform" }}
    >
      {content}
    </svg>
  );
}