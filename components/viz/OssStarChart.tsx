"use client";

import { useMemo } from "react";
import type { OpenSourceStory } from "@/lib/narrative/types";
import { truncateLabel } from "@/lib/format";

const COBALT = "#2457ff";
const BONE = "#f3eee4";
const INK = "#0c0b09";
const ACID = "#d6ff3f";

/**
 * Immersive electric-cobalt constellation — sibling to the acid Evolution chapter.
 * Star sizes reflect observed activity only; never invents contributions.
 */
export function OssStarChart({
  story,
  className = "",
}: {
  story: OpenSourceStory;
  className?: string;
}) {
  const chart = useMemo(() => layoutStars(story), [story]);
  const pr = story.pullRequestStatus;
  const submitted = pr?.submitted ?? null;

  return (
    <div className={`flex min-h-0 w-full flex-1 flex-col gap-1 ${className}`}>
      <div
        className="relative min-h-0 w-full flex-1 overflow-hidden"
        style={{ minHeight: "48vh", background: COBALT }}
      >
        <svg
          viewBox="0 0 720 560"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Open-source ecosystem star chart"
        >
          <defs>
            <radialGradient id="oss-cobalt-sky" cx="50%" cy="42%" r="70%">
              <stop offset="0%" stopColor="#3a6bff" />
              <stop offset="55%" stopColor={COBALT} />
              <stop offset="100%" stopColor="#0a1a66" />
            </radialGradient>
          </defs>
          <rect width="720" height="560" fill="url(#oss-cobalt-sky)" />

          {/* Deep ink frame — Swiss editorial */}
          <rect
            x="14"
            y="14"
            width="692"
            height="532"
            fill="none"
            stroke={INK}
            strokeWidth="3"
          />
          <rect
            x="22"
            y="22"
            width="676"
            height="516"
            fill="none"
            stroke={BONE}
            strokeWidth="0.8"
            opacity="0.35"
          />

          {/* Orbital rings + coordinate ticks */}
          <g fill="none" stroke={BONE} strokeWidth="0.7" opacity="0.28">
            {[70, 130, 200, 270].map((r) => (
              <circle key={r} cx="360" cy="290" r={r} />
            ))}
            {[0, 20, 40, 60, 80, 100, 120, 140, 160].map((deg) => {
              const a = (deg * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1={360 + Math.cos(a) * 36}
                  y1={290 + Math.sin(a) * 36}
                  x2={360 + Math.cos(a) * 280}
                  y2={290 + Math.sin(a) * 280}
                />
              );
            })}
          </g>
          {/* Tick marks on outer ring */}
          <g stroke={BONE} strokeWidth="1.2" opacity="0.45">
            {Array.from({ length: 36 }, (_, i) => {
              const a = (i / 36) * Math.PI * 2;
              const r0 = 268;
              const r1 = i % 3 === 0 ? 282 : 274;
              return (
                <line
                  key={i}
                  x1={360 + Math.cos(a) * r0}
                  y1={290 + Math.sin(a) * r0}
                  x2={360 + Math.cos(a) * r1}
                  y2={290 + Math.sin(a) * r1}
                />
              );
            })}
          </g>

          {/* Dust field */}
          {chart.dust.map((p, i) => (
            <circle key={`d-${i}`} cx={p.x} cy={p.y} r={p.r} fill={BONE} opacity={p.o} />
          ))}

          {/* Weighted constellation links */}
          <g fill="none">
            {chart.links.map((link, i) => (
              <line
                key={i}
                x1={link.x1}
                y1={link.y1}
                x2={link.x2}
                y2={link.y2}
                stroke={link.strong ? ACID : BONE}
                strokeWidth={link.strong ? 1.8 : 1}
                opacity={link.strong ? 0.85 : 0.4}
              />
            ))}
          </g>

          {/* Named stars — large, high-contrast labels */}
          {chart.stars.map((star) => (
            <g key={star.id}>
              <circle
                cx={star.x}
                cy={star.y}
                r={star.r + 5}
                fill="none"
                stroke={ACID}
                strokeWidth="1.2"
                opacity="0.7"
              />
              <circle
                cx={star.x}
                cy={star.y}
                r={star.r}
                fill={BONE}
                stroke={INK}
                strokeWidth="1"
              />
              {/* Label plate for readability */}
              <rect
                x={star.lx - star.labelW / 2}
                y={star.ly - 13}
                width={star.labelW}
                height={26}
                fill={INK}
                opacity="0.82"
                rx="0"
              />
              <text
                x={star.lx}
                y={star.ly + 6}
                textAnchor="middle"
                fill={BONE}
                fontSize="15"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fontWeight="700"
                letterSpacing="0.1em"
              >
                {star.label}
              </text>
            </g>
          ))}

          <text
            x="360"
            y="52"
            textAnchor="middle"
            fill={BONE}
            fontSize="14"
            fontFamily="ui-monospace, monospace"
            fontWeight="700"
            letterSpacing="0.32em"
          >
            EXTERNAL CONSTELLATION
          </text>
          <text
            x="360"
            y="72"
            textAnchor="middle"
            fill={ACID}
            fontSize="11"
            fontFamily="ui-monospace, monospace"
            letterSpacing="0.18em"
            opacity="0.9"
          >
            {story.externalCount} OBSERVED · NO INVENTED SIGNAL
          </text>
        </svg>
      </div>

      {submitted != null ? (
        <p className="shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] text-acid">
          Submitted {submitted}
          {!pr?.complete ? (
            <span className="ml-2 normal-case tracking-normal text-bone/50">
              · authored total only — state breakdown needs a signed-in census
            </span>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}

function layoutStars(story: OpenSourceStory) {
  const names = story.highlightNames.length
    ? story.highlightNames
    : story.ecosystems.flatMap((e) => e.repos).slice(0, 10);
  const unique = [...new Set(names)].slice(0, 9);
  const cx = 360;
  const cy = 290;

  // Place labels with collision avoidance (simple radial push)
  const raw = unique.map((name, i) => {
    const angle = -Math.PI / 2 + (i / Math.max(1, unique.length)) * Math.PI * 2;
    // Keep stars inside the framed field so labels never clip
    const radius = 95 + (i % 3) * 42 + (i % 2) * 16;
    const weight = Math.max(0.35, 1 - i * 0.08);
    const rawLabel = name.includes("/") ? (name.split("/").pop() ?? name) : name;
    const label = truncateLabel(rawLabel, 12).toUpperCase();
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius * 0.82;
    // Label offset slightly outward, then clamped hard
    const lx = clamp(cx + Math.cos(angle) * (radius + 28), 70, 650);
    const ly = clamp(cy + Math.sin(angle) * (radius + 28) * 0.82, 100, 500);
    return {
      id: name,
      label,
      x,
      y,
      lx,
      ly,
      r: 5 + weight * 9,
      labelW: Math.max(58, label.length * 9.2 + 16),
    };
  });

  // Nudge overlapping labels
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < raw.length; i++) {
      for (let j = i + 1; j < raw.length; j++) {
        const a = raw[i]!;
        const b = raw[j]!;
        const dx = b.lx - a.lx;
        const dy = b.ly - a.ly;
        const dist = Math.hypot(dx, dy) || 1;
        const minDist = (a.labelW + b.labelW) / 2 + 10;
        if (dist < minDist) {
          const push = ((minDist - dist) / 2) * 0.9;
          const nx = dx / dist;
          const ny = dy / dist;
          a.lx -= nx * push;
          a.ly -= ny * push;
          b.lx += nx * push;
          b.ly += ny * push;
          a.lx = clamp(a.lx, 70, 650);
          a.ly = clamp(a.ly, 100, 500);
          b.lx = clamp(b.lx, 70, 650);
          b.ly = clamp(b.ly, 100, 500);
        }
      }
    }
  }

  const links: { x1: number; y1: number; x2: number; y2: number; strong: boolean }[] = [];
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i]!;
    const b = raw[(i + 1) % raw.length]!;
    const c = raw[(i + 2) % raw.length]!;
    links.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, strong: i % 2 === 0 });
    if (i % 3 === 0) {
      links.push({ x1: a.x, y1: a.y, x2: c.x, y2: c.y, strong: false });
    }
  }

  const dust = Array.from({ length: 110 }, (_, i) => {
    const a = hash(`${story.externalCount}-${i}`);
    return {
      x: 36 + (a % 648),
      y: 40 + ((a >> 9) % 480),
      r: 0.5 + ((a >> 3) % 12) / 10,
      o: 0.12 + ((a >> 5) % 35) / 100,
    };
  });

  return { stars: raw, links, dust };
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
