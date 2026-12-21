"use client";

import { formatNumber } from "@/lib/format";
import type { WrapData } from "@/lib/types";
import { languageColor } from "@/lib/wrap/languages";
import { monthlyTotals } from "@/lib/wrap/series";
import type { FingerprintAxis } from "@/lib/intelligence/types";

const GLYPH_AXES: FingerprintAxis[] = [
  "consistency",
  "intensity",
  "diversity",
  "collaboration",
  "persistence",
  "exploration",
  "focus",
  "momentum",
];

function glyphPoints(axes: Record<FingerprintAxis, number>, size: number) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.42;
  return GLYPH_AXES.map((axis, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / GLYPH_AXES.length;
    const r = radius * ((axes[axis] ?? 0) / 100);
    return `${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`;
  }).join(" ");
}

export type ShareFormat = "square" | "story" | "landscape";

export const SHARE_SIZES: Record<ShareFormat, { width: number; height: number }> = {
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
  landscape: { width: 1200, height: 630 },
};

const INK = "#0c0b09";
const BONE = "#f3eee4";
const ACID = "#d6ff3f";
const VERMILION = "#ff4a2a";
const RULE = "2px solid rgba(243,238,228,0.22)";
const DISPLAY = "var(--font-syne), sans-serif";
const SERIF = "var(--font-instrument), serif";
const MONO = "var(--font-plex), monospace";

const label = {
  fontFamily: MONO,
  letterSpacing: "0.16em",
  textTransform: "uppercase",
  opacity: 0.7,
} as const;

/** Shrinks display text so long names and numbers stay inside their column. */
function fit(text: string, width: number, max: number, glyph = 0.82) {
  return Math.min(max, Math.floor(width / (Math.max(text.length, 1) * glyph)));
}

