"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { ContributionDay } from "@/lib/types";
import { HandArrow, HandCircle } from "./HandInk";

type DayCell = ContributionDay & { inPeak: boolean };

/**
 * Dense Feltron-style seismic daily burst / stacked-bubble terrain.
 * Peak-week days erupt visually; hand-ink callouts mark driving repos.
 */
export function SeismicBurst({
  days,
  peakStart,
  peakEnd,
  peakCount,
  drivingRepos,
  className = "",
}: {
  days: ContributionDay[];
  peakStart: string;
  peakEnd: string;
  peakCount: number;
  drivingRepos: { name: string; reason: string }[];
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const [focus, setFocus] = useState(0);
  const cells = useMemo(() => {
    const peakIdx = days.findIndex((day) => day.date >= peakStart);
    const start = Math.max(0, peakIdx - 21);
    const end = Math.min(days.length, peakIdx + 35);
    return days.slice(start, end).map(
      (day): DayCell => ({
        ...day,
        inPeak: day.date >= peakStart && day.date <= peakEnd,
      }),
    );
  }, [days, peakStart, peakEnd]);

  const max = Math.max(1, ...cells.map((day) => day.count));
  const cols = 14;
  const rows = Math.ceil(cells.length / cols);
  const viewH = 36 + rows * 28;

  return (
    <div className={`relative w-full max-w-full pb-2 ${className}`}>
      <svg
        viewBox={`0 0 ${cols * 26} ${viewH}`}
        className="h-auto w-full max-w-3xl overflow-visible"
        role="img"
        aria-label={`Contribution terrain with peak week totaling ${peakCount}`}
      >
        {cells.map((day, index) => {
          const col = index % cols;
          const row = Math.floor(index / cols);
          const x = col * 26 + 13;
          const baseY = 18 + row * 28;
          const intensity = day.count / max;
          const r = day.count === 0 ? 2.2 : 3.5 + intensity * 11;
          const lift = day.inPeak ? intensity * 10 : intensity * 3;
          const y = baseY - lift;
          const erupted = day.inPeak && day.count > 0;
          return (
            <g key={day.date}>
              {erupted ? (
                <>
                  <motion.circle
                    cx={x}
                    cy={y}
                    r={r * 2.1}
                    fill="rgba(12,11,9,0.12)"
                    initial={reduceMotion ? false : { scale: 0.3, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.012 * index, duration: 0.4 }}
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={r * 1.35}
                    fill="rgba(12,11,9,0.22)"
                  />
                </>
              ) : null}
              <motion.circle
                cx={x}
                cy={y}
                r={r}
                fill={
                  erupted
                    ? "#0c0b09"
                    : day.count === 0
                      ? "rgba(12,11,9,0.14)"
                      : `rgba(12,11,9,${0.28 + intensity * 0.45})`
                }
                initial={reduceMotion ? false : { cy: baseY + 12, opacity: 0 }}
                animate={{ cy: y, opacity: 1 }}
                transition={{ delay: 0.01 * index, duration: 0.45 }}
              />
              {erupted && day.count === max ? (
                <circle
                  cx={x}
                  cy={y}
                  r={r + 5}
                  fill="none"
                  stroke="#0c0b09"
                  strokeWidth="1.6"
                  strokeDasharray="3 3"
                />
              ) : null}
            </g>
          );
        })}
      </svg>

      <div className="mt-4 flex flex-wrap items-center gap-3 sm:gap-5">
        <HandCircle stroke="#0c0b09" className="shrink-0">
          <span className="px-3 py-1 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            {peakCount}
          </span>
        </HandCircle>
        <div className="min-w-0">
          <HandArrow
            label={
              drivingRepos[focus]?.name
                ? `driving · ${drivingRepos[focus]!.name}`
                : "peak week burst"
            }
            stroke="#0c0b09"
            direction="right"
          />
        </div>
      </div>

      {drivingRepos.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {drivingRepos.map((repo, index) => (
            <button
              key={`${repo.name}-${repo.reason}`}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setFocus(index);
              }}
              className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] ${
                focus === index ? "border-ink bg-ink text-bone" : "border-ink/30 text-ink"
              }`}
            >
              {repo.name} · {repo.reason}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
