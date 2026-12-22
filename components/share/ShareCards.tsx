"use client";

import { useId, type CSSProperties } from "react";
import { formatNumber, truncateLabel } from "@/lib/format";
import type { WrapData } from "@/lib/types";
import { languageColor } from "@/lib/wrap/languages";
import { wrapContributionTotal } from "@/lib/wrap/totals";
import { buildWrapReportSnapshot, publicShareRepos } from "@/lib/wrap/snapshot";
import { archetypeVisual, ACID, BONE, INK, VERMILION } from "@/lib/visual/archetypeTheme";
import { buildDeveloperEmblem, type EmblemLayer } from "@/lib/visual/developerEmblem";
import {
  SHARE_SIZES,
  type ShareArtifact,
  type ShareFormat,
} from "@/lib/share/types";
import { archetypeArtworkSrc, collectibleArtworkSrc } from "@/lib/artwork/maps";

export type { ShareFormat, ShareArtifact };
export { SHARE_SIZES };

const DISPLAY = "var(--font-syne), sans-serif";
const SERIF = "var(--font-instrument), serif";
const MONO = "var(--font-plex), monospace";

function fit(text: string, width: number, max: number, glyph = 0.82) {
  return Math.min(max, Math.floor(width / (Math.max(text.length, 1) * glyph)));
}

function editorialFooter(login: string, year: number) {
  return `GITWRAP · ${year} · @${truncateLabel(login, 28)}`;
}

function GrainOverlay({ color = "rgba(243,238,228,0.12)" }: { color?: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      aria-hidden
      width="100%"
      height="100%"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        mixBlendMode: "multiply",
        opacity: 0.55,
      }}
    >
      <defs>
        <pattern id={`grain-${uid}`} width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1.5" r="0.7" fill={color} />
          <circle cx="4.2" cy="3.8" r="0.55" fill={color} />
          <circle cx="2.8" cy="5.2" r="0.45" fill={color} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#grain-${uid})`} />
    </svg>
  );
}

/** Topographic contour band for Year exports (SVG — html-to-image safe). */
function TopoBand({
  width,
  height,
  accent,
  seed,
  weeks,
}: {
  width: number;
  height: number;
  accent: string;
  seed: string;
  weeks: number[];
}) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const series = weeks.length ? weeks : Array.from({ length: 52 }, (_, i) => ((h >> i) % 7) + 1);
  const max = Math.max(1, ...series);
  const lines = Array.from({ length: 18 }, (_, i) => {
    const y0 = height * ((i + 1) / 20);
    const pts: string[] = [];
    const steps = 48;
    for (let s = 0; s <= steps; s++) {
      const x = (s / steps) * width;
      const wi = Math.min(series.length - 1, Math.floor((s / steps) * series.length));
      const intensity = series[wi]! / max;
      const wave =
        Math.sin(s * 0.35 + i * 0.4) * 10 * (0.4 + intensity) +
        Math.sin(s * 0.12 + i) * 6 * intensity;
      pts.push(`${x.toFixed(1)},${(y0 + wave - intensity * 14).toFixed(1)}`);
    }
    return {
      d: `M ${pts.join(" L ")}`,
      stroke: i % 4 === 0 ? accent : i % 3 === 0 ? "#7b6cff" : "rgba(243,238,228,0.35)",
      opacity: 0.4 + (i / 18) * 0.45,
    };
  });
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: "block" }} aria-hidden>
      <rect width={width} height={height} fill="#0a0c12" />
      {lines.map((line, i) => (
        <path key={i} d={line.d} fill="none" stroke={line.stroke} strokeWidth={1.4} opacity={line.opacity} />
      ))}
    </svg>
  );
}

function weekSeries(data: WrapData): number[] {
  const map = new Map<string, number>();
  for (const day of data.contributions.days) {
    const d = new Date(`${day.date}T12:00:00Z`);
    const monday = new Date(d);
    monday.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const key = monday.toISOString().slice(0, 10);
    map.set(key, (map.get(key) ?? 0) + day.count);
  }
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([, v]) => v);
}

