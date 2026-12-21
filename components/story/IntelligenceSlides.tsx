"use client";

import { useMemo, useState } from "react";
import type { SlideId, WrapData } from "@/lib/types";
import type { FingerprintAxis } from "@/lib/intelligence/types";
import { FINGERPRINT_AXES, FINGERPRINT_GUIDE } from "@/lib/intelligence/fingerprint";
import { Evidence } from "./Evidence";

const AXES: FingerprintAxis[] = FINGERPRINT_AXES;

function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-mono text-[11px] uppercase tracking-[0.28em] opacity-70">{children}</p>
  );
}

export function FingerprintGlyph({
  axes,
  size = 280,
  stroke = "currentColor",
  fill = "rgba(214,255,63,0.35)",
}: {
  axes: Record<FingerprintAxis, number>;
  size?: number;
  stroke?: string;
  fill?: string;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.3;
  const points = AXES.map((axis, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / AXES.length;
    const r = radius * (axes[axis] / 100);
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r] as const;
  });
  const rings = [0.33, 0.66, 1];
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="h-full w-full"
      role="img"
      aria-label={`Developer fingerprint: ${AXES.map((axis) => `${FINGERPRINT_GUIDE[axis].label} ${axes[axis]}`).join(", ")}`}
    >
      {rings.map((ring) => (
        <polygon
          key={ring}
          fill="none"
          stroke={stroke}
          strokeOpacity={0.25}
          points={AXES.map((_, index) => {
            const angle = -Math.PI / 2 + (index * 2 * Math.PI) / AXES.length;
            return `${cx + Math.cos(angle) * radius * ring},${cy + Math.sin(angle) * radius * ring}`;
          }).join(" ")}
        />
      ))}
      {AXES.map((axis, index) => {
        const angle = -Math.PI / 2 + (index * 2 * Math.PI) / AXES.length;
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;
        return (
          <line
            key={axis}
            x1={cx}
            y1={cy}
            x2={x}
            y2={y}
            stroke={stroke}
            strokeOpacity={0.2}
          >
            <title>{`${FINGERPRINT_GUIDE[axis].label}: ${axes[axis]}. ${FINGERPRINT_GUIDE[axis].tooltip}`}</title>
          </line>
        );
      })}
      <polygon
        points={points.map(([x, y]) => `${x},${y}`).join(" ")}
        fill={fill}
        stroke={stroke}
        strokeWidth={2}
      />
    </svg>
  );
}

function Waveform({ data }: { data: WrapData }) {
  const weeks = data.intelligence.rhythm.weeks;
  const anomalies = new Set(
    data.intelligence.rhythm.anomalies.filter((item) => item.kind === "week").map((item) => item.date),
  );
  const change = data.intelligence.evolution.changePoint;
  const [active, setActive] = useState<number | null>(null);
  const peak = Math.max(...weeks.map((week) => week.count), 1);
  const width = 640;
  const height = 220;
  const path = weeks
    .map((week, index) => {
      const x = weeks.length === 1 ? 0 : (index / (weeks.length - 1)) * width;
      const y = height - (week.count / peak) * (height - 16) - 8;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="relative z-20">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-64 w-full sm:h-80" role="img" aria-label="Weekly contribution waveform">
        <path d={path} fill="none" stroke="currentColor" strokeWidth={2.5} />
        {weeks.map((week, index) => {
          const x = weeks.length === 1 ? 0 : (index / (weeks.length - 1)) * width;
          const y = height - (week.count / peak) * (height - 16) - 8;
          const flagged = anomalies.has(week.start);
          const turning = change?.weekIndex === index;
          return (
            <circle
              key={week.start}
              cx={x}
              cy={y}
              r={flagged || turning || active === index ? 5 : 2.5}
              fill={turning ? "#d6ff3f" : flagged ? "#ff4a2a" : "currentColor"}
              onPointerEnter={() => setActive(index)}
              onClick={(event) => {
                event.stopPropagation();
                setActive(index);
              }}
            />
          );
        })}
      </svg>
      <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] opacity-80">
        {active != null && weeks[active]
          ? `Week of ${weeks[active].start} · ${weeks[active].count} contributions`
          : "Tap a week. Acid is the pace shift. Vermilion is an outlier."}
      </p>
    </div>
  );
}

function EvolutionChart({ data }: { data: WrapData }) {
  const quarters = data.intelligence.evolution.quarters;
  const peak = Math.max(...quarters.map((quarter) => quarter.contributions), 1);
  return (
    <div className="grid grid-cols-4 gap-2">
      {quarters.map((quarter) => (
        <div key={quarter.quarter}>
          <div className="flex h-32 items-end border-b border-current/40">
            <div
              className="w-full bg-acid"
              style={{ height: `${(quarter.contributions / peak) * 100}%` }}
              title={`Q${quarter.quarter}: ${quarter.contributions}`}
            />
          </div>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em]">Q{quarter.quarter}</p>
          <p className="font-display text-lg font-bold">{quarter.contributions}</p>
          <p className="font-mono text-[10px] opacity-70">{quarter.reposLaunched} launched</p>
        </div>
      ))}
    </div>
  );
}

