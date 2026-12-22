"use client";

import { useMemo, useState } from "react";
import type { ProjectUniverseItem } from "@/lib/narrative/types";
import { languageColor } from "@/lib/wrap/languages";
import { universeStatusLabel } from "@/lib/visual/circlePack";
import { truncateLabel } from "@/lib/format";

type Building = {
  id: string;
  name: string;
  fullName: string;
  language: string | null;
  stars: number;
  status: ProjectUniverseItem["status"];
  description: string | null;
  htmlUrl?: string;
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  accent: string;
  isNew: boolean;
  terrace: number;
};

/**
 * Isometric architectural skyline — multi-face shading, setbacks, facade grids.
 * ViewBox auto-framed so the city fills the viewport confidently.
 */
export function UniverseSkyline({
  items,
  seed,
  className = "",
}: {
  items: ProjectUniverseItem[];
  seed: string;
  className?: string;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const layout = useMemo(
    () => layoutBuildings(items.slice(0, 16), seed),
    [items, seed],
  );
  const { buildings, viewBox } = layout;
  const active = buildings.find((b) => b.id === selected) ?? null;
  const created = items.filter((i) => i.status === "started").length;
  const activeCount = items.length;

  // Non-overlapping labels: only tallest / selected
  const labelIds = useMemo(() => {
    const sorted = [...buildings].sort((a, b) => b.h - a.h);
    const keep = new Set(sorted.slice(0, 5).map((b) => b.id));
    if (selected) keep.add(selected);
    return keep;
  }, [buildings, selected]);

  return (
    <div className={`flex min-h-0 w-full flex-1 flex-col gap-1.5 ${className}`}>
      <div className="relative min-h-0 flex-1 overflow-hidden bg-ink" style={{ minHeight: "48vh" }}>
        <svg
          viewBox={viewBox}
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Isometric project skyline"
        >
          <rect
            x={parseView(viewBox).x}
            y={parseView(viewBox).y}
            width={parseView(viewBox).w}
            height={parseView(viewBox).h}
            fill="#0c0b09"
          />

          {/* Architectural plaza / ground plane */}
          <g opacity={0.5} stroke="#e7dcc8" strokeWidth={0.55}>
            {Array.from({ length: 16 }, (_, i) => {
              const t = i / 15;
              const y = layout.groundY + t * layout.groundDepth;
              return (
                <line
                  key={`h-${i}`}
                  x1={layout.groundMinX}
                  y1={y}
                  x2={layout.groundMaxX}
                  y2={y - 28 + t * 18}
                />
              );
            })}
            {Array.from({ length: 14 }, (_, i) => {
              const x = layout.groundMinX + i * ((layout.groundMaxX - layout.groundMinX) / 13);
              return (
                <line
                  key={`v-${i}`}
                  x1={x}
                  y1={layout.groundY - 8}
                  x2={x - 70 + i * 3}
                  y2={layout.groundY + layout.groundDepth}
                />
              );
            })}
          </g>

          {/* Soft plaza fill */}
          <polygon
            points={[
              [layout.groundMinX + 20, layout.groundY],
              [layout.groundMaxX - 20, layout.groundY - 30],
              [layout.groundMaxX - 40, layout.groundY + layout.groundDepth],
              [layout.groundMinX + 40, layout.groundY + layout.groundDepth + 20],
            ]
              .map((p) => p.join(","))
              .join(" ")}
            fill="#f3eee4"
            opacity={0.04}
          />

          {buildings.map((b) => (
            <g
              key={b.id}
              role="button"
              tabIndex={0}
              aria-label={`${b.name}, ${universeStatusLabel(b.status)}`}
              onClick={() => setSelected(b.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelected(b.id);
                }
              }}
              style={{ cursor: "pointer" }}
              opacity={selected && selected !== b.id ? 0.4 : 1}
            >
              <IsometricBuilding building={b} highlighted={selected === b.id} />
              {labelIds.has(b.id) ? (
                <text
                  x={b.x + b.w * 0.5 + b.d * 0.35}
                  y={b.y - b.h - 14}
                  textAnchor="middle"
                  fill="#f3eee4"
                  fontSize="11"
                  fontFamily="ui-monospace, monospace"
                  letterSpacing="0.04em"
                  opacity={0.9}
                >
                  {truncateLabel(b.name, 14).toUpperCase()}
                </text>
              ) : null}
            </g>
          ))}
        </svg>
      </div>

      <p className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-bone/55">
        {created} repositories created · {activeCount} active · tap a building
      </p>

      {active ? (
        <div className="shrink-0 border border-bone/25 bg-ink/90 px-3 py-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-display text-base font-bold tracking-tight text-bone">{active.name}</p>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-bone/55">
              {universeStatusLabel(active.status)}
              {active.language ? ` · ${active.language}` : ""}
              {active.stars ? ` · ★ ${active.stars}` : ""}
            </p>
          </div>
          {active.description ? (
            <p className="mt-1 line-clamp-2 font-serif text-sm italic text-bone/70">
              {active.description}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function parseView(vb: string) {
  const [x, y, w, h] = vb.split(/\s+/).map(Number);
  return { x: x ?? 0, y: y ?? 0, w: w ?? 720, h: h ?? 520 };
}

function IsometricBuilding({
  building: b,
  highlighted,
}: {
  building: Building;
  highlighted: boolean;
}) {
  const { x, y, w, d, h, accent, isNew, terrace } = b;
  const faces = buildFaces(x, y, w, d, h, terrace);
  const stroke = highlighted ? "#d6ff3f" : "#0c0b09";

  return (
    <g>
      {/* Shadow footprint */}
      <polygon
        points={poly([
          [x + 6, y + 4],
          [x + w + 6, y - w * 0.35 + 4],
          [x + w + d + 6, y - w * 0.35 + d * 0.35 + 4],
          [x + d + 6, y + d * 0.35 + 4],
        ])}
        fill="#000"
        opacity={0.35}
      />
      <polygon points={poly(faces.left)} fill="#161412" stroke={stroke} strokeWidth={highlighted ? 1.4 : 0.8} />
      <polygon points={poly(faces.right)} fill={accent} opacity={0.92} stroke={stroke} strokeWidth={0.7} />
      <polygon points={poly(faces.top)} fill="#2a2722" stroke={accent} strokeWidth={highlighted ? 1.6 : 1} />

      {/* Stepped terrace / setback */}
      {terrace > 0 ? (
        <>
          <polygon points={poly(faces.terraceLeft)} fill="#1c1a16" stroke={stroke} strokeWidth={0.6} />
          <polygon points={poly(faces.terraceRight)} fill={accent} opacity={0.7} stroke={stroke} strokeWidth={0.5} />
          <polygon points={poly(faces.terraceTop)} fill="#3a3630" stroke={accent} strokeWidth={0.8} />
        </>
      ) : null}

      {/* Facade window / grid striations on right face */}
      {Array.from({ length: Math.max(2, Math.floor(h / 16)) }, (_, row) =>
        Array.from({ length: Math.max(2, Math.floor(w / 14)) }, (_, col) => {
          const wx = x + d * 0.22 + col * (w * 0.28);
          const wy = y - h + d * 0.38 + row * 13 + 6;
          if (wy > y + d * 0.15) return null;
          return (
            <rect
              key={`${row}-${col}`}
              x={wx}
              y={wy}
              width={Math.max(3, w * 0.14)}
              height={3.5}
              fill="#0c0b09"
              opacity={0.42}
            />
          );
        }),
      )}

      {/* Vertical striations on left face */}
      {Array.from({ length: Math.max(1, Math.floor(d / 10)) }, (_, i) => {
        const lx = x + (i + 1) * (d / (Math.floor(d / 10) + 1));
        return (
          <line
            key={`str-${i}`}
            x1={lx}
            y1={y - h + ((lx - x) / d) * d * 0.35}
            x2={lx}
            y2={y + ((lx - x) / d) * d * 0.35}
            stroke="#f3eee4"
            strokeWidth={0.4}
            opacity={0.12}
          />
        );
      })}

      {isNew ? (
        <>
          <line
            x1={x + w * 0.5 + d * 0.4}
            y1={y - h - (terrace > 0 ? terrace + 8 : 4)}
            x2={x + w * 0.5 + d * 0.4}
            y2={y - h - (terrace > 0 ? terrace + 22 : 18)}
            stroke="#d6ff3f"
            strokeWidth={1.5}
          />
          <circle
            cx={x + w * 0.5 + d * 0.4}
            cy={y - h - (terrace > 0 ? terrace + 24 : 20)}
            r={3.2}
            fill="#d6ff3f"
          />
        </>
      ) : null}
    </g>
  );
}

function buildFaces(x: number, y: number, w: number, d: number, h: number, terrace: number) {
  const topY = y - h;
  const top = [
    [x, topY],
    [x + w, topY - w * 0.35],
    [x + w + d, topY - w * 0.35 + d * 0.35],
    [x + d, topY + d * 0.35],
  ];
  const left = [
    [x, topY],
    [x + d, topY + d * 0.35],
    [x + d, y + d * 0.35],
    [x, y],
  ];
  const right = [
    [x + d, topY + d * 0.35],
    [x + w + d, topY - w * 0.35 + d * 0.35],
    [x + w + d, y - w * 0.35 + d * 0.35],
    [x + d, y + d * 0.35],
  ];

  const tw = w * 0.55;
  const td = d * 0.55;
  const ty = topY - terrace;
  const ox = x + w * 0.22;
  const terraceTop = [
    [ox, ty],
    [ox + tw, ty - tw * 0.35],
    [ox + tw + td, ty - tw * 0.35 + td * 0.35],
    [ox + td, ty + td * 0.35],
  ];
  const terraceLeft = [
    [ox, ty],
    [ox + td, ty + td * 0.35],
    [ox + td, topY + td * 0.35],
    [ox, topY],
  ];
  const terraceRight = [
    [ox + td, ty + td * 0.35],
    [ox + tw + td, ty - tw * 0.35 + td * 0.35],
    [ox + tw + td, topY - tw * 0.35 + td * 0.35],
    [ox + td, topY + td * 0.35],
  ];

  return { top, left, right, terraceTop, terraceLeft, terraceRight };
}

function poly(pts: number[][]) {
  return pts.map((p) => p.join(",")).join(" ");
}

function layoutBuildings(items: ProjectUniverseItem[], seed: string) {
  const rng = mulberry32(hash(seed));
  const maxStars = Math.max(1, ...items.map((i) => i.stars));
  const cols = Math.ceil(Math.sqrt(Math.max(1, items.length)));

  const buildings: Building[] = items.map((item, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const activity =
      (item.status === "started" ? 1 : 0.55) +
      (item.status === "maintained" ? 0.75 : 0) +
      (item.status === "revisited" ? 0.65 : 0) +
      item.stars / maxStars;
    const h = 70 + activity * 170 + rng() * 32;
    const w = 34 + (item.stars / maxStars) * 42 + rng() * 12;
    const d = 26 + (item.stars / maxStars) * 24;
    const isoX = col * 64 - row * 48;
    const isoY = col * 24 + row * 38;
    const terrace = activity > 1.4 ? 18 + rng() * 14 : activity > 1.0 ? 10 + rng() * 8 : 0;
    return {
      id: item.fullName,
      name: item.name,
      fullName: item.fullName,
      language: item.language,
      stars: item.stars,
      status: item.status,
      description: item.description,
      x: isoX,
      y: isoY,
      w,
      d,
      h,
      accent: languageColor(item.language ?? "Other", null),
      isNew: item.status === "started",
      terrace,
    };
  });

  // Compute bounding box including heights and labels, then pad for framing
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const b of buildings) {
    const left = b.x;
    const right = b.x + b.w + b.d;
    const top = b.y - b.h - b.terrace - 36;
    const bot = b.y + b.d * 0.35 + 8;
    minX = Math.min(minX, left);
    maxX = Math.max(maxX, right);
    minY = Math.min(minY, top);
    maxY = Math.max(maxY, bot);
  }
  if (!Number.isFinite(minX)) {
    minX = 0;
    minY = 0;
    maxX = 720;
    maxY = 520;
  }

  const padX = 28;
  const padY = 24;
  const contentW = maxX - minX;
  const contentH = maxY - minY;
  // Shift buildings into positive space relative to viewBox
  const offsetX = -minX + padX;
  const offsetY = -minY + padY;
  for (const b of buildings) {
    b.x += offsetX;
    b.y += offsetY;
  }

  const vbW = contentW + padX * 2;
  const vbH = contentH + padY * 2;
  // Tight viewBox so the city fills the frame
  const viewBox = `0 0 ${Math.max(520, vbW).toFixed(0)} ${Math.max(400, vbH).toFixed(0)}`;

  return {
    buildings,
    viewBox,
    groundY: offsetY + (maxY - minY) * 0.55,
    groundDepth: Math.max(80, contentH * 0.35),
    groundMinX: padX - 20,
    groundMaxX: vbW - padX + 20,
  };
}

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a: number) {
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