function emblemLayers(data: WrapData, size: number): EmblemLayer[] {
  const visual = archetypeVisual(data.archetype.id);
  const activeWeeks = data.intelligence.rhythm.weeks.filter((w) => w.count > 0).length;
  const peak = data.intelligence.rhythm.weeks.reduce((max, w) => Math.max(max, w.count), 0);
  return buildDeveloperEmblem({
    size,
    seed: `${data.profile.login}-${data.year}`,
    archetypeId: data.archetype.id,
    axes: data.intelligence.fingerprint.axes,
    personalization: {
      newRepos: data.shipped.newRepos.length,
      languages: data.languages.length,
      activeWeeks,
      peakIntensity: Math.min(100, peak),
      externalOrgs: data.narrative.openSource?.ecosystems.length ?? 0,
      mergedPrs: data.collaboration.pullRequestStatus?.merged ?? 0,
      languageShares: data.languages.slice(0, 6).map((lang) => ({
        name: lang.name,
        share: lang.share,
        color: lang.color,
      })),
    },
    accent: visual.accent,
    secondary: visual.secondary,
    ink: INK,
    bone: BONE,
  });
}

function EmblemSvg({ layers, size }: { layers: EmblemLayer[]; size: number }) {
  const uid = useId().replace(/:/g, "");
  const textPaths = layers.filter((l) => l.kind === "textPath");
  const pad = Math.max(12, Math.ceil(size * 0.1));
  const box = size + pad * 2;
  const clipId = `crest-art-clip-${uid}`;
  const artR = size * 0.36;
  return (
    <svg
      width={box}
      height={box}
      viewBox={`0 0 ${box} ${box}`}
      style={{ display: "block", overflow: "visible", flexShrink: 0 }}
      aria-hidden
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx={size / 2} cy={size / 2} r={artR} />
        </clipPath>
        {textPaths.map((layer) =>
          layer.kind === "textPath" ? (
            <path key={`def-${layer.id}`} id={layer.id} d={layer.d} fill="none" />
          ) : null,
        )}
      </defs>
      <g transform={`translate(${pad} ${pad})`}>
        {layers.map((layer, index) => {
          if (layer.kind === "circle") {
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
          }
          if (layer.kind === "ring") {
            return (
              <circle
                key={index}
                cx={layer.cx}
                cy={layer.cy}
                r={layer.r}
                fill="none"
                stroke={layer.stroke}
                strokeWidth={layer.strokeWidth}
                opacity={layer.opacity ?? 1}
                strokeDasharray={layer.dash}
              />
            );
          }
          if (layer.kind === "poly") {
            return (
              <polygon
                key={index}
                points={layer.points}
                fill={layer.fill ?? "none"}
                stroke={layer.stroke}
                strokeWidth={layer.strokeWidth}
                opacity={layer.opacity ?? 1}
                clipPath={`url(#${clipId})`}
              />
            );
          }
          if (layer.kind === "textPath") {
            return (
              <text
                key={index}
                fill={layer.fill}
                fontSize={layer.fontSize}
                fontFamily={layer.fontFamily ?? "ui-monospace, monospace"}
                opacity={layer.opacity ?? 1}
                letterSpacing={layer.letterSpacing}
                style={{ fontWeight: 600 }}
              >
                <textPath href={`#${layer.id}`} startOffset={layer.startOffset ?? "50%"}>
                  {layer.text}
                </textPath>
              </text>
            );
          }
          if (layer.kind === "text") {
            return (
              <text
                key={index}
                x={layer.x}
                y={layer.y}
                fill={layer.fill}
                fontSize={layer.fontSize}
                fontFamily={layer.fontFamily ?? "ui-monospace, monospace"}
                textAnchor={layer.anchor ?? "middle"}
                opacity={layer.opacity ?? 1}
                letterSpacing={layer.letterSpacing}
                style={{ fontWeight: 600 }}
              >
                {layer.text}
              </text>
            );
          }
          return (
            <path
              key={index}
              d={layer.d}
              fill={layer.fill ?? "none"}
              stroke={layer.stroke}
              strokeWidth={layer.strokeWidth}
              opacity={layer.opacity ?? 1}
              fillRule={layer.fillRule}
              strokeLinecap={layer.strokeLinecap}
              strokeLinejoin={layer.strokeLinejoin}
              clipPath={`url(#${clipId})`}
            />
          );
        })}
      </g>
    </svg>
  );
}