function Galaxy({ data }: { data: WrapData }) {
  const repos = data.intelligence.projects.galaxy;
  const [active, setActive] = useState(repos[0]?.fullName ?? null);
  const maxAge = Math.max(...repos.map((repo) => repo.ageYears), 1);
  const maxStars = Math.max(...repos.map((repo) => repo.stars), 1);
  const selected = repos.find((repo) => repo.fullName === active) ?? repos[0];
  return (
    <div className="relative z-20">
      <svg viewBox="0 0 640 280" className="h-64 w-full sm:h-72" role="img" aria-label="Repository map">
        <line x1="36" y1="240" x2="620" y2="240" stroke="currentColor" strokeOpacity="0.3" />
        <line x1="36" y1="20" x2="36" y2="240" stroke="currentColor" strokeOpacity="0.3" />
        {repos.map((repo) => {
          const x = 48 + (repo.ageYears / maxAge) * 540;
          const y = 220 - (Math.log10(repo.stars + 1) / Math.log10(maxStars + 1)) * 180;
          const r = repo.launchedThisYear ? 8 : repo.revived ? 7 : 5;
          return (
            <circle
              key={repo.fullName}
              cx={x}
              cy={y}
              r={r}
              role="button"
              tabIndex={0}
              aria-label={`${repo.fullName}, ${repo.status}`}
              fill={repo.launchedThisYear ? "#d6ff3f" : repo.revived ? "#ff4a2a" : "currentColor"}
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
            >
              <title>{`${repo.fullName}. ${repo.status}`}</title>
            </circle>
          );
        })}
      </svg>
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] opacity-70">
        Age left to right · current stars upward · acid launched this year · vermilion revived
      </p>
      {selected ? (
        <p className="mt-2 font-display text-lg font-bold">
          {selected.name}
          <span className="ml-2 font-mono text-xs font-normal opacity-70">
            {selected.ageYears}y · {selected.stars} stars now
            {selected.language ? ` · ${selected.language}` : ""}
          </span>
        </p>
      ) : null}
    </div>
  );
}

