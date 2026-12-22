"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { ProjectUniverseItem } from "@/lib/narrative/types";
import {
  circlesOverlap,
  packCircles,
  universeLabelFill,
  universeStatusColor,
  universeStatusLabel,
} from "@/lib/visual/circlePack";

/**
 * Feltron-style collision-free packed-circle field on Warm Bone paper.
 * Lifecycle colors: Launched vermilion, Maintained cobalt, Revived acid, Quiet ink.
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
  const height = 520;

  const packed = useMemo(() => {
    const anchor = Date.parse("2026-12-22T00:00:00Z");
    const circles = packCircles({
      items: items.slice(0, 20).map((item) => {
        const ageDays = Math.max(1, (anchor - Date.parse(item.createdAt)) / 86_400_000);
        const activity =
          item.stars * 3 +
          (item.status === "started" ? 55 : 0) +
          (item.status === "maintained" ? 40 : 0) +
          (item.status === "revisited" ? 48 : 0) +
          (item.status === "explored" ? 14 : 0) +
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
      maxR: 58,
      padding: 14,
      gap: 6,
    });
    if (circlesOverlap(circles, 6)) {
      return packCircles({
        items: items.slice(0, 14).map((item) => ({
          id: item.fullName,
          weight: 16 + item.stars,
          meta: {
            name: item.name,
            status: item.status,
            language: item.language,
            stars: item.stars,
            description: item.description,
          },
        })),
        width,
        height,
        seed: `${seed}|retry`,
        minR: 14,
        maxR: 48,
        padding: 16,
        gap: 7,
      });
    }
    return circles;
  }, [items, seed]);

  const active = items.find((item) => item.fullName === selected) ?? null;

  const frame = useMemo(() => {
    if (!packed.length) return { x: 0, y: 0, w: width, h: height };
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const circle of packed) {
      minX = Math.min(minX, circle.x - circle.r);
      minY = Math.min(minY, circle.y - circle.r);
      maxX = Math.max(maxX, circle.x + circle.r);
      maxY = Math.max(maxY, circle.y + circle.r);
    }
    const pad = 28;
    const x = Math.max(0, minX - pad);
    const y = Math.max(0, minY - pad);
    const w = Math.min(width, maxX + pad) - x;
    const h = Math.min(height, maxY + pad) - y;
    return { x, y, w: Math.max(w, 120), h: Math.max(h, 120) };
  }, [packed, width, height]);

  return (
    <div className={`relative flex w-full max-w-full flex-col ${className}`}>
      <svg
        viewBox={`${frame.x} ${frame.y} ${frame.w} ${frame.h}`}
        className="mx-auto h-auto w-full max-w-4xl flex-1 overflow-visible"
        role="img"
        aria-label="Project universe bubble field"
      >
        <rect x={frame.x} y={frame.y} width={frame.w} height={frame.h} fill="#f3eee4" />
        {Array.from({ length: 36 }).map((_, i) => (
          <circle
            key={i}
            cx={frame.x + ((i * 97) % frame.w)}
            cy={frame.y + ((i * 53) % frame.h)}
            r={1.1}
            fill="rgba(12,11,9,0.05)"
          />
        ))}
        {packed.map((circle, index) => {
          const status = String(
            circle.meta?.status ?? "explored",
          ) as ProjectUniverseItem["status"];
          const color = universeStatusColor(status);
          const lit = selected === circle.id;
          const name = String(circle.meta?.name ?? "");
          // Tiny Feltron dots (r < 34) stay unlabeled — full name via tap-to-inspect.
          const canLabel = circle.r >= 34;
          const fontSize = canLabel
            ? Math.min(11, Math.max(8, circle.r * 0.2))
            : 0;
          const label = canLabel ? fitBubbleLabel(name, circle.r, fontSize) : "";
          return (
            <g key={circle.id}>
              <motion.circle
                cx={circle.x}
                cy={circle.y}
                r={circle.r}
                fill={lit ? "#0c0b09" : color}
                stroke={lit ? "#C8F500" : "rgba(12,11,9,0.35)"}
                strokeWidth={lit ? 2.5 : 1}
                style={{ cursor: "pointer" }}
                initial={reduceMotion ? false : { scale: 0.2, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: index * 0.025, duration: 0.4 }}
                onClick={(event) => {
                  event.stopPropagation();
                  setSelected(lit ? null : circle.id);
                }}
              />
              {label ? (
                <text
                  x={circle.x}
                  y={circle.y + fontSize * 0.35}
                  textAnchor="middle"
                  fill={lit ? "#f3eee4" : universeLabelFill(status)}
                  fontSize={fontSize}
                  fontFamily="var(--font-syne), sans-serif"
                  fontWeight={700}
                  className="pointer-events-none"
                >
                  {label}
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

/** Fit label inside the circle with ≥8px horizontal padding on each side. */
function fitBubbleLabel(name: string, radius: number, fontSize: number): string {
  const innerWidth = Math.max(0, radius * 2 - 16);
  // Syne Bold runs wide — overestimate glyph advance so labels never kiss the rim.
  const glyph = fontSize * 0.78;
  const maxChars = Math.max(3, Math.floor(innerWidth / glyph));
  if (maxChars < 3) return "";
  if (name.length <= maxChars) return name;
  return `${name.slice(0, Math.max(2, maxChars - 1))}…`;
}
