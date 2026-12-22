"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { WrapData } from "@/lib/types";
import { ACID, BONE, VERMILION } from "@/lib/visual/archetypeTheme";

const WIDTH = 960;
const HEIGHT = 320;
const PAD_X = 16;
const PAD_Y = 28;

export function ContributionLandscape({
  data,
  accent = ACID,
}: {
  data: WrapData;
  accent?: string;
}) {
  const reduceMotion = useReducedMotion();
  const weeks = data.intelligence.rhythm.weeks;
  const anomalies = useMemo(
    () =>
      new Set(
        data.intelligence.rhythm.anomalies
          .filter((item) => item.kind === "week")
          .map((item) => item.date),
      ),
    [data.intelligence.rhythm.anomalies],
  );
  const change = data.intelligence.evolution.changePoint;
  const [active, setActive] = useState<number | null>(null);
  const peak = Math.max(...weeks.map((week) => week.count), 1);

  const points = useMemo(() => {
    return weeks.map((week, index) => {
      const x =
        weeks.length <= 1
          ? WIDTH / 2
          : PAD_X + (index / (weeks.length - 1)) * (WIDTH - PAD_X * 2);
      const y = HEIGHT - PAD_Y - (week.count / peak) * (HEIGHT - PAD_Y * 2);
      return { ...week, x, y, index };
    });
  }, [weeks, peak]);

  const ribbon = useMemo(() => {
    if (!points.length) return { line: "", area: "" };
    const line = points
      .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`)
      .join(" ");
    const area = `${line} L${points[points.length - 1].x.toFixed(1)},${HEIGHT - 8} L${points[0].x.toFixed(1)},${HEIGHT - 8} Z`;
    return { line, area };
  }, [points]);

  const splitX =
    change && points[change.weekIndex]
      ? points[change.weekIndex].x
      : null;

  const scrub = active != null ? points[active] : null;

  return (
    <div className="relative z-20 flex h-full min-h-0 flex-col">
      {change ? (
        <div className="mb-3 flex flex-wrap items-end gap-4 sm:gap-8">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] opacity-70">Before</p>
            <p className="font-display text-2xl font-bold sm:text-3xl">
              {change.beforeMean}
              <span className="ml-1 font-mono text-sm font-normal opacity-70">/wk</span>
            </p>
          </div>
          <div className="font-display text-2xl opacity-40">→</div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] opacity-70">After</p>
            <p className="font-display text-2xl font-bold sm:text-3xl" style={{ color: accent }}>
              {change.afterMean}
              <span className="ml-1 font-mono text-sm font-normal opacity-70">/wk</span>
            </p>
          </div>
          {change.percentLift != null ? (
            <div className="ml-auto border-l border-current/20 pl-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] opacity-70">Shift</p>
              <p className="font-display text-2xl font-extrabold sm:text-3xl" style={{ color: accent }}>
                {change.percentLift > 0 ? "+" : ""}
                {Math.round(change.percentLift)}%
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-full min-h-[180px] w-full flex-1"
        role="img"
        aria-label="Contribution landscape with weekly rhythm and pace-shift bands"
        onPointerLeave={() => setActive(null)}
      >
        {splitX != null ? (
          <>
            <rect
              x={PAD_X}
              y={8}
              width={Math.max(0, splitX - PAD_X)}
              height={HEIGHT - 16}
              fill={BONE}
              opacity={0.06}
            />
            <rect
              x={splitX}
              y={8}
              width={Math.max(0, WIDTH - PAD_X - splitX)}
              height={HEIGHT - 16}
              fill={accent}
              opacity={0.1}
            />
            <line
              x1={splitX}
              y1={8}
              x2={splitX}
              y2={HEIGHT - 8}
              stroke={accent}
              strokeWidth={2}
              strokeDasharray="4 6"
            />
            <text
              x={splitX + 8}
              y={24}
              fill={accent}
              fontSize={12}
              fontFamily="var(--font-plex), monospace"
            >
              inflection
            </text>
          </>
        ) : null}

        <motion.path
          d={ribbon.area}
          fill={accent}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 0.18 }}
          transition={{ duration: 0.8 }}
        />
        <motion.path
          d={ribbon.line}
          fill="none"
          stroke={BONE}
          strokeWidth={2.8}
          strokeLinejoin="round"
          strokeLinecap="round"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: reduceMotion ? 0 : 1.2, ease: "easeInOut" }}
        />

        {points.map((point) => {
          const flagged = anomalies.has(point.start);
          const turning = change?.weekIndex === point.index;
          const lit = active === point.index || flagged || turning;
          return (
            <g key={point.start}>
              <circle
                cx={point.x}
                cy={point.y}
                r={lit ? 7 : 3.5}
                fill={turning ? accent : flagged ? VERMILION : BONE}
                opacity={lit ? 1 : 0.55}
                onPointerEnter={() => setActive(point.index)}
                onClick={(event) => {
                  event.stopPropagation();
                  setActive(point.index);
                }}
                className="cursor-pointer"
              />
            </g>
          );
        })}

        {/* Invisible hit strip for scrubbing */}
        {points.map((point) => (
          <rect
            key={`hit-${point.start}`}
            x={point.x - 8}
            y={0}
            width={16}
            height={HEIGHT}
            fill="transparent"
            onPointerEnter={() => setActive(point.index)}
          />
        ))}
      </svg>

      <p className="mt-2 font-mono text-xs uppercase tracking-[0.14em] opacity-80 sm:text-sm">
        {scrub
          ? `Week of ${scrub.start} · ${scrub.count} contributions`
          : change
            ? "Tap a week to inspect. Shaded bands mark before / after."
            : "Tap a week to inspect. Vermilion marks outlier peaks."}
      </p>
    </div>
  );
}
