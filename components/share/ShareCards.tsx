"use client";

import { formatNumber } from "@/lib/format";
import type { WrapData } from "@/lib/types";
import { languageColor } from "@/lib/wrap/languages";
import { FINGERPRINT_AXES } from "@/lib/intelligence/fingerprint";
import { archetypeVisual, BONE, INK, VERMILION } from "@/lib/visual/archetypeTheme";
import { buildFingerprintArt } from "@/lib/visual/fingerprintArt";
import type { ArtLayer } from "@/lib/visual/fingerprintArt";

export type ShareFormat = "square" | "story" | "landscape";

export const SHARE_SIZES: Record<ShareFormat, { width: number; height: number }> = {
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
  landscape: { width: 1200, height: 630 },
};

const DISPLAY = "var(--font-syne), sans-serif";
const SERIF = "var(--font-instrument), serif";
const MONO = "var(--font-plex), monospace";
const RULE = "2px solid rgba(243,238,228,0.22)";

const labelStyle = {
  fontFamily: MONO,
  letterSpacing: "0.16em",
  textTransform: "uppercase" as const,
  opacity: 0.7,
};

function fit(text: string, width: number, max: number, glyph = 0.82) {
  return Math.min(max, Math.floor(width / (Math.max(text.length, 1) * glyph)));
}

function ArtSvg({
  layers,
  size,
}: {
  layers: ArtLayer[];
  size: number;
}) {
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      {layers.map((layer, index) => {
        switch (layer.kind) {
          case "rect":
            return (
              <rect
                key={index}
                x={layer.x}
                y={layer.y}
                width={layer.w}
                height={layer.h}
                fill={layer.fill}
                opacity={layer.opacity ?? 1}
              />
            );
          case "circle":
            return (
              <circle
                key={index}
                cx={layer.cx}
                cy={layer.cy}
                r={layer.r}
                fill={layer.fill ?? "none"}
                stroke={layer.stroke}
                strokeWidth={layer.strokeWidth}
                opacity={layer.opacity ?? 1}
              />
            );
          case "line":
            return (
              <line
                key={index}
                x1={layer.x1}
                y1={layer.y1}
                x2={layer.x2}
                y2={layer.y2}
                stroke={layer.stroke}
                strokeWidth={layer.strokeWidth}
                opacity={layer.opacity ?? 1}
              />
            );
          case "polygon":
            return (
              <polygon
                key={index}
                points={layer.points}
                fill={layer.fill ?? "none"}
                stroke={layer.stroke}
                strokeWidth={layer.strokeWidth}
                opacity={layer.opacity ?? 1}
              />
            );
          case "path":
            return (
              <path
                key={index}
                d={layer.d}
                fill={layer.fill ?? "none"}
                stroke={layer.stroke}
                strokeWidth={layer.strokeWidth}
                opacity={layer.opacity ?? 1}
              />
            );
        }
      })}
    </svg>
  );
}

