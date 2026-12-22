"use client";

import { useMemo } from "react";
import type { ContributionDay } from "@/lib/types";

/**
 * Joy Division / Unknown Pleasures-style seismic ridgeline.
 * Sqrt-boosted amplitude so the peak week rises dramatically above the field.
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
  const { paths, peakBand, peakMarker, width, height } = useMemo(
    () => buildRidgelines(days, peakStart, peakEnd),
    [days, peakStart, peakEnd],
  );

  const caption = formatRange(peakStart, peakEnd);

  return (
    <div className={`flex w-full max-w-full min-h-0 flex-1 flex-col gap-2 ${className}`}>
      <div className="relative min-h-0 w-full flex-1 overflow-hidden bg-ink" style={{ minHeight: "50vh" }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`Contribution ridgeline with peak week totaling ${peakCount}`}
        >
          <rect width={width} height={height} fill="#0c0b09" />
          {/* Subtle elevation ticks */}
          <g stroke="#f3eee4" strokeWidth={0.4} opacity={0.12}>
            {[0.25, 0.5, 0.75].map((t) => (
              <line
                key={t}
                x1={20}
                y1={height * t}
                x2={width - 20}
                y2={height * t}
                strokeDasharray="3 6"
              />
            ))}
          </g>
          {paths.map((row, index) => {
            const isPeak = index >= peakBand.start && index <= peakBand.end;
            return (
              <path
                key={index}
                d={row.d}
                fill="#0c0b09"
                stroke={isPeak ? "#d6ff3f" : "#ff4a2a"}
                strokeWidth={isPeak ? 2.6 : 1.2}
                opacity={isPeak ? 1 : 0.78}
              />
            );
          })}
          {peakMarker ? (
            <g>
              <line
                x1={peakMarker.x}
                y1={peakMarker.yTop}
                x2={peakMarker.x}
                y2={peakMarker.yBase}
                stroke="#d6ff3f"
                strokeWidth={1.2}
                strokeDasharray="4 3"
                opacity={0.85}
              />
              <circle cx={peakMarker.x} cy={peakMarker.yTop} r={4} fill="#d6ff3f" />
            </g>
          ) : null}
        </svg>
      </div>
      <div className="flex flex-wrap items-end gap-3 shrink-0">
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
  const height = 680;
  const weeks = chunkWeeks(days);
  // Prefer denser stacking for drama — show ~32 most recent weeks when available
  const rowCount = Math.min(32, Math.max(22, weeks.length));
  const rows = weeks.slice(-rowCount);
  const dayMax = Math.max(1, ...rows.flatMap((w) => w.map((d) => d.count)));
  const weekTotals = rows.map((w) => w.reduce((s, d) => s + d.count, 0));
  const weekMax = Math.max(1, ...weekTotals);
  const padX = 18;
  const padTop = 80;
  const padBot = 24;
  const usableH = height - padTop - padBot;
  const rowGap = usableH / Math.max(1, rowCount - 1);
  // Max ridge height: dominate the canvas so the peak rises unmistakably
  const maxElev = height * 0.62;

  let peakBand = { start: rowCount - 1, end: rowCount - 1 };
  let found = false;
  rows.forEach((week, i) => {
    const inPeak = week.some((d) => d.date >= peakStart && d.date <= peakEnd);
    if (inPeak) {
      if (!found) {
        peakBand = { start: i, end: i };
        found = true;
      } else {
        peakBand = { start: Math.min(peakBand.start, i), end: Math.max(peakBand.end, i) };
      }
    }
  });

  type PeakMarker = { x: number; yTop: number; yBase: number };
  const markers: PeakMarker[] = [];

  const paths = rows.map((week, i) => {
    const baseline = padTop + i * rowGap;
    const samples = resampleWeek(week, 72);
    const weekNorm = Math.pow(weekTotals[i]! / weekMax, 0.32);
    const isPeak = i >= peakBand.start && i <= peakBand.end;
    // Week-total scales the whole ridge; peak week punches dramatically above the field
    const weekScale = (0.12 + weekNorm * 0.88) * (isPeak ? 1.85 : 0.92);
    let d = `M ${padX} ${baseline}`;
    let maxLocalElev = 0;
    let maxLocalX = padX;
    samples.forEach((count, s) => {
      const x = padX + (s / (samples.length - 1)) * (width - padX * 2);
      const dayNorm = Math.pow(count / dayMax, 0.4);
      // Blend day shape with week envelope so peak week always towers
      const elev = (dayNorm * 0.55 + weekNorm * 0.45) * maxElev * weekScale;
      if (elev > maxLocalElev) {
        maxLocalElev = elev;
        maxLocalX = x;
      }
      d += ` L ${x.toFixed(1)} ${(baseline - elev).toFixed(1)}`;
    });
    d += ` L ${width - padX} ${baseline} Z`;

    if (isPeak && maxLocalElev > 0) {
      markers.push({
        x: maxLocalX,
        yTop: baseline - maxLocalElev - 8,
        yBase: baseline + 4,
      });
    }
    return { d };
  });

  const peakMarker: PeakMarker | null = markers[markers.length - 1] ?? null;

  return { paths, peakBand, peakMarker, width, height };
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