function tapestryStrip(data: WrapData, width: number, height: number) {
  const days = data.contributions.days;
  if (!days.length) return null;
  const max = Math.max(1, ...days.map((d) => d.count));
  const cols = Math.min(days.length, 52);
  const step = Math.max(1, Math.floor(days.length / cols));
  const cells = days.filter((_, i) => i % step === 0).slice(0, cols);
  const cellW = width / cells.length;
  return (
    <div style={{ display: "flex", width, height, gap: 2 }}>
      {cells.map((day) => {
        const intensity = day.count / max;
        return (
          <div
            key={day.date}
            style={{
              width: cellW - 2,
              height: "100%",
              background:
                day.count === 0
                  ? "rgba(243,238,228,0.12)"
                  : intensity > 0.6
                    ? ACID
                    : intensity > 0.25
                      ? "rgba(214,255,63,0.55)"
                      : "rgba(243,238,228,0.35)",
            }}
          />
        );
      })}
    </div>
  );
}

export function ShareCard({
  data,
  format,
  artifact = "year",
  achievementId,
}: {
  data: WrapData;
  format: ShareFormat;
  artifact?: ShareArtifact;
  achievementId?: string;
}) {
  const snapshot = buildWrapReportSnapshot(data);
  const total = snapshot.verifiedContributionTotal;
  const visual = archetypeVisual(data.archetype.id);
  const { width, height } = SHARE_SIZES[format];
  const safeShare = publicShareRepos(data);
  const safeData: WrapData = {
    ...data,
    narrative: {
      ...data.narrative,
      universe: data.narrative.universe.filter((item) =>
        safeShare.universe.some((u) => u.fullName === item.fullName),
      ),
      openSource: data.narrative.openSource
        ? {
            ...data.narrative.openSource,
            highlightNames: data.narrative.openSource.highlightNames.filter((name) =>
              safeShare.external.includes(name),
            ),
          }
        : null,
    },
  };

  if (artifact === "identity") {
    return <IdentityCard data={safeData} format={format} total={total} visual={visual} />;
  }
  if (artifact === "discovery") {
    return <DiscoveryCard data={safeData} format={format} total={total} />;
  }
  if (artifact === "achievement") {
    const ach =
      safeData.achievements.find((a) => a.id === achievementId) ?? safeData.achievements[0] ?? null;
    return <AchievementCard data={safeData} format={format} achievement={ach} visual={visual} />;
  }
  return (
    <YearCard data={safeData} format={format} total={total} visual={visual} width={width} height={height} />
  );
}

function shellStyle(
  width: number,
  height: number,
  accent: string,
  background: string,
  color: string,
  pad: number,
): CSSProperties {
  return {
    position: "relative",
    width,
    height,
    boxSizing: "border-box",
    background,
    color,
    overflow: "hidden",
    fontFamily: DISPLAY,
    padding: pad,
    border: `1px solid ${accent}`,
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  };
}

