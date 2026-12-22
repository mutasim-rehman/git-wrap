"use client";

import { useMemo, useState } from "react";
import type { WrapData } from "@/lib/types";
import type { GalaxyRepo } from "@/lib/intelligence/types";
import { ACID, BONE, COBALT, VERMILION } from "@/lib/visual/archetypeTheme";

const WIDTH = 1120;
const HEIGHT = 540;
const LEFT = 228;
const RIGHT = 128;
const TOP = 40;
const BOTTOM = 48;
const DAY_MS = 86_400_000;
const MONTH_MS = 30.437 * DAY_MS;

function statusColor(repo: GalaxyRepo): string {
  if (repo.revived) return VERMILION;
  if (repo.launchedThisYear) return ACID;
  if (repo.status === "abandoned" || repo.status === "short-lived") return "#9a9286";
  return COBALT;
}

function statusLabel(repo: GalaxyRepo): string {
  if (repo.revived) return "revived";
  if (repo.launchedThisYear) return `launched ${repo.createdAt.slice(0, 4)}`;
  if (repo.status === "short-lived") return "short-lived";
  if (repo.status === "nascent") return "nascent";
  if (repo.status === "abandoned") return "quiet";
  if (repo.status === "committed") return "committed";
  if (repo.status === "maintained") return "maintained";
  return repo.status;
}

function fitName(name: string, max = 24): string {
  if (name.length <= max) return name;
  const slice = name.slice(0, max - 1);
  const dash = slice.lastIndexOf("-");
  const under = slice.lastIndexOf("_");
  const breakAt = Math.max(dash, under);
  if (breakAt >= Math.floor(max * 0.4)) return `${name.slice(0, breakAt)}…`;
  return `${slice}…`;
}

