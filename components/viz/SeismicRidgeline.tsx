"use client";

import { useMemo } from "react";
import type { ContributionDay } from "@/lib/types";

type RidgeRow = {
  fill: string;
  stroke: string;
  isPeak: boolean;
};

type PeakMarker = { x: number; yTop: number; yBase: number };

/**
 * Joy Division / Unknown Pleasures-style seismic ridgeline.
 * Fill and stroke are separate paths so closed polygons never draw vertical side bars.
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
  const { rows, peakMarker, width, height } = useMemo(
    () => buildRidgelines(days, peakStart, peakEnd, peakCount),
    [days, peakStart, peakEnd, peakCount],
  );

  const caption = formatRange(peakStart, peakEnd);

  return (
    <div className={`flex w-full max-w-full min-h-0 flex-1 flex-col gap-2 ${className}`}>
      <div
        className="relative mx-auto min-h-0 w-full max-w-4xl flex-1 overflow-hidden bg-ink lg:max-w-5xl"
        style={{ minHeight: "50vh" }}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`Contribution ridgeline with peak week totaling ${peakCount}`}
        >
          <defs>
            {/* Inset clip so open-contour endpoints never stack into a vertical side bar */}
            <clipPath id="ridge-stroke-clip">
              <rect x={40} y={0} width={width - 80} height={height} />
            </clipPath>
          </defs>
          <rect width={width} height={height} fill="#0c0b09" />
          <g stroke="#f3eee4" strokeWidth={0.4} opacity={0.12}>
            {[0.28, 0.5, 0.72].map((t) => (
              <line
                key={t}
                x1={40}
                y1={height * t}
                x2={width - 40}
                y2={height * t}
                strokeDasharray="3 6"
              />
            ))}
          </g>

          <g stroke="none" strokeWidth={0}>
            {/* Occluded fills — never stroked (closed path would otherwise draw vertical side bars) */}
            {rows.map((row, index) => (
              <path key={`f-${index}`} d={row.fill} fill="#0c0b09" />
            ))}
          </g>

          <g
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            clipPath="url(#ridge-stroke-clip)"
          >
            {/* Open top-contour strokes only */}
            {rows.map((row, index) => (
              <path
                key={`s-${index}`}
                d={row.stroke}
                stroke={row.isPeak ? "#d6ff3f" : "#ff4a2a"}
                strokeWidth={row.isPeak ? 2.8 : 1.25}
                opacity={row.isPeak ? 1 : 0.78}
              />
            ))}
          </g>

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
      <div className="mx-auto flex w-full max-w-4xl flex-wrap items-end gap-3 shrink-0 lg:max-w-5xl">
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

function buildRidgelines(
  days: ContributionDay[],
  peakStart: string,
  peakEnd: string,
  peakCount: number,
) {
  const width = 960;
  const height = 560;
  const weeks = chunkWeeks(days);
  const rowCount = Math.min(32, Math.max(22, weeks.length));
  const weekRows = weeks.slice(-rowCount);
  const dayMax = Math.max(1, ...weekRows.flatMap((w) => w.map((d) => d.count)));
  const weekTotals = weekRows.map((w) => w.reduce((s, d) => s + d.count, 0));
  const peakWeekTotal = Math.max(peakCount, ...weekTotals.filter((_, i) => {
    const week = weekRows[i]!;
    return week.some((d) => d.date >= peakStart && d.date <= peakEnd);
  }), 1);
  // Normalize against the stronger of peak-week total and max daily peak
  const scaleRef = Math.max(peakWeekTotal, dayMax);

  // ≥18% top headroom so the crest never clips at y=0
  const padTop = Math.ceil(height * 0.18);
  const padBot = 28;
  const padX = 28;
  const usableH = height - padTop - padBot;
  const rowGap = usableH / Math.max(1, rowCount - 1);
  // Max elevation leaves the crest inside the headroom band
  const maxElev = usableH * 0.92;

  let peakBand = { start: rowCount - 1, end: rowCount - 1 };
  let found = false;
  weekRows.forEach((week, i) => {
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

  const markers: PeakMarker[] = [];
  let rawMaxElev = 0;

  // First pass: compute elevations, track absolute max for final clamp
  const computed = weekRows.map((week, i) => {
    const baseline = padTop + i * rowGap;
    const samples = resampleWeek(week, 80);
    const weekTotal = weekTotals[i]!;
    const weekNorm = Math.pow(weekTotal / scaleRef, 0.36);
    const isPeak = i >= peakBand.start && i <= peakBand.end;
    const weekScale = (0.18 + weekNorm * 0.82) * (isPeak ? 1.45 : 0.88);

    const points: { x: number; y: number; elev: number }[] = [];
    samples.forEach((count, s) => {
      const x = padX + (s / (samples.length - 1)) * (width - padX * 2);
      const dayNorm = Math.pow(count / scaleRef, 0.42);
      let elev = (dayNorm * 0.5 + weekNorm * 0.5) * maxElev * weekScale;
      // Force open-contour endpoints onto the baseline so no vertical side walls form
      if (s === 0 || s === samples.length - 1) elev = 0;
      rawMaxElev = Math.max(rawMaxElev, elev);
      points.push({ x, y: baseline - elev, elev });
    });
    return { baseline, points, isPeak };
  });

  // Scale down if any crest would pierce the headroom (y < padTop * 0.15 floor)
  const crestFloor = padTop * 0.35;
  const overshoot = computed.reduce((max, row) => {
    const minY = Math.min(...row.points.map((p) => p.y));
    return Math.min(max, minY);
  }, Infinity);
  const compress =
    overshoot < crestFloor && rawMaxElev > 0
      ? (computed[0]!.baseline - crestFloor) / rawMaxElev
      : 1;
  const scale = Math.min(1, compress * 0.98);

  const rows: RidgeRow[] = computed.map((row) => {
    let maxLocalElev = 0;
    let maxLocalX = padX;
    const scaled = row.points.map((p) => {
      const elev = p.elev * scale;
      const y = row.baseline - elev;
      if (elev > maxLocalElev) {
        maxLocalElev = elev;
        maxLocalX = p.x;
      }
      return { x: p.x, y };
    });

    const stroke =
      scaled.length === 0
        ? ""
        : `M ${scaled[0]!.x.toFixed(1)} ${scaled[0]!.y.toFixed(1)}` +
          scaled
            .slice(1)
            .map((p) => ` L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join("");

    // Fill closes along the baseline only — never stroked, so side edges stay invisible
    const fill =
      scaled.length === 0
        ? ""
        : `M ${scaled[0]!.x.toFixed(1)} ${scaled[0]!.y.toFixed(1)}` +
          scaled
            .slice(1)
            .map((p) => ` L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join("") +
          ` L ${scaled[scaled.length - 1]!.x.toFixed(1)} ${row.baseline.toFixed(1)}` +
          ` L ${scaled[0]!.x.toFixed(1)} ${row.baseline.toFixed(1)} Z`;

    if (row.isPeak && maxLocalElev > 0) {
      markers.push({
        x: maxLocalX,
        yTop: row.baseline - maxLocalElev - 6,
        yBase: row.baseline + 4,
      });
    }

    return { fill, stroke, isPeak: row.isPeak };
  });

  const peakMarker: PeakMarker | null = markers[markers.length - 1] ?? null;
  return { rows, peakMarker, width, height };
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