function YearCard({
  data,
  format,
  total,
  visual,
  width,
  height,
}: {
  data: WrapData;
  format: ShareFormat;
  total: number | null;
  visual: ReturnType<typeof archetypeVisual>;
  width: number;
  height: number;
}) {
  const story = format === "story";
  const wide = format === "landscape";
  const pad = wide ? 40 : story ? 56 : 52;
  const crestSize = wide ? 140 : story ? 220 : 180;
  const crestPad = Math.max(12, Math.ceil(crestSize * 0.1));
  const crestBox = crestSize + crestPad * 2;
  const layers = emblemLayers(data, crestSize);
  const lead = data.narrative.posterHighlights[0];
  const langs = data.languages.slice(0, wide ? 3 : story ? 5 : 4);
  const projects = (data.narrative.openSource?.highlightNames ?? []).slice(0, 4);
  const ribbonH = wide ? Math.round(height * 0.38) : story ? Math.round(height * 0.28) : Math.round(height * 0.26);
  const hero = lead?.value ?? (total != null ? formatNumber(total) : data.archetype.title);
  const heroLabel = lead?.label ?? "Year in motion";
  const heroDetail = lead?.detail ?? data.archetype.tagline;
  const weeks = weekSeries(data);

  if (wide) {
    return (
      <div style={shellStyle(width, height, visual.accent, INK, BONE, 0)}>
        <GrainOverlay />
        <div style={{ display: "grid", gridTemplateColumns: "1.05fr 0.95fr", height: "100%" }}>
          <div style={{ padding: pad, display: "flex", flexDirection: "column", justifyContent: "space-between", zIndex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.04em" }}>GITWRAP</span>
              <span style={{ fontFamily: MONO, fontSize: 14, color: visual.accent, letterSpacing: "0.14em" }}>
                {data.year}
              </span>
            </div>
            <div>
              <div style={{ fontFamily: MONO, fontSize: 13, letterSpacing: "0.18em", textTransform: "uppercase", opacity: 0.55 }}>
                {heroLabel}
              </div>
              <div
                style={{
                  fontSize: fit(hero, 520, 96, 0.62),
                  fontWeight: 800,
                  lineHeight: 0.88,
                  letterSpacing: "-0.05em",
                  color: ACID,
                  marginTop: 8,
                }}
              >
                {hero}
              </div>
              <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 22, marginTop: 10, opacity: 0.9 }}>
                {heroDetail}
              </div>
            </div>
            <div style={{ fontFamily: MONO, fontSize: 13, letterSpacing: "0.08em", opacity: 0.55, borderTop: "1px solid rgba(243,238,228,0.25)", paddingTop: 12 }}>
              {editorialFooter(data.profile.login, data.year)}
            </div>
          </div>
          <div style={{ position: "relative", overflow: "hidden" }}>
            <TopoBand
              width={Math.round(width * 0.48)}
              height={height}
              accent={visual.accent}
              seed={`${data.profile.login}-${data.year}-wide`}
              weeks={weeks}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <EmblemSvg layers={layers} size={crestSize} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...shellStyle(width, height, visual.accent, INK, BONE, 0), gap: 0 }}>
      <GrainOverlay />
      <div style={{ height: ribbonH, overflow: "hidden", flexShrink: 0 }}>
        <TopoBand
          width={width}
          height={ribbonH}
          accent={visual.accent}
          seed={`${data.profile.login}-${data.year}`}
          weeks={weeks}
        />
      </div>
      <div
        style={{
          flex: 1,
          padding: pad,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: story ? 20 : 14,
          zIndex: 1,
          minHeight: 0,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: story ? 40 : 32, fontWeight: 800, letterSpacing: "-0.04em" }}>GITWRAP</div>
            <div style={{ fontFamily: MONO, fontSize: 14, letterSpacing: "0.16em", textTransform: "uppercase", opacity: 0.55, marginTop: 6 }}>
              @{truncateLabel(data.profile.login, 26)}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: MONO, fontSize: story ? 22 : 18, color: visual.accent }}>{data.year}</div>
            <div style={{ fontSize: story ? 28 : 22, fontWeight: 800, marginTop: 4 }}>{data.archetype.title}</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
          <div style={{ width: crestBox, height: crestBox, flexShrink: 0 }}>
            <EmblemSvg layers={layers} size={crestSize} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontFamily: MONO, fontSize: 13, letterSpacing: "0.16em", textTransform: "uppercase", opacity: 0.55 }}>
              {heroLabel}
            </div>
            <div
              style={{
                fontSize: fit(hero, width - pad * 2 - crestBox - 24, story ? 110 : 86, 0.58),
                fontWeight: 800,
                lineHeight: 0.9,
                color: visual.accent,
                letterSpacing: "-0.05em",
              }}
            >
              {hero}
            </div>
            <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: story ? 24 : 18, marginTop: 8, lineHeight: 1.3 }}>
              {heroDetail}
            </div>
          </div>
        </div>

        {tapestryStrip(data, width - pad * 2, story ? 32 : 24)}

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {langs.map((lang) => (
            <span
              key={lang.name}
              style={{
                border: `1px solid ${languageColor(lang.name, lang.color)}`,
                padding: "6px 10px",
                fontFamily: MONO,
                fontSize: 13,
              }}
            >
              {lang.name}
            </span>
          ))}
          {projects.slice(0, 2).map((p) => (
            <span
              key={p}
              style={{ border: "1px solid rgba(243,238,228,0.25)", padding: "6px 10px", fontFamily: MONO, fontSize: 13 }}
            >
              {truncateLabel(p.includes("/") ? (p.split("/").pop() ?? p) : p, 20)}
            </span>
          ))}
        </div>

        <div
          style={{
            fontFamily: MONO,
            fontSize: 13,
            opacity: 0.55,
            borderTop: "1px solid rgba(243,238,228,0.2)",
            paddingTop: 12,
            letterSpacing: "0.06em",
          }}
        >
          {editorialFooter(data.profile.login, data.year)}
        </div>
      </div>
    </div>
  );
}

