"use client";

import { useMemo, useState } from "react";
import type { ProjectUniverseItem } from "@/lib/narrative/types";
import { languageColor } from "@/lib/wrap/languages";
import { universeStatusLabel } from "@/lib/visual/circlePack";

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
};

/**
 * Isometric illuminated architectural city block — each repo is a building.
 * Height = activity, footprint = scale/stars, accent = language, spire = newly created.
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
  const width = 720;
  const height = 520;
  const buildings = useMemo(
    () => layoutBuildings(items.slice(0, 18), width, height, seed),
    [items, seed],
  );
  const active = buildings.find((b) => b.id === selected) ?? null;
  const created = items.filter((i) => i.status === "started").length;
  const activeCount = items.length;

  return (
    <div className={`flex min-h-0 w-full flex-1 flex-col gap-2 ${className}`}>
      <div className="relative min-h-0 flex-1 overflow-hidden bg-ink">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full"
          role="img"
          aria-label="Isometric project skyline"
        >
          <rect width={width} height={height} fill="#0c0b09" />
          {/* Ground plane grid */}
          <g opacity={0.55} stroke="#e8a838" strokeWidth={0.7}>
            {Array.from({ length: 14 }, (_, i) => {
              const t = i / 13;
              const y = 320 + t * 160;
              return (
                <line
                  key={`h-${i}`}
                  x1={40}
                  y1={y}
                  x2={width - 40}
                  y2={y - 40 + t * 20}
                />
              );
            })}
            {Array.from({ length: 12 }, (_, i) => {
              const x = 60 + i * 50;
              return (
                <line
                  key={`v-${i}`}
                  x1={x}
                  y1={300}
                  x2={x - 80 + i * 4}
                  y2={height - 20}
                />
              );
            })}
          </g>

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
              opacity={selected && selected !== b.id ? 0.45 : 1}
            >
              <IsometricBuilding building={b} highlighted={selected === b.id} />
            </g>
          ))}
        </svg>
      </div>

      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-bone/55">
        {created} repositories created · {activeCount} active · tap a building
      </p>

      {active ? (
        <div className="border border-bone/25 bg-ink/90 px-3 py-2">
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

function IsometricBuilding({
  building: b,
  highlighted,
}: {
  building: Building;
  highlighted: boolean;
}) {
  const { x, y, w, d, h, accent, isNew } = b;
  // Isometric: top parallelogram, left & right faces
  const top = [
    [x, y - h],
    [x + w, y - h - w * 0.35],
    [x + w + d, y - h - w * 0.35 + d * 0.35],
    [x + d, y - h + d * 0.35],
  ];
  const left = [
    [x, y - h],
    [x + d, y - h + d * 0.35],
    [x + d, y + d * 0.35],
    [x, y],
  ];
  const right = [
    [x + d, y - h + d * 0.35],
    [x + w + d, y - h - w * 0.35 + d * 0.35],
    [x + w + d, y - w * 0.35 + d * 0.35],
    [x + d, y + d * 0.35],
  ];

  const poly = (pts: number[][]) => pts.map((p) => p.join(",")).join(" ");

  return (
    <g>
      <polygon points={poly(left)} fill="#1a1a1a" stroke={highlighted ? accent : "#2a2a2a"} strokeWidth={1} />
      <polygon points={poly(right)} fill={accent} opacity={0.85} stroke="#0c0b09" strokeWidth={0.6} />
      <polygon points={poly(top)} fill="#2c2c2c" stroke={accent} strokeWidth={highlighted ? 1.4 : 0.8} />
      {/* Window grid on right face */}
      {Array.from({ length: Math.max(2, Math.floor(h / 18)) }, (_, row) =>
        Array.from({ length: 2 }, (_, col) => {
          const wx = x + d * 0.25 + col * (w * 0.35);
          const wy = y - h + d * 0.4 + row * 14 + 8;
          if (wy > y + d * 0.2) return null;
          return (
            <rect
              key={`${row}-${col}`}
              x={wx}
              y={wy}
              width={w * 0.18}
              height={5}
              fill="#0c0b09"
              opacity={0.35}
            />
          );
        }),
      )}
      {isNew ? (
        <circle cx={x + w * 0.5 + d * 0.5} cy={y - h - 10} r={3.5} fill="#d6ff3f" />
      ) : null}
    </g>
  );
}

function layoutBuildings(
  items: ProjectUniverseItem[],
  width: number,
  height: number,
  seed: string,
): Building[] {
  const rng = mulberry32(hash(seed));
  const maxStars = Math.max(1, ...items.map((i) => i.stars));
  const cols = Math.ceil(Math.sqrt(Math.max(1, items.length)));
  const originX = width * 0.22;
  const originY = height * 0.62;

  return items.map((item, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const activity =
      (item.status === "started" ? 1 : 0.55) +
      (item.status === "maintained" ? 0.7 : 0) +
      (item.status === "revisited" ? 0.65 : 0) +
      item.stars / maxStars;
    const h = 40 + activity * 110 + rng() * 20;
    const w = 22 + (item.stars / maxStars) * 28 + rng() * 8;
    const d = 18 + (item.stars / maxStars) * 16;
    const isoX = originX + col * 48 - row * 36;
    const isoY = originY + col * 18 + row * 28;
    return {
      id: item.fullName,
      name: item.name,
      fullName: item.fullName,
      language: item.language,
      stars: item.stars,
      status: item.status,
      description: item.description,
      x: isoX,
      y: Math.min(height - 40, isoY),
      w,
      d,
      h,
      accent: languageColor(item.language ?? "Other", null),
      isNew: item.status === "started",
    };
  });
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
