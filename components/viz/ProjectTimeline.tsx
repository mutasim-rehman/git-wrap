"use client";

import { useMemo, useState } from "react";
import type { WrapData } from "@/lib/types";
import type { GalaxyRepo } from "@/lib/intelligence/types";
import { ACID, BONE, COBALT, VERMILION } from "@/lib/visual/archetypeTheme";

const WIDTH = 960;
const HEIGHT = 340;
const LEFT = 140;
const RIGHT = 24;
const TOP = 28;
const BOTTOM = 36;

function statusColor(repo: GalaxyRepo): string {
  if (repo.revived) return VERMILION;
  if (repo.launchedThisYear) return ACID;
  if (repo.status === "abandoned" || repo.status === "short-lived") return "#9a9286";
  return COBALT;
}

function statusLabel(repo: GalaxyRepo): string {
  if (repo.revived) return "revived";
  if (repo.launchedThisYear) return "launched 2026";
  if (repo.status === "short-lived") return "short-lived";
  if (repo.status === "nascent") return "nascent";
  if (repo.status === "abandoned") return "quiet";
  if (repo.status === "committed") return "committed";
  if (repo.status === "maintained") return "maintained";
  return repo.status;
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

  const yearStart = Date.parse(`${year}-01-01T00:00:00Z`);
  const yearEnd = Date.parse(`${Math.min(year, new Date().getUTCFullYear())}-12-21T00:00:00Z`);
  const windowStart = yearStart - 365.25 * 24 * 3600 * 1000 * 3;

  const rows = useMemo(() => {
    const rowH = repos.length ? (HEIGHT - TOP - BOTTOM) / repos.length : 24;
    const windowSpan = yearEnd - windowStart;
    return repos.map((repo, index) => {
      const created = Date.parse(repo.createdAt);
      const pushed = repo.pushedAt ? Date.parse(repo.pushedAt) : created;
      const start = Math.max(created, windowStart);
      const x1 = LEFT + ((start - windowStart) / windowSpan) * (WIDTH - LEFT - RIGHT);
      const x2 =
        LEFT +
        ((Math.min(Math.max(pushed, created), yearEnd) - windowStart) / windowSpan) *
          (WIDTH - LEFT - RIGHT);
      const y = TOP + index * rowH + rowH * 0.2;
      const h = rowH * 0.55;
      return { repo, x1, x2: Math.max(x2, x1 + 8), y, h, rowH };
    });
  }, [repos, yearEnd, windowStart]);

  const yearX =
    LEFT + ((yearStart - windowStart) / (yearEnd - windowStart)) * (WIDTH - LEFT - RIGHT);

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
        className="h-full min-h-[200px] w-full flex-1"
        role="img"
        aria-label="Project DNA lifecycle timeline"
      >
        <line
          x1={yearX}
          y1={TOP - 8}
          x2={yearX}
          y2={HEIGHT - BOTTOM + 8}
          stroke={ACID}
          strokeWidth={1.5}
          strokeDasharray="3 5"
          opacity={0.7}
        />
        <text
          x={yearX + 6}
          y={TOP - 10}
          fill={ACID}
          fontSize={11}
          fontFamily="var(--font-plex), monospace"
        >
          {year}
        </text>

        {rows.map(({ repo, x1, x2, y, h }) => {
          const lit = active === repo.fullName;
          const color = statusColor(repo);
          const label = repo.name.length > 16 ? `${repo.name.slice(0, 14)}…` : repo.name;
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
                x={LEFT - 10}
                y={y + h * 0.75}
                textAnchor="end"
                fill={lit ? BONE : "rgba(243,238,228,0.65)"}
                fontSize={12}
                fontFamily="var(--font-syne), sans-serif"
                fontWeight={lit ? 700 : 500}
              >
                {label}
              </text>
              <rect
                x={x1}
                y={y}
                width={Math.max(8, x2 - x1)}
                height={h}
                fill={color}
                opacity={lit ? 0.95 : 0.55}
                rx={1}
              />
              {repo.language ? (
                <text
                  x={x2 + 6}
                  y={y + h * 0.75}
                  fill={BONE}
                  opacity={0.55}
                  fontSize={10}
                  fontFamily="var(--font-plex), monospace"
                >
                  {repo.language}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>

      {selected ? (
        <div className="mt-2 border-t border-current/20 pt-2">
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