export function ShareCard({ data, format }: { data: WrapData; format: ShareFormat }) {
  const { width, height } = SHARE_SIZES[format];
  const story = format === "story";
  const wide = format === "landscape";
  const pad = wide ? 40 : story ? 56 : 52;
  const border = wide ? 8 : 10;
  const inner = width - (pad + border) * 2;

  const visual = archetypeVisual(data.archetype.id);
  const insight = data.intelligence.surprising;
  const heroValue = insight?.heroMetric.value ?? (data.contributions.total != null ? formatNumber(data.contributions.total) : data.archetype.title);
  const heroUnit =
    insight?.heroMetric.unit ??
    (data.contributions.total != null ? `contributions in ${data.year}` : "archetype");
  const discovery =
    insight?.discovery ??
    insight?.headline ??
    `${data.archetype.title} — ${data.archetype.tagline}`;
  const takeaway =
    insight?.whyItMatters ??
    data.archetype.rationale ??
    "Verified GitHub activity, nothing invented.";

  const glyphSize = wide ? 220 : story ? 420 : 340;
  const layers = buildFingerprintArt({
    size: glyphSize,
    seed: `${data.profile.login}-${data.year}`,
    axes: data.intelligence.fingerprint.axes,
    accent: visual.accent,
    secondary: visual.secondary,
    ink: INK,
    bone: BONE,
    motif: visual.motif,
  });

  const languages = data.languages.slice(0, story ? 5 : wide ? 3 : 4);
  const metrics = [
    { label: "Contributions", value: data.contributions.total },
    { label: "Longest streak", value: data.rhythm?.longestStreak, suffix: "d" },
    { label: "Active days", value: data.rhythm?.activeDays },
  ].filter((item) => item.value != null && item.value > 0) as {
    label: string;
    value: number;
    suffix?: string;
  }[];

  const topAxes = FINGERPRINT_AXES.map((axis) => ({
    axis,
    value: data.intelligence.fingerprint.axes[axis],
  }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);

  const masthead = (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        borderBottom: RULE,
        paddingBottom: wide ? 12 : 18,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 22, height: 22, background: visual.accent, transform: "rotate(-8deg)" }} />
        <span style={{ fontSize: wide ? 26 : 32, fontWeight: 800, letterSpacing: "-0.03em" }}>
          GitWrap
        </span>
      </div>
      <span style={{ fontFamily: MONO, fontSize: wide ? 20 : 26, letterSpacing: "0.2em", color: visual.accent }}>
        {data.year}
      </span>
    </div>
  );

  const avatarSize = wide ? 64 : story ? 96 : 72;
  const identity = (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={data.profile.avatarUrl}
        alt=""
        crossOrigin="anonymous"
        referrerPolicy="no-referrer"
        style={{
          width: avatarSize,
          height: avatarSize,
          flexShrink: 0,
          objectFit: "cover",
          border: `3px solid ${visual.accent}`,
          background: visual.accent,
        }}
      />
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontSize: fit(data.profile.name || data.profile.login, inner * 0.45, wide ? 28 : story ? 42 : 34),
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: "-0.03em",
          }}
        >
          {data.profile.name || data.profile.login}
        </div>
        <div style={{ marginTop: 6, fontFamily: MONO, fontSize: wide ? 16 : 20, opacity: 0.7 }}>
          @{data.profile.login}
        </div>
        <div
          style={{
            marginTop: 8,
            alignSelf: "flex-start",
            display: "inline-block",
            background: VERMILION,
            color: INK,
            padding: "4px 10px",
            fontSize: wide ? 14 : 18,
            fontWeight: 800,
          }}
        >
          {data.archetype.title}
        </div>
      </div>
    </div>
  );

  const heroBlock = (
    <div>
      <div style={{ ...labelStyle, fontSize: wide ? 12 : 16, marginBottom: 8 }}>
        {insight ? "Top discovery" : "Year mark"}
      </div>
      <div
        style={{
          fontSize: fit(String(heroValue), inner * (wide ? 0.42 : 0.7), wide ? 96 : story ? 160 : 120, 0.7),
          fontWeight: 800,
          lineHeight: 0.88,
          letterSpacing: "-0.06em",
          color: visual.accent,
        }}
      >
        {heroValue}
      </div>
      <div style={{ marginTop: 8, fontFamily: MONO, fontSize: wide ? 14 : 18, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.75 }}>
        {heroUnit}
      </div>
      <div
        style={{
          marginTop: wide ? 12 : 18,
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: wide ? 22 : story ? 36 : 28,
          lineHeight: 1.2,
          maxWidth: wide ? inner * 0.48 : inner,
        }}
      >
        {discovery}
      </div>
      {!wide ? (
        <div
          style={{
            marginTop: 14,
            fontSize: story ? 24 : 20,
            lineHeight: 1.35,
            opacity: 0.82,
            maxWidth: inner * 0.92,
          }}
        >
          {takeaway.length > 180 ? `${takeaway.slice(0, 177)}…` : takeaway}
        </div>
      ) : null}
    </div>
  );

  const languageBar = languages.length ? (
    <div>
      <div style={{ ...labelStyle, fontSize: wide ? 11 : 14, marginBottom: 10 }}>Languages</div>
      <div style={{ display: "flex", gap: 3, height: wide ? 12 : 18, background: "rgba(243,238,228,0.15)" }}>
        {languages.map((language) => (
          <div
            key={language.name}
            style={{
              flexGrow: language.share,
              flexBasis: 0,
              minWidth: 6,
              background: languageColor(language.name, language.color),
            }}
          />
        ))}
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: wide ? "4px 14px" : "8px 18px",
          marginTop: 10,
          fontFamily: MONO,
          fontSize: wide ? 13 : 18,
        }}
      >
        {languages.map((language) => (
          <span key={language.name}>
            {language.name} {Math.round(language.share * 100)}%
          </span>
        ))}
      </div>
    </div>
  ) : null;

  const metricRow = metrics.length ? (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${Math.min(metrics.length, wide ? 3 : story ? 3 : 3)}, minmax(0,1fr))`,
        gap: wide ? 12 : 20,
      }}
    >
      {metrics.map((metric) => (
        <div key={metric.label} style={{ borderTop: RULE, paddingTop: 10 }}>
          <div style={{ ...labelStyle, fontSize: wide ? 10 : 13 }}>{metric.label}</div>
          <div style={{ marginTop: 4, fontSize: wide ? 28 : story ? 48 : 36, fontWeight: 800 }}>
            {formatNumber(metric.value)}
            {metric.suffix ?? ""}
          </div>
        </div>
      ))}
    </div>
  ) : null;

  const axisRow = (
    <div style={{ display: "flex", flexWrap: "wrap", gap: wide ? 10 : 14 }}>
      {topAxes.map((item) => (
        <div
          key={item.axis}
          style={{
            border: `1px solid ${visual.accent}55`,
            padding: wide ? "6px 10px" : "8px 12px",
            fontFamily: MONO,
            fontSize: wide ? 12 : 16,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          {item.axis} {item.value}
        </div>
      ))}
    </div>
  );

  const footer = (
    <div
      style={{
        ...labelStyle,
        display: "flex",
        justifyContent: "space-between",
        borderTop: RULE,
        paddingTop: wide ? 12 : 16,
        fontSize: wide ? 11 : 14,
      }}
    >
      <span>gitwrap · verified github data</span>
      <span>{data.tenureLabel}</span>
    </div>
  );

  const art = <ArtSvg layers={layers} size={glyphSize} />;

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
        border: `${border}px solid ${visual.accent}`,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: wide ? 12 : story ? 20 : 14,
      }}
    >
      {masthead}

      {wide ? (
        <div style={{ display: "grid", gridTemplateColumns: "1.05fr 0.95fr", gap: 36, flex: 1, minHeight: 0 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, justifyContent: "space-between" }}>
            {identity}
            {heroBlock}
            {metricRow}
          </div>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>{art}</div>
            {axisRow}
            {languageBar}
          </div>
        </div>
      ) : (
        <>
          {identity}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: story ? "1fr" : "1fr auto",
              gap: story ? 20 : 16,
              alignItems: "start",
              flex: 1,
              minHeight: 0,
            }}
          >
            {heroBlock}
            <div style={{ justifySelf: story ? "center" : "end" }}>{art}</div>
          </div>
          {axisRow}
          {metricRow}
          {languageBar}
        </>
      )}

      {footer}
    </div>
  );
}
