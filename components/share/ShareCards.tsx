"use client";

import { useId, type CSSProperties } from "react";
import { formatNumber, truncateLabel } from "@/lib/format";
import type { WrapData } from "@/lib/types";
import { languageColor } from "@/lib/wrap/languages";
import { wrapContributionTotal } from "@/lib/wrap/totals";
import { buildWrapReportSnapshot, publicShareRepos } from "@/lib/wrap/snapshot";
import { archetypeVisual, ACID, BONE, INK, VERMILION } from "@/lib/visual/archetypeTheme";
import { buildDeveloperEmblem, type EmblemLayer } from "@/lib/visual/developerEmblem";
import { achievementEmblem } from "@/lib/visual/achievementEmblems";
import {
  SHARE_SIZES,
  type ShareArtifact,
  type ShareFormat,
} from "@/lib/share/types";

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

/** Static flow-field ribbon band for export posters (html-to-image safe). */
function FlowRibbonBand({
  width,
  height,
  accent,
  seed,
}: {
  width: number;
  height: number;
  accent: string;
  seed: string;
}) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const ribbons = Array.from({ length: 7 }, (_, i) => {
    const y0 = height * (0.12 + ((h + i * 17) % 70) / 100);
    const amp = height * (0.08 + ((h >> i) % 5) * 0.02);
    const mid = width * (0.35 + ((h + i * 9) % 40) / 100);
    return {
      d: `M -20 ${y0} C ${mid * 0.4} ${y0 - amp}, ${mid} ${y0 + amp}, ${width + 20} ${y0 - amp * 0.4}`,
      stroke: i % 3 === 0 ? accent : i % 3 === 1 ? BONE : "rgba(243,238,228,0.35)",
      width: 6 + (i % 4) * 4,
      opacity: 0.35 + (i % 3) * 0.12,
    };
  });
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: "block" }}
      aria-hidden
    >
      <rect width={width} height={height} fill={INK} />
      {ribbons.map((r, i) => (
        <path
          key={i}
          d={r.d}
          fill="none"
          stroke={r.stroke}
          strokeWidth={r.width}
          strokeLinecap="round"
          opacity={r.opacity}
        />
      ))}
    </svg>
  );
}

/** Architectural facade for identity posters. */
function ArchitectureBand({
  width,
  height,
  accent,
  secondary,
}: {
  width: number;
  height: number;
  accent: string;
  secondary: string;
}) {
  const cols = 5;
  const gap = 10;
  const colW = (width - gap * (cols + 1)) / cols;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <rect width={width} height={height} fill="#e7dcc8" />
      {Array.from({ length: cols }, (_, i) => {
        const x = gap + i * (colW + gap);
        const h = height * (0.45 + ((i * 17) % 40) / 100);
        const y = height - h - 24;
        return (
          <g key={i}>
            <rect x={x} y={y} width={colW} height={h} fill={INK} opacity={0.9} />
            <rect x={x} y={y} width={colW} height={6} fill={i % 2 ? accent : secondary} />
            {Array.from({ length: 4 }, (_, r) => (
              <rect
                key={r}
                x={x + colW * 0.18}
                y={y + 18 + r * (h / 5)}
                width={colW * 0.64}
                height={Math.max(4, h / 14)}
                fill={BONE}
                opacity={0.2}
              />
            ))}
          </g>
        );
      })}
      <line x1={24} y1={height - 16} x2={width - 24} y2={height - 16} stroke={INK} strokeWidth={1} />
    </svg>
  );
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

function AchievementPatchSvg({ id, size }: { id: string; size: number }) {
  const emblem = achievementEmblem(id);
  const hex = emblem.shape === "hex";
  return (
    <svg width={size} height={size} viewBox={emblem.viewBox} aria-hidden>
      {hex ? (
        <polygon points="48,4 86,26 86,70 48,92 10,70 10,26" fill="#0c0b09" stroke="#e8c547" strokeWidth="3" />
      ) : (
        <circle cx="48" cy="48" r="46" fill="#0c0b09" />
      )}
      <circle cx="48" cy="48" r="40" fill="none" stroke="#f3eee4" strokeWidth="2" strokeDasharray="3 3" opacity="0.7" />
      {emblem.paths.map((path, index) => (
        <path
          key={index}
          d={path.d}
          fill={path.fill ?? "none"}
          stroke={path.stroke}
          strokeWidth={path.strokeWidth}
          opacity={path.opacity ?? 1}
        />
      ))}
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
            <FlowRibbonBand
              width={Math.round(width * 0.48)}
              height={height}
              accent={visual.accent}
              seed={`${data.profile.login}-${data.year}-wide`}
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
        <FlowRibbonBand
          width={width}
          height={ribbonH}
          accent={visual.accent}
          seed={`${data.profile.login}-${data.year}`}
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
  const archH = wide ? height : story ? Math.round(height * 0.42) : Math.round(height * 0.38);
  const beats = (
    data.narrative.chapters.find((c) => c.id === "identity")?.beats ??
    data.archetype.signals.map((s) => s.label)
  ).slice(0, 4);
  void total;

  if (wide) {
    return (
      <div style={shellStyle(width, height, visual.accent, "#e7dcc8", INK, 0)}>
        <GrainOverlay color="rgba(12,11,9,0.14)" />
        <div style={{ display: "grid", gridTemplateColumns: "0.95fr 1.05fr", height: "100%" }}>
          <ArchitectureBand width={Math.round(width * 0.45)} height={height} accent={visual.accent} secondary={visual.secondary} />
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
      <div style={{ height: archH, flexShrink: 0, overflow: "hidden" }}>
        <ArchitectureBand width={width} height={archH} accent={visual.accent} secondary={visual.secondary} />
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
  const size = wide ? 180 : story ? 340 : 260;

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

  return (
    <div
      style={{
        ...shellStyle(width, height, "#e8c547", INK, BONE, pad),
        alignItems: wide ? "stretch" : "center",
        textAlign: wide ? "left" : "center",
      }}
    >
      <GrainOverlay />
      {wide ? (
        <div style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: 28, flex: 1, alignItems: "center", zIndex: 1 }}>
          <AchievementPatchSvg id={achievement.id} size={size} />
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
          <div style={{ zIndex: 1 }}>
            <AchievementPatchSvg id={achievement.id} size={size} />
          </div>
          <div style={{ fontSize: story ? 56 : 40, fontWeight: 800, letterSpacing: "-0.04em", zIndex: 1 }}>
            {achievement.title}
          </div>
          <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: story ? 28 : 20, maxWidth: 820, zIndex: 1 }}>
            {achievement.description}
          </div>
          <div style={{ fontFamily: MONO, fontSize: 15, opacity: 0.65, zIndex: 1 }}>{achievement.evidence}</div>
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
