"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { OpenSourceStory } from "@/lib/narrative/types";
import type { PullRequestStatusBreakdown } from "@/lib/types";
import { formatNumber } from "@/lib/format";

const STATUS_CHIP: { key: keyof Pick<PullRequestStatusBreakdown, "submitted" | "merged" | "open" | "closed">; label: string; color: string }[] = [
  { key: "submitted", label: "Submitted", color: "#f3eee4" },
  { key: "merged", label: "Merged", color: "#d6ff3f" },
  { key: "open", label: "Open", color: "#2457ff" },
  { key: "closed", label: "Closed", color: "#ff4a2a" },
];

/**
 * Bespoke radial ecosystem burst / editorial constellation.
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
  const size = 420;
  const cx = size / 2;
  const cy = size / 2;

  const nodes = useMemo(() => {
    const ecosystems = story.ecosystems.slice(0, 7);
    return ecosystems.map((eco, index) => {
      const angle = -Math.PI / 2 + (index * Math.PI * 2) / Math.max(ecosystems.length, 1);
      const r = 110 + (eco.repos.length % 3) * 18;
      return {
        ...eco,
        x: cx + Math.cos(angle) * r,
        y: cy + Math.sin(angle) * r,
        angle,
      };
    });
  }, [story.ecosystems, cx, cy]);

  const highlights = story.highlightNames.slice(0, 8);

  return (
    <div className={`relative w-full max-w-full ${className}`}>
      {pr ? (
        <div className="mb-4 flex flex-wrap gap-2">
          {STATUS_CHIP.map((chip) => {
            const value = pr[chip.key];
            return (
              <span
                key={chip.key}
                className="inline-flex items-center gap-2 border border-bone/25 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em]"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: chip.color }}
                />
                {chip.label}
                <span className="font-display text-sm font-bold normal-case tracking-normal text-bone">
                  {value == null ? "—" : formatNumber(value)}
                </span>
              </span>
            );
          })}
          {!pr.complete && pr.note ? (
            <span className="w-full font-mono text-[10px] text-bone/50">{pr.note}</span>
          ) : null}
        </div>
      ) : null}

      <div className="grid w-full max-w-4xl gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="mx-auto h-auto w-full max-w-md overflow-visible"
          role="img"
          aria-label="Open-source ecosystem constellation"
        >
          <circle cx={cx} cy={cy} r={168} fill="none" stroke="rgba(214,255,63,0.2)" strokeWidth="1" />
          <circle cx={cx} cy={cy} r={120} fill="none" stroke="rgba(243,238,228,0.12)" strokeWidth="1" strokeDasharray="4 6" />
          {nodes.map((node) => (
            <g key={node.id}>
              <motion.line
                x1={cx}
                y1={cy}
                x2={node.x}
                y2={node.y}
                stroke="rgba(214,255,63,0.35)"
                strokeWidth="1.2"
                initial={reduceMotion ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
              />
              <motion.circle
                cx={node.x}
                cy={node.y}
                r={18 + Math.min(14, node.repos.length * 2)}
                fill={selected === node.id ? "#d6ff3f" : "#171511"}
                stroke="#d6ff3f"
                strokeWidth="1.5"
                style={{ cursor: "pointer" }}
                onClick={(event) => {
                  event.stopPropagation();
                  setSelected(selected === node.id ? null : node.id);
                }}
                initial={reduceMotion ? false : { scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
              />
              <text
                x={node.x}
                y={node.y + 4}
                textAnchor="middle"
                fill={selected === node.id ? "#0c0b09" : "#f3eee4"}
                fontSize="8"
                fontFamily="ui-monospace, monospace"
                className="pointer-events-none"
              >
                {node.label.split(" ")[0]}
              </text>
            </g>
          ))}
          <circle cx={cx} cy={cy} r={28} fill="#d6ff3f" />
          <text
            x={cx}
            y={cy + 4}
            textAnchor="middle"
            fill="#0c0b09"
            fontSize="11"
            fontWeight={700}
            fontFamily="var(--font-syne), sans-serif"
          >
            OSS
          </text>
        </svg>

        <div className="min-w-0 space-y-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone/55">
            {selected
              ? nodes.find((n) => n.id === selected)?.label
              : "Recognizable projects"}
          </p>
          <ul className="space-y-2">
            {(selected
              ? nodes.find((n) => n.id === selected)?.repos
              : highlights
            )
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
