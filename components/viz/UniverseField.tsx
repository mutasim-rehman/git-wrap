"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { ProjectUniverseItem } from "@/lib/narrative/types";
import {
  packCircles,
  universeStatusColor,
  universeStatusLabel,
} from "@/lib/visual/circlePack";

/**
 * Feltron-style deterministic packed-circle / organic bubble-field.
 * Tap any bubble for a spotlight drawer — no rectangular repo grid.
 */
export function UniverseField({
  items,
  seed,
  className = "",
}: {
  items: ProjectUniverseItem[];
  seed: string;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const [selected, setSelected] = useState<string | null>(null);
  const width = 640;
  const height = 420;

  const packed = useMemo(() => {
    // Anchor age against a fixed epoch so packing stays deterministic across renders.
    const anchor = Date.parse("2026-12-22T00:00:00Z");
    return packCircles({
      items: items.slice(0, 22).map((item) => {
        const ageDays = Math.max(
          1,
          (anchor - Date.parse(item.createdAt)) / 86_400_000,
        );
        const activity =
          item.stars * 3 +
          (item.status === "started" ? 55 : 0) +
          (item.status === "maintained" ? 40 : 0) +
          (item.status === "revisited" ? 48 : 0) +
          (item.status === "explored" ? 12 : 0) +
          Math.max(0, 90 - ageDays / 8);
        return {
          id: item.fullName,
          weight: Math.max(8, activity),
          meta: {
            name: item.name,
            status: item.status,
            language: item.language,
            stars: item.stars,
            description: item.description,
          },
        };
      }),
      width,
      height,
      seed,
      minR: 16,
      maxR: 86,
      padding: 8,
    });
  }, [items, seed]);

  const active = items.find((item) => item.fullName === selected) ?? null;
  const labeled = new Set(
    packed
      .slice()
      .sort((a, b) => b.r - a.r)
      .slice(0, 5)
      .map((c) => c.id),
  );

  return (
    <div className={`relative w-full max-w-full ${className}`}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full max-w-4xl overflow-visible"
        role="img"
        aria-label="Project universe bubble field"
      >
        <rect width={width} height={height} fill="#f3eee4" rx="0" />
        {/* Paper tooth */}
        {Array.from({ length: 40 }).map((_, i) => (
          <circle
            key={i}
            cx={(i * 97) % width}
            cy={(i * 53) % height}
            r={1.2}
            fill="rgba(12,11,9,0.06)"
          />
        ))}
        {packed.map((circle, index) => {
          const status = String(circle.meta?.status ?? "explored") as ProjectUniverseItem["status"];
          const color = universeStatusColor(status);
          const lit = selected === circle.id;
          const name = String(circle.meta?.name ?? "");
          return (
            <g key={circle.id}>
              <motion.circle
                cx={circle.x}
                cy={circle.y}
                r={circle.r}
                fill={lit ? "#0c0b09" : color}
                fillOpacity={lit ? 1 : status === "explored" ? 0.35 : 0.82}
                stroke="#0c0b09"
                strokeWidth={lit ? 2.5 : 1}
                style={{ cursor: "pointer" }}
                initial={reduceMotion ? false : { scale: 0.2, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: index * 0.03, duration: 0.45 }}
                onClick={(event) => {
                  event.stopPropagation();
                  setSelected(lit ? null : circle.id);
                }}
              />
              {labeled.has(circle.id) || lit ? (
                <text
                  x={circle.x}
                  y={circle.y + 4}
                  textAnchor="middle"
                  fill={lit ? "#f3eee4" : "#0c0b09"}
                  fontSize={Math.min(13, Math.max(8, circle.r * 0.26))}
                  fontFamily="var(--font-syne), sans-serif"
                  fontWeight={700}
                  className="pointer-events-none"
                >
                  {truncateLabel(name, circle.r)}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>

      <div className="mt-3 flex flex-wrap gap-3 font-mono text-[10px] uppercase tracking-[0.14em] text-ink/70">
        {(["started", "maintained", "revisited", "explored"] as const).map((status) => (
          <span key={status} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ background: universeStatusColor(status) }}
            />
            {universeStatusLabel(status)}
          </span>
        ))}
      </div>

      {active ? (
        <motion.div
          className="mt-4 max-w-2xl border border-ink/20 bg-ink p-4 text-bone"
          initial={reduceMotion ? false : { y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          <p className="font-display text-xl font-bold">{active.fullName}</p>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-bone/60">
            {universeStatusLabel(active.status)}
            {active.language ? ` · ${active.language}` : ""}
            {active.stars ? ` · ★ ${active.stars}` : ""}
          </p>
          <p className="mt-3 text-sm leading-6 text-bone/85">
            {active.description ?? "No description on this repository."}
          </p>
        </motion.div>
      ) : (
        <p className="mt-3 font-mono text-xs uppercase tracking-[0.14em] text-ink/55">
          Tap a bubble to inspect
        </p>
      )}
    </div>
  );
}

function truncateLabel(name: string, radius: number): string {
  const maxChars = Math.max(4, Math.floor(radius / 4.2));
  if (name.length <= maxChars) return name;
  return `${name.slice(0, Math.max(3, maxChars - 1))}…`;
}