export function ProjectTimeline({ data }: { data: WrapData }) {
  const year = data.year;
  const repos = useMemo(() => {
    const list = [...data.intelligence.projects.galaxy];
    list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return list.slice(0, 12);
  }, [data.intelligence.projects.galaxy]);

  const [active, setActive] = useState(repos[0]?.fullName ?? null);
  const selected = repos.find((repo) => repo.fullName === active) ?? repos[0];

  const yearEnd = Date.parse(
    `${Math.min(year, new Date().getUTCFullYear())}-12-21T00:00:00Z`,
  );
  const yearStart = Date.parse(`${year}-01-01T00:00:00Z`);

  // Active 18–24 month window so bars consume most of the chart width.
  const windowStart = useMemo(() => {
    if (!repos.length) return yearEnd - 20 * MONTH_MS;
    const earliest = Math.min(...repos.map((repo) => Date.parse(repo.createdAt)));
    const eighteen = yearEnd - 18 * MONTH_MS;
    const twentyFour = yearEnd - 24 * MONTH_MS;
    // Prefer earliest repo creation, clamped into an 18–24 month lookback.
    return Math.min(Math.max(earliest, twentyFour), eighteen);
  }, [repos, yearEnd]);

  const rows = useMemo(() => {
    const n = Math.max(repos.length, 1);
    const rowH = (HEIGHT - TOP - BOTTOM) / n;
    const barH = Math.min(20, Math.max(16, rowH * 0.52));
    const span = Math.max(yearEnd - windowStart, DAY_MS);
    const chartW = WIDTH - LEFT - RIGHT;
    return repos.map((repo, index) => {
      const created = Date.parse(repo.createdAt);
      const pushed = repo.pushedAt ? Date.parse(repo.pushedAt) : created;
      const olderThanWindow = created < windowStart - DAY_MS;
      const start = Math.max(created, windowStart);
      const end = Math.min(Math.max(pushed, created + DAY_MS * 14), yearEnd);
      const x1 = LEFT + ((start - windowStart) / span) * chartW;
      const x2 = LEFT + ((end - windowStart) / span) * chartW;
      const y = TOP + index * rowH + (rowH - barH) / 2;
      return {
        repo,
        x1,
        x2: Math.max(x2, x1 + 18),
        y,
        h: barH,
        olderThanWindow,
      };
    });
  }, [repos, yearEnd, windowStart]);

  const span = Math.max(yearEnd - windowStart, DAY_MS);
  const chartW = WIDTH - LEFT - RIGHT;
  const yearX = LEFT + ((yearStart - windowStart) / span) * chartW;
  const windowStartYear = new Date(windowStart).getUTCFullYear();
  const priorLabelYear = windowStartYear - 1;

  return (
    <div className="relative z-20 flex h-full min-h-0 flex-col">
      <div className="mb-2 flex flex-wrap gap-3 font-mono text-[10px] uppercase tracking-[0.14em] opacity-75 sm:text-[11px]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5" style={{ background: ACID }} /> Launched {year}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5" style={{ background: COBALT }} /> Maintained
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5" style={{ background: VERMILION }} /> Revived
        </span>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-full min-h-[320px] w-full flex-1 lg:min-h-[460px]"
        role="img"
        aria-label="Project DNA lifecycle timeline"
      >
        <line
          x1={LEFT}
          y1={HEIGHT - BOTTOM + 12}
          x2={WIDTH - RIGHT}
          y2={HEIGHT - BOTTOM + 12}
          stroke={BONE}
          strokeOpacity={0.28}
        />
        <text
          x={LEFT}
          y={HEIGHT - 14}
          fill={BONE}
          opacity={0.7}
          fontSize={13}
          fontFamily="var(--font-plex), monospace"
        >
          ← {priorLabelYear}
        </text>
        <text
          x={LEFT + 8}
          y={TOP - 14}
          fill={BONE}
          opacity={0.55}
          fontSize={12}
          fontFamily="var(--font-plex), monospace"
        >
          {windowStartYear}
        </text>
        {yearX > LEFT + 40 && yearX < WIDTH - RIGHT - 40 ? (
          <>
            <line
              x1={yearX}
              y1={TOP - 8}
              x2={yearX}
              y2={HEIGHT - BOTTOM + 12}
              stroke={ACID}
              strokeWidth={1.5}
              strokeDasharray="3 5"
              opacity={0.85}
            />
            <text
              x={yearX + 6}
              y={TOP - 14}
              fill={ACID}
              fontSize={13}
              fontFamily="var(--font-plex), monospace"
            >
              {year}
            </text>
          </>
        ) : null}
        <text
          x={WIDTH - RIGHT}
          y={HEIGHT - 14}
          textAnchor="end"
          fill={BONE}
          opacity={0.7}
          fontSize={13}
          fontFamily="var(--font-plex), monospace"
        >
          Dec {year}
        </text>

        {rows.map(({ repo, x1, x2, y, h, olderThanWindow }) => {
          const lit = active === repo.fullName;
          const color = statusColor(repo);
          const label = fitName(repo.name, 28);
          const lang = repo.language ?? "";
          const langRoom = WIDTH - RIGHT - (x2 + 8);
          const langText =
            lang && langRoom < lang.length * 7.2
              ? lang.length > 10
                ? `${lang.slice(0, 9)}…`
                : lang
              : lang;
          return (
            <g
              key={repo.fullName}
              role="button"
              tabIndex={0}
              aria-label={`${repo.fullName}, ${statusLabel(repo)}${repo.language ? `, ${repo.language}` : ""}`}
              className="cursor-pointer"
              onClick={(event) => {
                event.stopPropagation();
                setActive(repo.fullName);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  event.stopPropagation();
                  setActive(repo.fullName);
                }
              }}
              onPointerEnter={() => setActive(repo.fullName)}
            >
              <text
                x={LEFT - 16}
                y={y + h * 0.72}
                textAnchor="end"
                fill={lit ? BONE : "rgba(243,238,228,0.82)"}
                fontSize={14}
                fontFamily="var(--font-syne), sans-serif"
                fontWeight={lit ? 700 : 600}
              >
                {label}
              </text>
              {olderThanWindow ? (
                <polygon
                  points={`${x1 - 9},${y + h / 2} ${x1},${y} ${x1},${y + h}`}
                  fill={color}
                  opacity={lit ? 0.95 : 0.6}
                />
              ) : null}
              <rect
                x={x1}
                y={y}
                width={Math.max(18, x2 - x1)}
                height={h}
                fill={color}
                opacity={lit ? 0.95 : 0.62}
                rx={2}
              />
              {langText ? (
                <text
                  x={Math.min(x2 + 10, WIDTH - RIGHT + 8)}
                  y={y + h * 0.72}
                  fill={BONE}
                  opacity={0.72}
                  fontSize={12}
                  fontFamily="var(--font-plex), monospace"
                >
                  {langText}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>

      {selected ? (
        <div className="mt-2 shrink-0 border-t border-current/20 pt-2">
          <p className="font-display text-lg font-bold sm:text-xl">
            {selected.name}
            <span className="ml-2 font-mono text-xs font-normal uppercase tracking-[0.14em] opacity-70">
              {statusLabel(selected)}
            </span>
          </p>
          <p className="mt-1 font-mono text-xs leading-5 opacity-80 sm:text-sm">
            {selected.ageYears}y old
            {selected.language ? ` · ${selected.language}` : ""}
            {` · ${selected.stars} stars now`}
            {selected.dormantDays != null ? ` · ${selected.dormantDays}d dormancy before revival` : ""}
            {selected.launchedThisYear && selected.status === "nascent"
              ? " · right-censored (too new to call short-lived)"
              : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}
