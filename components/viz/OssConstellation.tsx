"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { OpenSourceStory } from "@/lib/narrative/types";
import type { PullRequestStatusBreakdown } from "@/lib/types";
import { formatNumber } from "@/lib/format";

const STATUS_CHIP: {
  key: keyof Pick<PullRequestStatusBreakdown, "submitted" | "merged" | "open" | "closed">;
  label: string;
  color: string;
}[] = [
  { key: "submitted", label: "Submitted", color: "#f3eee4" },
  { key: "merged", label: "Merged", color: "#d6ff3f" },
  { key: "open", label: "Open", color: "#2457ff" },
  { key: "closed", label: "Closed", color: "#ff4a2a" },
];

type Hub = {
  id: string;
  label: string;
  x: number;
  y: number;
  repos: string[];
};

type Satellite = {
  id: string;
  label: string;
  hubId: string;
  x: number;
  y: number;
};

/**
 * Two-tier radial ecosystem starburst:
 * center → ecosystem hubs → outer recognizable project satellites.
 */
export function OssConstellation({
  story,
  className = "",
}: {
  story: OpenSourceStory;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const [selected, setSelected] = useState<string | null>(null);
  const pr = story.pullRequestStatus;
  // Geometry canvas; generous viewBox padding so bottom satellites/labels never clip.
  const size = 480;
  const margin = 72;
  const cx = size / 2;
  const cy = size / 2;

  const { hubs, satellites } = useMemo(() => {
    const ecosystems = story.ecosystems.slice(0, 6);
    const hubR = 118;
    const hubNodes: Hub[] = ecosystems.map((eco, index) => {
      const angle = -Math.PI / 2 + (index * Math.PI * 2) / Math.max(ecosystems.length, 1);
      return {
        id: eco.id,
        label: eco.label,
        repos: eco.repos,
        x: cx + Math.cos(angle) * hubR,
        y: cy + Math.sin(angle) * hubR,
      };
    });

    const sats: Satellite[] = [];
    const usedAngles = new Set<string>();
    hubNodes.forEach((hub, hubIndex) => {
      const shortNames = pickSatellites(hub.repos, story.highlightNames, 2);
      shortNames.forEach((name, satIndex) => {
        const base =
          -Math.PI / 2 +
          (hubIndex * Math.PI * 2) / Math.max(hubNodes.length, 1) +
          (satIndex === 0 ? -0.28 : 0.28);
        let angle = base;
        let key = angle.toFixed(2);
        let nudge = 0;
        while (usedAngles.has(key) && nudge < 8) {
          angle += 0.12 * (nudge % 2 === 0 ? 1 : -1);
          key = angle.toFixed(2);
          nudge += 1;
        }
        usedAngles.add(key);
        // Tighter outer orbit so dots + labels stay inside padded viewBox.
        const r = 152 + (satIndex % 2) * 12;
        sats.push({
          id: `${hub.id}-${name}`,
          label: shortLabel(name),
          hubId: hub.id,
          x: cx + Math.cos(angle) * r,
          y: cy + Math.sin(angle) * r,
        });
      });
    });

    // Fill remaining highlight satellites not already placed.
    const placed = new Set(sats.map((s) => s.label.toLowerCase()));
    story.highlightNames.slice(0, 8).forEach((name, index) => {
      const short = shortLabel(name);
      if (placed.has(short.toLowerCase())) return;
      if (sats.length >= 10) return;
      const angle = -Math.PI / 2 + ((index + 0.5) * Math.PI * 2) / 8;
      const hub = hubNodes[index % Math.max(hubNodes.length, 1)];
      sats.push({
        id: `extra-${name}`,
        label: short,
        hubId: hub?.id ?? "other",
        x: cx + Math.cos(angle) * 160,
        y: cy + Math.sin(angle) * 160,
      });
      placed.add(short.toLowerCase());
    });

    return { hubs: hubNodes, satellites: sats };
  }, [story, cx, cy]);

  const activeHub = hubs.find((h) => h.id === selected) ?? null;

  return (
    <div className={`relative w-full max-w-full ${className}`}>
      {pr ? (
        <div className="mb-4 flex flex-wrap gap-2">
          {STATUS_CHIP.filter((chip) => {
            // Never show null/sampled state chips beside a complete submitted total.
            if (chip.key === "submitted") return pr.submitted != null;
            return pr.complete && pr[chip.key] != null;
          }).map((chip) => {
            const value = pr[chip.key];
            return (
              <span
                key={chip.key}
                className="inline-flex items-center gap-2 border border-bone/25 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em]"
              >
                <span className="h-2 w-2 rounded-full" style={{ background: chip.color }} />
                {chip.label}
                <span className="font-display text-sm font-bold normal-case tracking-normal text-bone">
                  {value == null ? "—" : formatNumber(value)}
                </span>
              </span>
            );
          })}
          {!pr.complete && pr.submitted != null && pr.merged == null ? (
            <span className="w-full font-mono text-[10px] text-bone/50">
              Authored total only — state breakdown needs a signed-in census
            </span>
          ) : !pr.complete && pr.note ? (
            <span className="w-full font-mono text-[10px] text-bone/50">{pr.note}</span>
          ) : null}
        </div>
      ) : null}

      <div className="grid w-full max-w-5xl gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <svg
          viewBox={`${-margin} ${-margin} ${size + margin * 2} ${size + margin * 2}`}
          className="mx-auto h-auto max-h-[min(56vh,460px)] w-full max-w-md overflow-visible"
          role="img"
          aria-label="Open-source ecosystem starburst"
        >
          <circle
            cx={cx}
            cy={cy}
            r={176}
            fill="none"
            stroke="rgba(214,255,63,0.15)"
            strokeWidth="1"
          />
          <circle
            cx={cx}
            cy={cy}
            r={128}
            fill="none"
            stroke="rgba(243,238,228,0.1)"
            strokeWidth="1"
            strokeDasharray="4 7"
          />

          {hubs.map((hub) => (
            <line
              key={`spoke-${hub.id}`}
              x1={cx}
              y1={cy}
              x2={hub.x}
              y2={hub.y}
              stroke="rgba(214,255,63,0.28)"
              strokeWidth="1.2"
            />
          ))}
          {satellites.map((sat) => {
            const hub = hubs.find((h) => h.id === sat.hubId);
            if (!hub) return null;
            return (
              <line
                key={`link-${sat.id}`}
                x1={hub.x}
                y1={hub.y}
                x2={sat.x}
                y2={sat.y}
                stroke="rgba(243,238,228,0.18)"
                strokeWidth="1"
              />
            );
          })}

          {hubs.map((hub) => {
            const lit = selected === hub.id;
            return (
              <g key={hub.id}>
                <motion.circle
                  cx={hub.x}
                  cy={hub.y}
                  r={26}
                  fill={lit ? "#d6ff3f" : "#171511"}
                  stroke="#d6ff3f"
                  strokeWidth="1.6"
                  style={{ cursor: "pointer" }}
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelected(lit ? null : hub.id);
                  }}
                  initial={reduceMotion ? false : { scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                />
                <text
                  x={hub.x}
                  y={hub.y - 34}
                  textAnchor="middle"
                  fill="#f3eee4"
                  fontSize="9"
                  fontFamily="ui-monospace, monospace"
                  className="pointer-events-none"
                >
                  {shortHubLabel(hub.label)}
                </text>
              </g>
            );
          })}

          {satellites.map((sat) => {
            // Keep labels inside the frame: below dots on the upper half, above on the lower.
            const labelBelow = sat.y <= cy + 24;
            return (
              <g key={sat.id}>
                <circle cx={sat.x} cy={sat.y} r={7} fill="#2457ff" stroke="#f3eee4" strokeWidth="1" />
                <text
                  x={sat.x}
                  y={labelBelow ? sat.y + 16 : sat.y - 12}
                  textAnchor="middle"
                  fill="#f3eee4"
                  fontSize="8"
                  fontFamily="var(--font-syne), sans-serif"
                  fontWeight={600}
                >
                  {sat.label}
                </text>
              </g>
            );
          })}

          <circle cx={cx} cy={cy} r={32} fill="#d6ff3f" />
          <text
            x={cx}
            y={cy + 4}
            textAnchor="middle"
            fill="#0c0b09"
            fontSize="12"
            fontWeight={700}
            fontFamily="var(--font-syne), sans-serif"
          >
            YOU
          </text>
        </svg>

        <div className="min-w-0 space-y-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone/55">
            {activeHub ? activeHub.label : "Recognizable projects"}
          </p>
          <ul className="space-y-2">
            {(activeHub ? activeHub.repos : story.highlightNames)
              ?.slice(0, 8)
              .map((repo) => (
                <li
                  key={repo}
                  className="border-t border-bone/15 pt-2 font-display text-lg font-semibold text-bone"
                >
                  {repo}
                </li>
              ))}
          </ul>
          {pr?.samples?.length ? (
            <div className="space-y-2 pt-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone/55">
                Verified PR highlights
              </p>
              {pr.samples.slice(0, 3).map((sample) => (
                <div key={`${sample.repo}-${sample.title}`} className="border-t border-bone/10 pt-2">
                  <p className="font-display text-base font-semibold">{sample.title}</p>
                  <p className="font-mono text-[11px] text-bone/55">
                    {sample.repo} · {sample.status}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function shortLabel(full: string): string {
  const name = full.includes("/") ? full.split("/").pop()! : full;
  return name.length > 14 ? `${name.slice(0, 13)}…` : name;
}

function shortHubLabel(label: string): string {
  const first = label.split(/[/\s]/)[0] ?? label;
  return first.length > 10 ? `${first.slice(0, 9)}…` : first;
}

function pickSatellites(
  repos: string[],
  highlights: string[],
  limit: number,
): string[] {
  const preferred = [
    ...highlights.filter((h) => repos.some((r) => r.includes(h) || h.includes(r.split("/").pop()!))),
    ...repos,
  ];
  const out: string[] = [];
  for (const item of preferred) {
    if (out.length >= limit) break;
    const short = shortLabel(item);
    if (!out.includes(short)) out.push(short);
  }
  return out;
}