function IdentityCard({
  data,
  format,
  total,
  visual,
}: {
  data: WrapData;
  format: ShareFormat;
  total: number | null;
  visual: ReturnType<typeof archetypeVisual>;
}) {
  const { width, height } = SHARE_SIZES[format];
  const story = format === "story";
  const wide = format === "landscape";
  const pad = wide ? 36 : story ? 56 : 48;
  const archH = wide ? height : story ? Math.round(height * 0.48) : Math.round(height * 0.42);
  const beats = (
    data.narrative.chapters.find((c) => c.id === "identity")?.beats ??
    data.archetype.signals.map((s) => s.label)
  ).slice(0, 4);
  void total;
  const artSrc = archetypeArtworkSrc(data.archetype.id);
  const plate = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={artSrc}
      alt=""
      crossOrigin="anonymous"
      width={wide ? Math.round(width * 0.45) : width}
      height={archH}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        display: "block",
      }}
    />
  );

  if (wide) {
    return (
      <div style={shellStyle(width, height, visual.accent, "#e7dcc8", INK, 0)}>
        <GrainOverlay color="rgba(12,11,9,0.14)" />
        <div style={{ display: "grid", gridTemplateColumns: "0.95fr 1.05fr", height: "100%" }}>
          <div style={{ position: "relative", overflow: "hidden", borderRight: "1px solid rgba(12,11,9,0.2)" }}>
            {plate}
            <div
              style={{
                position: "absolute",
                inset: 10,
                border: "1px solid rgba(201,162,39,0.55)",
                pointerEvents: "none",
              }}
            />
          </div>
          <div style={{ padding: pad, display: "flex", flexDirection: "column", justifyContent: "space-between", zIndex: 1 }}>
            <div style={{ fontFamily: MONO, fontSize: 13, letterSpacing: "0.2em", textTransform: "uppercase", opacity: 0.55 }}>
              Identity artwork
            </div>
            <div>
              <div style={{ fontSize: 56, fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 0.92 }}>
                {data.archetype.title}
              </div>
              <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 22, marginTop: 12, maxWidth: 480 }}>
                {data.narrative.identityNarrative || data.archetype.tagline}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
                {beats.map((b) => (
                  <span key={b} style={{ border: "1px solid rgba(12,11,9,0.35)", padding: "5px 10px", fontFamily: MONO, fontSize: 12 }}>
                    {b}
                  </span>
                ))}
              </div>
            </div>
            <div style={{ fontFamily: MONO, fontSize: 13, opacity: 0.55, borderTop: "1px solid rgba(12,11,9,0.2)", paddingTop: 12 }}>
              {editorialFooter(data.profile.login, data.year)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...shellStyle(width, height, visual.accent, "#e7dcc8", INK, 0), gap: 0 }}>
      <GrainOverlay color="rgba(12,11,9,0.12)" />
      <div style={{ height: archH, flexShrink: 0, overflow: "hidden", position: "relative" }}>
        {plate}
        <div
          style={{
            position: "absolute",
            inset: 12,
            border: "1px solid rgba(201,162,39,0.55)",
            pointerEvents: "none",
          }}
        />
      </div>
      <div
        style={{
          flex: 1,
          padding: pad,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: story ? 18 : 14,
          textAlign: "left",
          zIndex: 1,
          minHeight: 0,
        }}
      >
        <div style={{ fontFamily: MONO, fontSize: story ? 16 : 13, letterSpacing: "0.2em", textTransform: "uppercase", opacity: 0.5 }}>
          Identity artwork · {data.year}
        </div>
        <div>
          <div style={{ fontSize: story ? 64 : 48, fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 0.92 }}>
            {data.archetype.title}
          </div>
          <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: story ? 28 : 20, marginTop: 14, lineHeight: 1.35, maxWidth: 860 }}>
            {data.narrative.identityNarrative || data.archetype.tagline}
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {beats.map((b) => (
            <span key={b} style={{ border: "1px solid rgba(12,11,9,0.3)", padding: "6px 12px", fontFamily: MONO, fontSize: story ? 14 : 12 }}>
              {b}
            </span>
          ))}
        </div>
        <div style={{ fontFamily: MONO, fontSize: 13, opacity: 0.5, borderTop: "1px solid rgba(12,11,9,0.18)", paddingTop: 12 }}>
          {editorialFooter(data.profile.login, data.year)}
        </div>
      </div>
    </div>
  );
}

