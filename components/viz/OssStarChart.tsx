"use client";

import { useMemo } from "react";
import type { OpenSourceStory } from "@/lib/narrative/types";
import { truncateLabel } from "@/lib/format";

/**
 * Antique gold-on-obsidian celestial constellation map of external OSS repos.
 * Star sizes reflect observed activity — never invents contributions.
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
    <div className={`flex min-h-0 w-full flex-1 flex-col gap-2 ${className}`}>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <svg
          viewBox="0 0 720 520"
          className="h-full w-full"
          role="img"
          aria-label="Open-source ecosystem star chart"
        >
          <defs>
            <radialGradient id="oss-sky" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#1a1510" />
              <stop offset="100%" stopColor="#0c0b09" />
            </radialGradient>
          </defs>
          <rect width="720" height="520" fill="url(#oss-sky)" />

          {/* Double-ruled engraved frame */}
          <rect x="18" y="18" width="684" height="484" fill="none" stroke="#c9a227" strokeWidth="1.2" />
          <rect x="26" y="26" width="668" height="468" fill="none" stroke="#c9a227" strokeWidth="0.5" opacity="0.7" />

          {/* Celestial coordinate arcs */}
          <g fill="none" stroke="#c9a227" strokeWidth="0.45" opacity="0.35">
            {[80, 140, 200, 260].map((r) => (
              <circle key={r} cx="360" cy="270" r={r} />
            ))}
            {[0, 30, 60, 90, 120, 150].map((deg) => {
              const a = (deg * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1={360 + Math.cos(a) * 40}
                  y1={270 + Math.sin(a) * 40}
                  x2={360 + Math.cos(a) * 270}
                  y2={270 + Math.sin(a) * 270}
                />
              );
            })}
          </g>

          {/* Fine starfield */}
          {chart.dust.map((p, i) => (
            <circle key={`d-${i}`} cx={p.x} cy={p.y} r={p.r} fill="#c9a227" opacity={p.o} />
          ))}

          {/* Constellation lines */}
          <g stroke="#c9a227" strokeWidth="0.9" opacity="0.55" fill="none">
            {chart.links.map((link, i) => (
              <line key={i} x1={link.x1} y1={link.y1} x2={link.x2} y2={link.y2} />
            ))}
          </g>

          {/* Named stars */}
          {chart.stars.map((star) => (
            <g key={star.id}>
              <circle cx={star.x} cy={star.y} r={star.r + 2} fill="none" stroke="#c9a227" strokeWidth="0.6" opacity="0.5" />
              <circle cx={star.x} cy={star.y} r={star.r} fill="#e8d48b" stroke="#8a7018" strokeWidth="0.5" />
              <text
                x={star.x}
                y={star.y + star.r + 12}
                textAnchor="middle"
                fill="#e8d48b"
                fontSize="9"
                fontFamily="ui-monospace, monospace"
                letterSpacing="0.06em"
              >
                {truncateLabel(star.label, 18).toUpperCase()}
              </text>
            </g>
          ))}

          <text
            x="360"
            y="48"
            textAnchor="middle"
            fill="#c9a227"
            fontSize="11"
            fontFamily="ui-monospace, monospace"
            letterSpacing="0.28em"
            opacity="0.8"
          >
            EXTERNAL CONSTELLATION
          </text>
        </svg>
      </div>

      {submitted != null ? (
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-acid">
          Submitted {submitted}
          {!pr?.complete ? (
            <span className="ml-2 text-bone/50 normal-case tracking-normal">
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
  const unique = [...new Set(names)].slice(0, 10);
  const cx = 360;
  const cy = 270;
  const stars = unique.map((name, i) => {
    const angle = -Math.PI / 2 + (i / Math.max(1, unique.length)) * Math.PI * 2;
    const radius = 90 + (i % 3) * 48 + (i % 2) * 18;
    const weight = Math.max(0.3, 1 - i * 0.07);
    return {
      id: name,
      label: name.includes("/") ? (name.split("/").pop() ?? name) : name,
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius * 0.85,
      r: 3.5 + weight * 7,
    };
  });

  const links: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (let i = 0; i < stars.length; i++) {
    const a = stars[i]!;
    const b = stars[(i + 1) % stars.length]!;
    const c = stars[(i + 2) % stars.length]!;
    if (i % 2 === 0) links.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    if (i % 3 === 0) links.push({ x1: a.x, y1: a.y, x2: c.x, y2: c.y });
  }

  const dust = Array.from({ length: 90 }, (_, i) => {
    const a = hash(`${story.externalCount}-${i}`);
    return {
      x: 40 + (a % 640),
      y: 40 + ((a >> 9) % 440),
      r: 0.4 + ((a >> 3) % 10) / 12,
      o: 0.15 + ((a >> 5) % 40) / 100,
    };
  });

  return { stars, links, dust };
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