export function ShareCard({ data, format }: { data: WrapData; format: ShareFormat }) {
  const { width, height } = SHARE_SIZES[format];
  const story = format === "story";
  const wide = format === "landscape";
  const pad = wide ? 44 : 64;
  const border = wide ? 8 : 12;
  const inner = width - (pad + border) * 2;
  const column = wide ? (inner - 56) / 2 : inner;

  const name = data.profile.name || data.profile.login;
  const total = data.contributions.total;
  const totalText = total == null ? null : formatNumber(total);
  const avatar = wide ? 88 : story ? 160 : 108;
  const languages = data.languages.slice(0, story ? 5 : wide ? 3 : 4);
  const months = monthlyTotals(data.contributions.days);
  const monthPeak = Math.max(...months, 0);

  const stats = [
    { label: "Longest streak", value: data.rhythm?.longestStreak, suffix: "d" },
    { label: "Active days", value: data.rhythm?.activeDays, suffix: "" },
    { label: "Pull requests", value: data.collaboration.pullRequests, suffix: "" },
    { label: "Repo stars", value: data.shipped.totalStars, suffix: "" },
  ]
    .filter((stat) => Boolean(stat.value))
    .slice(0, story ? 4 : 3);

  const masthead = (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        borderBottom: RULE,
        paddingBottom: wide ? 16 : 24,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 26, height: 26, background: ACID, transform: "rotate(-8deg)" }} />
        <span style={{ fontSize: wide ? 28 : 34, fontWeight: 800, letterSpacing: "-0.03em" }}>
          GitWrap
        </span>
      </div>
      <span style={{ fontFamily: MONO, fontSize: wide ? 24 : 30, letterSpacing: "0.2em", color: ACID }}>
        {data.year}
      </span>
    </div>
  );

  const identity = (
    <div style={{ display: "flex", alignItems: "center", gap: wide ? 20 : 28 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={data.profile.avatarUrl}
        alt=""
        crossOrigin="anonymous"
        style={{
          width: avatar,
          height: avatar,
          flexShrink: 0,
          objectFit: "cover",
          border: `4px solid ${ACID}`,
        }}
      />
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontSize: fit(name, column - avatar - 28, wide ? 40 : story ? 68 : 56),
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: "-0.03em",
          }}
        >
          {name}
        </div>
        <div style={{ marginTop: 10, fontFamily: MONO, fontSize: wide ? 20 : 26, opacity: 0.75 }}>
          @{data.profile.login}
        </div>
      </div>
    </div>
  );

  const hero = totalText ? (
    <div>
      <div
        style={{
          fontSize: fit(totalText, column, wide ? 140 : story ? 260 : 160, 0.96),
          fontWeight: 800,
          lineHeight: 0.9,
          letterSpacing: "-0.06em",
          color: ACID,
        }}
      >
        {totalText}
      </div>
      <div style={{ marginTop: 8, fontFamily: SERIF, fontStyle: "italic", fontSize: wide ? 28 : 40 }}>
        contributions in {data.year}
      </div>
    </div>
  ) : null;

  const badge = (
    <div
      style={{
        alignSelf: "flex-start",
        background: VERMILION,
        color: INK,
        padding: wide ? "10px 18px" : "16px 26px",
        transform: "rotate(-2deg)",
      }}
    >
      <div style={{ ...label, opacity: 0.85, fontSize: wide ? 12 : 16 }}>Archetype</div>
      <div
        style={{
          fontSize: fit(data.archetype.title, column - 60, wide ? 32 : story ? 56 : 42),
          fontWeight: 800,
          lineHeight: 1.1,
        }}
      >
        {data.archetype.title}
      </div>
    </div>
  );

  const statRow = stats.length ? (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${story ? Math.min(stats.length, 2) : stats.length}, minmax(0, 1fr))`,
        gap: wide ? 16 : 28,
      }}
    >
      {stats.map((stat) => (
        <div key={stat.label} style={{ borderTop: RULE, paddingTop: 14 }}>
          <div style={{ ...label, fontSize: wide ? 11 : 16 }}>{stat.label}</div>
          <div style={{ marginTop: 6, fontSize: wide ? 34 : story ? 72 : 46, fontWeight: 800 }}>
            {formatNumber(stat.value as number)}
            {stat.suffix}
          </div>
        </div>
      ))}
    </div>
  ) : null;

  const languageBar = languages.length ? (
    <div>
      <div style={{ ...label, fontSize: wide ? 11 : 16, marginBottom: 12 }}>Top languages</div>
      <div
        style={{
          display: "flex",
          gap: 4,
          height: wide ? 14 : 24,
          background: "rgba(243,238,228,0.18)",
        }}
      >
        {languages.map((language) => (
          <div
            key={language.name}
            style={{
              flexGrow: language.share,
              flexBasis: 0,
              minWidth: 8,
              background: languageColor(language.name, language.color),
            }}
          />
        ))}
        <div
          style={{
            flexGrow: Math.max(0, 1 - languages.reduce((sum, item) => sum + item.share, 0)),
            flexBasis: 0,
          }}
        />
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: wide ? "6px 16px" : "10px 28px",
          marginTop: 14,
          fontFamily: MONO,
          fontSize: wide ? 15 : 22,
        }}
      >
        {languages.map((language) => (
          <span key={language.name} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                width: 12,
                height: 12,
                background: languageColor(language.name, language.color),
              }}
            />
            {language.name} {Math.round(language.share * 100)}%
          </span>
        ))}
      </div>
    </div>
  ) : null;

  const insight = data.intelligence.surprising?.headline;
  const glyphSize = wide ? 84 : story ? 150 : 96;
  const glyph = (
    <svg width={glyphSize} height={glyphSize} viewBox={`0 0 ${glyphSize} ${glyphSize}`} aria-hidden>
      <polygon
        points={glyphPoints(data.intelligence.fingerprint.axes, glyphSize)}
        fill="rgba(214,255,63,0.28)"
        stroke={ACID}
        strokeWidth={2}
      />
    </svg>
  );

  const chart =
    story && monthPeak > 0 ? (
      <div>
        <div style={{ ...label, fontSize: 16, marginBottom: 16 }}>The shape of the year</div>
        <div style={{ display: "flex", gap: 12, height: 260, borderBottom: RULE }}>
          {months.map((count, month) => (
            <div key={month} style={{ flex: 1, display: "flex", alignItems: "flex-end" }}>
              <div
                style={{
                  width: "100%",
                  height: `${(count / monthPeak) * 100}%`,
                  background: count === monthPeak ? ACID : BONE,
                }}
              />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 10, fontFamily: MONO, fontSize: 18 }}>
          {"JFMAMJJASOND".split("").map((letter, month) => (
            <span key={month} style={{ flex: 1, textAlign: "center", opacity: 0.7 }}>
              {letter}
            </span>
          ))}
        </div>
      </div>
    ) : null;

  const footer = (
    <div
      style={{
        ...label,
        display: "flex",
        justifyContent: "space-between",
        borderTop: RULE,
        paddingTop: wide ? 14 : 22,
        fontSize: wide ? 12 : 16,
      }}
    >
      <span>gitwrap · verified github data</span>
      <span>{data.tenureLabel}</span>
    </div>
  );

  return (
    <div
      style={{
        width,
        height,
        boxSizing: "border-box",
        background: INK,
        color: BONE,
        overflow: "hidden",
        fontFamily: DISPLAY,
        textAlign: "left",
        padding: pad,
        border: `${border}px solid ${ACID}`,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: wide ? 14 : story ? 22 : 10,
      }}
    >
      {masthead}
      {wide ? (
        <div style={{ display: "grid", gridTemplateColumns: `${column}px ${column}px`, gap: 56 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
            {identity}
            {hero}
          </div>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            {badge}
            {glyph}
          </div>
          {statRow}
          {languageBar}
          {insight ? (
            <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: wide ? 18 : 26, lineHeight: 1.25 }}>
              {insight}
            </div>
          ) : null}
          </div>
        </div>
      ) : (
        <>
          {identity}
          {hero}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
              {badge}
              {glyph}
            </div>
            {statRow}
            {chart}
            {languageBar}
            {insight ? (
              <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: story ? 28 : 22, lineHeight: 1.2 }}>
                {insight}
              </div>
            ) : null}
        </>
      )}
      {footer}
    </div>
  );
}