function DiscoveryCard({
  data,
  format,
  total,
}: {
  data: WrapData;
  format: ShareFormat;
  total: number | null;
}) {
  const { width, height } = SHARE_SIZES[format];
  const story = format === "story";
  const wide = format === "landscape";
  const pad = wide ? 0 : story ? 56 : 48;
  const peak = data.narrative.peakWeek;
  const lead = data.narrative.posterHighlights[0];
  const isPeak =
    Boolean(peak) &&
    (lead?.label.toLowerCase().includes("peak") ||
      lead?.label.toLowerCase().includes("week") ||
      !lead);
  const hero = isPeak
    ? String(peak!.count)
    : (lead?.value ?? (total != null ? formatNumber(total) : "—"));
  const title = isPeak ? "Peak week" : (lead?.label ?? "Signature discovery");
  const support = isPeak
    ? `${peak!.start} → ${peak!.end}${
        peak!.drivingRepos[0]
          ? ` · ${peak!.drivingRepos
              .map((r) => r.name)
              .slice(0, 2)
              .join(", ")}`
          : ""
      }`
    : (lead?.detail ?? data.archetype.tagline);
  const block = isPeak ? VERMILION : ACID;
  const inkSide = INK;
  const onBlock = INK;
  const onInk = BONE;

  if (wide) {
    const leftW = Math.round(width * 0.42);
    const langs = data.languages.slice(0, 4);
    const secondary =
      total != null
        ? `${formatNumber(total)} contributions`
        : data.archetype.tagline;
    return (
      <div
        style={{
          position: "relative",
          width,
          height,
          display: "grid",
          gridTemplateColumns: `${leftW}px 1fr`,
          overflow: "hidden",
          fontFamily: DISPLAY,
          border: `1px solid ${block}`,
          boxSizing: "border-box",
        }}
      >
        <GrainOverlay color="rgba(12,11,9,0.1)" />
        <div
          style={{
            background: block,
            color: onBlock,
            padding: "40px 36px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            zIndex: 1,
          }}
        >
          <div style={{ fontFamily: MONO, fontSize: 13, letterSpacing: "0.16em", textTransform: "uppercase", opacity: 0.7 }}>
            Signature discovery
          </div>
          <div
            style={{
              fontSize: fit(hero, leftW - 72, 150, 0.5),
              fontWeight: 800,
              lineHeight: 0.85,
              letterSpacing: "-0.06em",
            }}
          >
            {hero}
          </div>
          <div style={{ fontFamily: MONO, fontSize: 13, letterSpacing: "0.08em" }}>
            {editorialFooter(data.profile.login, data.year)}
          </div>
        </div>
        <div
          style={{
            background: inkSide,
            color: onInk,
            padding: "36px 44px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 14,
            zIndex: 1,
          }}
        >
          <div>
            <div style={{ fontFamily: MONO, fontSize: 14, letterSpacing: "0.2em", textTransform: "uppercase", color: block }}>
              {title}
            </div>
            <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 28, lineHeight: 1.25, marginTop: 14 }}>
              {support}
            </div>
          </div>
          <div style={{ fontSize: 42, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1 }}>
            {secondary}
          </div>
          {isPeak && peak?.drivingRepos.length ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {peak.drivingRepos.slice(0, 3).map((repo) => (
                <span
                  key={repo.fullName}
                  style={{
                    border: `1px solid ${block}`,
                    padding: "8px 12px",
                    fontFamily: MONO,
                    fontSize: 12,
                    textTransform: "uppercase",
                    color: block,
                  }}
                >
                  {repo.name}
                </span>
              ))}
            </div>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {langs.map((lang) => (
                <span
                  key={lang.name}
                  style={{
                    border: `1px solid ${languageColor(lang.name, lang.color)}`,
                    padding: "8px 12px",
                    fontFamily: MONO,
                    fontSize: 12,
                  }}
                >
                  {lang.name}
                </span>
              ))}
            </div>
          )}
          <div
            style={{
              fontFamily: MONO,
              fontSize: 13,
              opacity: 0.5,
              borderTop: "1px solid rgba(243,238,228,0.2)",
              paddingTop: 12,
              letterSpacing: "0.06em",
            }}
          >
            {data.archetype.title} · {data.year}
          </div>
        </div>
      </div>
    );
  }

  const bg = isPeak ? VERMILION : INK;
  const fg = isPeak ? INK : BONE;
  const accent = isPeak ? INK : ACID;

  return (
    <div
      style={{
        ...shellStyle(width, height, accent, bg, fg, pad || 48),
        gap: story ? 22 : 18,
        justifyContent: "space-between",
      }}
    >
      <GrainOverlay color={isPeak ? "rgba(12,11,9,0.1)" : "rgba(243,238,228,0.12)"} />
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontFamily: MONO,
          fontSize: 15,
          letterSpacing: "0.16em",
          textTransform: "uppercase",
          opacity: 0.7,
          zIndex: 1,
        }}
      >
        <span>Signature discovery</span>
        <span>{data.year}</span>
      </div>
      <div style={{ zIndex: 1 }}>
        <div style={{ fontFamily: MONO, fontSize: story ? 18 : 16, letterSpacing: "0.2em", textTransform: "uppercase" }}>
          {title}
        </div>
        <div
          style={{
            fontSize: fit(hero, width - 96, story ? 220 : 180, 0.55),
            fontWeight: 800,
            lineHeight: 0.88,
            letterSpacing: "-0.06em",
            color: accent,
            marginTop: 12,
          }}
        >
          {hero}
        </div>
      </div>
      <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: story ? 32 : 24, zIndex: 1 }}>{support}</div>
      {isPeak && peak?.drivingRepos.length ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, zIndex: 1 }}>
          {peak.drivingRepos.slice(0, 3).map((repo) => (
            <span
              key={repo.fullName}
              style={{
                border: `1px solid ${fg}`,
                padding: "8px 12px",
                fontFamily: MONO,
                fontSize: 15,
                textTransform: "uppercase",
              }}
            >
              {repo.name}
            </span>
          ))}
        </div>
      ) : null}
      <div
        style={{
          fontFamily: MONO,
          fontSize: 13,
          opacity: 0.55,
          borderTop: `1px solid ${isPeak ? "rgba(12,11,9,0.25)" : "rgba(243,238,228,0.2)"}`,
          paddingTop: 12,
          zIndex: 1,
        }}
      >
        {editorialFooter(data.profile.login, data.year)}
      </div>
    </div>
  );
}