function Constellation({ data }: { data: WrapData }) {
  const graph = data.intelligence.collaboration.constellation;
  const [active, setActive] = useState<string | null>(null);
  const layout = useMemo(() => {
    if (!graph) return [];
    const others = graph.nodes.filter((node) => node.kind !== "self");
    return graph.nodes.map((node) => {
      if (node.kind === "self") return { ...node, x: 320, y: 140 };
      const index = others.findIndex((item) => item.id === node.id);
      const angle = -Math.PI / 2 + (index * 2 * Math.PI) / Math.max(others.length, 1);
      const radius = node.kind === "org" ? 78 : 124;
      return { ...node, x: 320 + Math.cos(angle) * radius, y: 140 + Math.sin(angle) * radius };
    });
  }, [graph]);
  if (!graph) return null;
  const byId = new Map(layout.map((node) => [node.id, node]));
  return (
    <div className="relative z-20">
      <svg
        viewBox="0 0 640 280"
        className="h-72 w-full"
        role="img"
        aria-label={`Collaboration constellation: ${graph.nodes.map((node) => node.label).join(", ")}`}
      >
        {graph.edges.map((edge) => {
          const from = byId.get(edge.from);
          const to = byId.get(edge.to);
          if (!from || !to) return null;
          return (
            <line
              key={`${edge.from}-${edge.to}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke="currentColor"
              strokeOpacity="0.35"
            />
          );
        })}
        {layout.map((node) => (
          <g
            key={node.id}
            onClick={(event) => {
              event.stopPropagation();
              setActive(node.label);
            }}
          >
            <circle
              cx={node.x}
              cy={node.y}
              r={node.kind === "self" ? 10 : node.kind === "org" ? 7 : 5}
              fill={node.kind === "self" ? "#d6ff3f" : "currentColor"}
            />
          </g>
        ))}
      </svg>
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] opacity-80">
        {active ?? "Tap a node. Lines connect you to owners, then to repositories."}
      </p>
    </div>
  );
}

export function IntelligenceSlide({ id, data }: { id: SlideId; data: WrapData }) {
  const intel = data.intelligence;
  if (id === "waveform") {
    return (
      <div className="flex h-full flex-col">
        <Kicker>Contribution waveform</Kicker>
        <h2 className="mt-3 text-balance font-display text-[clamp(2rem,8vw,3rem)] font-extrabold leading-none tracking-[-0.04em]">
          {intel.rhythm.pattern === "burst"
            ? "The year arrived in bursts."
            : intel.rhythm.pattern === "steady"
              ? "The weeks held steady."
              : "The shape of the weeks."}
        </h2>
        <div className="mt-4 min-h-0 flex-1">
          <Waveform data={data} />
        </div>
        <Evidence evidence={intel.rhythm.evidence} />
      </div>
    );
  }
  if (id === "evolution") {
    const point = intel.evolution.changePoint;
    return (
      <div className="flex h-full flex-col">
        <Kicker>Evolution</Kicker>
        <h2 className="mt-3 text-balance font-display text-[clamp(2rem,8vw,3rem)] font-extrabold leading-none">
          {point?.percentLift != null
            ? `${point.percentLift > 0 ? "+" : ""}${Math.round(point.percentLift)}% weekly pace from ${point.date}.`
            : point
              ? `Pace shifted the week of ${point.date}.`
              : "Four quarters, one year."}
        </h2>
        {point ? (
          <p className="mt-3 font-serif text-xl italic">
            Weekly average moved from {point.beforeMean} to {point.afterMean}.
          </p>
        ) : null}
        <div className="mt-6">
          <EvolutionChart data={data} />
        </div>
        {intel.yoy.available ? (
          <p className="mt-4 font-mono text-sm leading-6">
            {intel.yoy.deltas
              .slice(0, 3)
              .map((delta) => {
                const percent = delta.percent == null ? "" : ` (${delta.percent > 0 ? "+" : ""}${Math.round(delta.percent)}%)`;
                return `${delta.metric}: ${delta.delta > 0 ? "+" : ""}${delta.delta}${percent}`;
              })
              .join(" · ")}{" "}
            {intel.yoy.comparison === "aligned-window"
              ? `vs the same window of ${intel.yoy.previousYear}`
              : `vs full-year ${intel.yoy.previousYear} (not a matched window)`}
          </p>
        ) : null}
        <Evidence evidence={intel.evolution.evidence ?? intel.yoy.evidence} />
      </div>
    );
  }
  if (id === "galaxy") {
    return (
      <div className="flex h-full flex-col">
        <Kicker>Project DNA</Kicker>
        <h2 className="mt-3 text-balance font-display text-[clamp(2rem,8vw,3rem)] font-extrabold leading-none">
          {intel.projects.classification === "revisit"
            ? "Older repositories came back."
            : intel.projects.classification === "serial-launcher"
              ? "New repositories kept landing."
              : intel.projects.classification === "flagship"
                ? "One repository held the year."
                : "Where the repositories sit."}
        </h2>
        <div className="mt-4">
          <Galaxy data={data} />
        </div>
        <Evidence evidence={intel.projects.evidence} />
      </div>
    );
  }
  if (id === "constellation") {
    return (
      <div className="flex h-full flex-col">
        <Kicker>Collaboration</Kicker>
        <h2 className="mt-3 text-balance font-display text-[clamp(2rem,8vw,3rem)] font-extrabold leading-none">
          Work that left your repositories.
        </h2>
        <div className="mt-4">
          <Constellation data={data} />
        </div>
        <Evidence evidence={intel.collaboration.evidence} />
      </div>
    );
  }
  if (id === "fingerprint") {
    return (
      <div className="flex h-full flex-col">
        <Kicker>Developer fingerprint</Kicker>
        <h2 className="mt-2 text-balance font-display text-[clamp(2rem,8vw,3.2rem)] font-extrabold leading-none">
          {data.archetype.title}
        </h2>
        <p className="mt-2 font-serif text-lg italic">{data.archetype.tagline}</p>
        <div className="mx-auto mt-2 h-56 w-56 sm:h-64 sm:w-64">
          <FingerprintGlyph axes={intel.fingerprint.axes} />
        </div>
        <ul className="mx-auto mt-3 grid w-full max-w-md grid-cols-2 gap-x-4 gap-y-1">
          {AXES.map((axis) => (
            <li key={axis} className="font-mono text-xs leading-5" title={FINGERPRINT_GUIDE[axis].tooltip}>
              <span className="opacity-70">{FINGERPRINT_GUIDE[axis].label}</span>
              <span className="ml-2 font-semibold">{intel.fingerprint.axes[axis]}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 font-mono text-xs leading-5 opacity-80">{data.archetype.rationale}</p>
        <Evidence
          evidence={{
            method: "Each axis is scaled from 0 to 100 using only this developer's own counts. No comparison with other GitHub users is used.",
            sampleSize: intel.rhythm.weeks.length,
            dataCoverage: intel.rhythm.evidence?.dataCoverage ?? 1,
            confidence: "medium",
            observation: Object.entries(intel.fingerprint.axes)
              .map(([axis, value]) => `${axis} ${value}`)
              .join(" · "),
            interpretation: Object.values(intel.fingerprint.evidence).join(" "),
          }}
        />
      </div>
    );
  }
  const insight = intel.surprising;
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker>What stood out</Kicker>
      <div>
        <h2 className="text-balance font-display text-[clamp(2rem,8vw,3.2rem)] font-extrabold leading-[0.95]">
          {insight?.discovery ?? insight?.headline ?? "The verified record is the story."}
        </h2>
        <p className="mt-4 max-w-md font-serif text-xl italic">{insight?.whyItMatters ?? insight?.interpretation}</p>
      </div>
      <Evidence evidence={insight} />
    </div>
  );
}
