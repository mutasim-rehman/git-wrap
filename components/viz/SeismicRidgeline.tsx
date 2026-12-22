"use client";

import { useMemo } from "react";
import type { ContributionDay } from "@/lib/types";

/**
 * Joy Division / Unknown Pleasures-style seismic ridgeline from daily contributions.
 * Stacked horizontal elevation lines with hidden-line occlusion (foreground masks back).
 */
export function SeismicRidgeline({
  days,
  peakStart,
  peakEnd,
  peakCount,
  className = "",
}: {
  days: ContributionDay[];
  peakStart: string;
  peakEnd: string;
  peakCount: number;
  className?: string;
}) {
  const { paths, peakBand, width, height } = useMemo(
    () => buildRidgelines(days, peakStart, peakEnd),
    [days, peakStart, peakEnd],
  );

  const caption = formatRange(peakStart, peakEnd);

  return (
    <div className={`flex w-full max-w-full flex-col gap-3 ${className}`}>
      <div className="relative w-full overflow-hidden bg-ink" style={{ aspectRatio: "16 / 11" }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full"
          role="img"
          aria-label={`Contribution ridgeline with peak week totaling ${peakCount}`}
        >
          <rect width={width} height={height} fill="#0c0b09" />
          {paths.map((row, index) => {
            const isPeak = index >= peakBand.start && index <= peakBand.end;
            return (
              <path
                key={index}
                d={row.d}
                fill="#0c0b09"
                stroke={isPeak ? "#ff4a2a" : "#c62828"}
                strokeWidth={isPeak ? 2.2 : 1.15}
                opacity={isPeak ? 1 : 0.72}
              />
            );
          })}
        </svg>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <p className="font-display text-5xl font-extrabold tracking-[-0.05em] text-vermilion sm:text-6xl">
          {peakCount}
        </p>
        <p className="mb-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-bone/70">
          {caption}
        </p>
      </div>
    </div>
  );
}

function buildRidgelines(days: ContributionDay[], peakStart: string, peakEnd: string) {
  const width = 720;
  const height = 480;
  const weeks = chunkWeeks(days);
  const rowCount = Math.min(52, Math.max(24, weeks.length));
  const rows = weeks.slice(-rowCount);
  const max = Math.max(1, ...rows.flatMap((w) => w.map((d) => d.count)));
  const padX = 28;
  const padTop = 36;
  const padBot = 28;
  const usableH = height - padTop - padBot;
  const rowGap = usableH / Math.max(1, rowCount - 1);

  let peakBand = { start: 0, end: 0 };
  rows.forEach((week, i) => {
    const inPeak = week.some((d) => d.date >= peakStart && d.date <= peakEnd);
    if (inPeak) {
      if (peakBand.end === 0 && peakBand.start === 0 && i > 0) peakBand = { start: i, end: i };
      else peakBand = { start: Math.min(peakBand.start, i), end: Math.max(peakBand.end, i) };
    }
  });

  // Draw back-to-front so later paths occlude earlier ones via fill
  const paths = rows.map((week, i) => {
    const baseline = padTop + i * rowGap;
    const samples = resampleWeek(week, 64);
    let d = `M ${padX} ${baseline}`;
    samples.forEach((count, s) => {
      const x = padX + (s / (samples.length - 1)) * (width - padX * 2);
      // Exaggerate elevation so peak weeks read as monumental ridges.
      const elev = (count / max) * Math.min(rowGap * 3.2, height * 0.22);
      d += ` L ${x.toFixed(1)} ${(baseline - elev).toFixed(1)}`;
    });
    d += ` L ${width - padX} ${baseline} Z`;
    return { d };
  });

  return { paths, peakBand, width, height };
}

function chunkWeeks(days: ContributionDay[]): ContributionDay[][] {
  if (!days.length) return [];
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const weeks: ContributionDay[][] = [];
  let current: ContributionDay[] = [];
  let weekKey = "";
  for (const day of sorted) {
    const d = new Date(`${day.date}T12:00:00Z`);
    const monday = new Date(d);
    monday.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const key = monday.toISOString().slice(0, 10);
    if (key !== weekKey) {
      if (current.length) weeks.push(current);
      current = [];
      weekKey = key;
    }
    current.push(day);
  }
  if (current.length) weeks.push(current);
  return weeks;
}

function resampleWeek(week: ContributionDay[], n: number): number[] {
  if (!week.length) return Array.from({ length: n }, () => 0);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const idx = t * (week.length - 1);
    const lo = Math.floor(idx);
    const hi = Math.min(week.length - 1, lo + 1);
    const f = idx - lo;
    out.push(week[lo]!.count * (1 - f) + week[hi]!.count * f);
  }
  return out;
}

function formatRange(start: string, end: string): string {
  const a = new Date(`${start}T12:00:00Z`);
  const b = new Date(`${end}T12:00:00Z`);
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return `${fmt(a)} – ${fmt(b)}`;
}