function AchievementCard({
  data,
  format,
  achievement,
  visual,
}: {
  data: WrapData;
  format: ShareFormat;
  achievement: WrapData["achievements"][number] | null;
  visual: ReturnType<typeof archetypeVisual>;
}) {
  const { width, height } = SHARE_SIZES[format];
  const story = format === "story";
  const wide = format === "landscape";
  const pad = wide ? 40 : story ? 56 : 48;
  const artH = wide ? height - pad * 2 : story ? Math.round(height * 0.48) : Math.round(height * 0.42);
  const artW = wide ? 280 : width - pad * 2;

  if (!achievement) {
    return (
      <div style={shellStyle(width, height, visual.accent, INK, BONE, pad)}>
        <GrainOverlay />
        <div style={{ fontSize: 32, fontWeight: 800, zIndex: 1 }}>No collectibles yet</div>
        <div style={{ fontFamily: MONO, fontSize: 13, opacity: 0.55, zIndex: 1 }}>
          {editorialFooter(data.profile.login, data.year)}
        </div>
      </div>
    );
  }

  const art = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={collectibleArtworkSrc(achievement.id)}
      alt=""
      crossOrigin="anonymous"
      width={artW}
      height={artH}
      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
    />
  );

  return (
    <div
      style={{
        ...shellStyle(width, height, "#c9a227", INK, BONE, pad),
        alignItems: wide ? "stretch" : "stretch",
        textAlign: "left",
      }}
    >
      <GrainOverlay />
      {wide ? (
        <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 28, flex: 1, alignItems: "center", zIndex: 1 }}>
          <div style={{ height: artH, overflow: "hidden", border: "1px solid rgba(201,162,39,0.55)" }}>{art}</div>
          <div>
            <div style={{ fontFamily: MONO, fontSize: 14, letterSpacing: "0.18em", textTransform: "uppercase", color: "#e8c547" }}>
              Collectible card
            </div>
            <div style={{ fontSize: 48, fontWeight: 800, marginTop: 8, letterSpacing: "-0.04em" }}>{achievement.title}</div>
            <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 22, marginTop: 10 }}>{achievement.description}</div>
            <div style={{ fontFamily: MONO, fontSize: 14, marginTop: 14, opacity: 0.65 }}>{achievement.evidence}</div>
            <div style={{ fontFamily: MONO, fontSize: 13, opacity: 0.5, marginTop: 20, borderTop: "1px solid rgba(243,238,228,0.2)", paddingTop: 12 }}>
              {editorialFooter(data.profile.login, data.year)}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div
            style={{
              fontFamily: MONO,
              fontSize: story ? 16 : 13,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "#e8c547",
              zIndex: 1,
            }}
          >
            Collectible card
          </div>
          <div style={{ height: artH, overflow: "hidden", border: "1px solid rgba(201,162,39,0.55)", zIndex: 1 }}>
            {art}
          </div>
          <div style={{ fontSize: story ? 48 : 36, fontWeight: 800, letterSpacing: "-0.04em", zIndex: 1 }}>
            {achievement.title}
          </div>
          <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: story ? 26 : 18, maxWidth: 820, zIndex: 1 }}>
            {achievement.description}
          </div>
          <div style={{ fontFamily: MONO, fontSize: 14, opacity: 0.65, zIndex: 1 }}>{achievement.evidence}</div>
          <div
            style={{
              fontFamily: MONO,
              fontSize: 13,
              opacity: 0.5,
              borderTop: "1px solid rgba(243,238,228,0.2)",
              paddingTop: 12,
              width: "100%",
              zIndex: 1,
            }}
          >
            {editorialFooter(data.profile.login, data.year)}
          </div>
        </>
      )}
    </div>
  );
}

/** Verified total used by every share artifact — mirrors WrapReportSnapshot. */
export function shareVerifiedTotal(data: WrapData): number | null {
  return buildWrapReportSnapshot(data).verifiedContributionTotal ?? wrapContributionTotal(data);
}
