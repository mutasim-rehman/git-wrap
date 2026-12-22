"use client";

import { useId } from "react";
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
  // Positive viewBox + translate — avoids html-to-image clipping negative origins.
  // Layout box includes pad so shell overflow:hidden cannot shave the rim.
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
  border = 10,
): React.CSSProperties {
  return {
    width,
    height,
    boxSizing: "border-box",
    background,
    color,
    overflow: "hidden",
    fontFamily: DISPLAY,
    padding: pad,
    border: `${border}px solid ${accent}`,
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
  const pad = wide ? 36 : story ? 52 : 48;
  // Crest draw size MUST match layer geometry (mismatch previously clipped right/bottom).
  // EmblemSvg adds ~10% pad around the disc; keep the layout slot large enough.
  const crestSize = wide ? 152 : story ? 240 : 196;
  const crestPad = Math.max(12, Math.ceil(crestSize * 0.1));
  const crestBox = crestSize + crestPad * 2;
  const layers = emblemLayers(data, crestSize);
  const lead = data.narrative.posterHighlights[0];
  const langs = data.languages.slice(0, wide ? 3 : story ? 5 : 4);
  const projects = (data.narrative.openSource?.highlightNames ?? []).slice(0, 4);

  if (wide) {
    return (
      <div style={shellStyle(width, height, visual.accent, INK, BONE, pad, 8)}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 28, fontWeight: 800 }}>GitWrap {data.year}</span>
          <span style={{ fontFamily: MONO, fontSize: 16, color: visual.accent }}>
            @{truncateLabel(data.profile.login, 22)}
          </span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: `1fr ${crestBox}px`, gap: 28, flex: 1, minHeight: 0 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, justifyContent: "center" }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: visual.accent }}>{data.archetype.title}</div>
            <div style={{ fontSize: fit(lead?.value ?? String(total ?? ""), 520, 88, 0.65), fontWeight: 800, lineHeight: 0.9, color: ACID }}>
              {lead?.value ?? (total != null ? formatNumber(total) : data.archetype.title)}
            </div>
            <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 20, opacity: 0.9 }}>
              {lead?.detail ?? data.archetype.tagline}
            </div>
            {tapestryStrip(data, 520, 28)}
            <div style={{ fontFamily: MONO, fontSize: 13, opacity: 0.7 }}>
              {total != null ? `${formatNumber(total)} verified · ` : ""}
              {projects.slice(0, 3).join(" · ")}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: crestBox,
              height: crestBox,
              flexShrink: 0,
              overflow: "visible",
            }}
          >
            <EmblemSvg layers={layers} size={crestSize} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...shellStyle(width, height, visual.accent, INK, BONE, pad), gap: story ? 22 : 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontSize: story ? 36 : 30, fontWeight: 800 }}>GitWrap</span>
        <span style={{ fontFamily: MONO, fontSize: story ? 24 : 20, color: visual.accent }}>{data.year}</span>
      </div>
      <div style={{ display: "flex", gap: 20, alignItems: "center", overflow: "visible" }}>
        <div style={{ width: crestBox, height: crestBox, flexShrink: 0, overflow: "visible" }}>
          <EmblemSvg layers={layers} size={crestSize} />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontFamily: MONO, fontSize: 14, letterSpacing: "0.16em", textTransform: "uppercase", opacity: 0.65 }}>
            @{truncateLabel(data.profile.login, 26)}
          </div>
          <div style={{ fontSize: story ? 42 : 34, fontWeight: 800, letterSpacing: "-0.04em" }}>
            {data.archetype.title}
          </div>
          <div style={{ marginTop: 8, fontFamily: SERIF, fontStyle: "italic", fontSize: story ? 26 : 20, lineHeight: 1.3 }}>
            {data.archetype.tagline}
          </div>
        </div>
      </div>
      <div>
        <div style={{ fontFamily: MONO, fontSize: 14, letterSpacing: "0.14em", textTransform: "uppercase", opacity: 0.6 }}>
          {lead?.label ?? "Verified year"}
        </div>
        <div style={{ fontSize: story ? 120 : 88, fontWeight: 800, lineHeight: 0.9, color: visual.accent, letterSpacing: "-0.05em" }}>
          {lead?.value ?? (total != null ? formatNumber(total) : "—")}
        </div>
        <div style={{ fontFamily: MONO, fontSize: 16, opacity: 0.7, marginTop: 6 }}>
          {lead?.detail ?? (total != null ? "verified contributions" : "")}
        </div>
      </div>
      {tapestryStrip(data, width - pad * 2 - 20, story ? 36 : 28)}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        {langs.map((lang) => (
          <span
            key={lang.name}
            style={{
              border: `1px solid ${languageColor(lang.name, lang.color)}`,
              padding: "6px 10px",
              fontFamily: MONO,
              fontSize: 14,
            }}
          >
            {lang.name}
          </span>
        ))}
        {projects.slice(0, 3).map((p) => (
          <span key={p} style={{ border: "1px solid rgba(243,238,228,0.25)", padding: "6px 10px", fontFamily: MONO, fontSize: 14 }}>
            {truncateLabel(p.includes("/") ? (p.split("/").pop() ?? p) : p, 22)}
          </span>
        ))}
      </div>
      <div style={{ fontFamily: MONO, fontSize: 13, opacity: 0.55, borderTop: "1px solid rgba(243,238,228,0.2)", paddingTop: 12 }}>
        gitwrap · snapshot {total != null ? formatNumber(total) : "—"} verified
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
  const pad = wide ? 32 : story ? 56 : 48;
  const glyph = wide ? 188 : story ? 460 : 380;
  const layers = emblemLayers(data, glyph);
  const beats = (data.narrative.chapters.find((c) => c.id === "identity")?.beats ?? data.archetype.signals.map((s) => s.label)).slice(0, 4);
  const glyphPad = Math.max(12, Math.ceil(glyph * 0.1));
  const glyphBox = glyph + glyphPad * 2;

  if (wide) {
    return (
      <div style={shellStyle(width, height, visual.accent, "#e7dcc8", INK, pad, 8)}>
        <div style={{ display: "grid", gridTemplateColumns: `${glyphBox}px 1fr`, gap: 28, flex: 1, alignItems: "center" }}>
          <EmblemSvg layers={layers} size={glyph} />
          <div>
            <div style={{ fontFamily: MONO, fontSize: 14, letterSpacing: "0.2em", textTransform: "uppercase", opacity: 0.6 }}>
              Collectible crest · @{truncateLabel(data.profile.login, 24)}
            </div>
            <div style={{ fontSize: 56, fontWeight: 800, letterSpacing: "-0.05em", marginTop: 8 }}>
              {data.archetype.title}
            </div>
            <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 22, marginTop: 10, maxWidth: 520 }}>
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
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        ...shellStyle(width, height, visual.accent, "#e7dcc8", INK, pad),
        alignItems: "center",
        textAlign: "center",
        gap: story ? 28 : 18,
      }}
    >
      <div style={{ fontFamily: MONO, fontSize: story ? 18 : 14, letterSpacing: "0.22em", textTransform: "uppercase", opacity: 0.55 }}>
        GitWrap · {data.year} · Collectible
      </div>
      <EmblemSvg layers={layers} size={glyph} />
      <div style={{ fontSize: story ? 64 : 48, fontWeight: 800, letterSpacing: "-0.05em" }}>
        {data.archetype.title}
      </div>
      <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: story ? 28 : 20, maxWidth: story ? 820 : 780, lineHeight: 1.35 }}>
        {data.narrative.identityNarrative || data.archetype.tagline}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
        {beats.map((b) => (
          <span key={b} style={{ border: "1px solid rgba(12,11,9,0.3)", padding: "6px 12px", fontFamily: MONO, fontSize: story ? 14 : 12 }}>
            {b}
          </span>
        ))}
      </div>
      <div style={{ fontFamily: MONO, fontSize: 13, opacity: 0.5 }}>
        @{truncateLabel(data.profile.login, 28)}
        {total != null ? ` · ${formatNumber(total)} verified` : ""}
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
  const onBlock = isPeak ? INK : INK;
  const onInk = BONE;

  // Landscape: vivid split color-block (hero panel + detail panel).
  if (wide) {
    const leftW = Math.round(width * 0.42);
    return (
      <div
        style={{
          width,
          height,
          display: "grid",
          gridTemplateColumns: `${leftW}px 1fr`,
          overflow: "hidden",
          fontFamily: DISPLAY,
          border: `8px solid ${block}`,
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            background: block,
            color: onBlock,
            padding: "36px 32px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              fontFamily: MONO,
              fontSize: 13,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              opacity: 0.75,
            }}
          >
            GitWrap · {data.year}
          </div>
          <div
            style={{
              fontSize: fit(hero, leftW - 64, 150, 0.5),
              fontWeight: 800,
              lineHeight: 0.85,
              letterSpacing: "-0.06em",
            }}
          >
            {hero}
          </div>
          <div
            style={{
              fontFamily: MONO,
              fontSize: 13,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
            }}
          >
            @{truncateLabel(data.profile.login, 28)}
          </div>
        </div>
        <div
          style={{
            background: inkSide,
            color: onInk,
            padding: "36px 40px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 16,
          }}
        >
          <div
            style={{
              fontFamily: MONO,
              fontSize: 14,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: block,
            }}
          >
            {title}
          </div>
          <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 26, lineHeight: 1.25 }}>
            {support}
          </div>
          {isPeak && peak?.drivingRepos.length ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {peak.drivingRepos.slice(0, 3).map((repo) => (
                <span
                  key={repo.fullName}
                  style={{
                    border: `2px solid ${block}`,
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
          ) : null}
          <div style={{ fontFamily: MONO, fontSize: 13, opacity: 0.55, marginTop: 8 }}>
            Snapshot total {total != null ? formatNumber(total) : "—"} · verified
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
        ...shellStyle(width, height, accent, bg, fg, pad || 48, 12),
        gap: story ? 22 : 18,
        justifyContent: "space-between",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontFamily: MONO,
          fontSize: 16,
          letterSpacing: "0.16em",
          textTransform: "uppercase",
          opacity: 0.7,
        }}
      >
        <span>GitWrap · @{truncateLabel(data.profile.login, 24)}</span>
        <span>{data.year}</span>
      </div>
      <div>
        <div
          style={{
            fontFamily: MONO,
            fontSize: story ? 18 : 16,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
          }}
        >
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
      <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: story ? 32 : 24 }}>
        {support}
      </div>
      {isPeak && peak?.drivingRepos.length ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {peak.drivingRepos.slice(0, 3).map((repo) => (
            <span
              key={repo.fullName}
              style={{
                border: `2px solid ${fg}`,
                padding: "8px 12px",
                fontFamily: MONO,
                fontSize: 15,
                textTransform: "uppercase",
              }}
            >
              {repo.name} · {repo.reason}
            </span>
          ))}
        </div>
      ) : null}
      <div style={{ fontFamily: MONO, fontSize: 13, opacity: 0.6 }}>
        Snapshot total {total != null ? formatNumber(total) : "—"} · verified GitHub data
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
  const pad = wide ? 36 : story ? 56 : 48;
  const size = wide ? 180 : story ? 360 : 280;

  if (!achievement) {
    return (
      <div style={shellStyle(width, height, visual.accent, INK, BONE, pad)}>
        <div style={{ fontSize: 32, fontWeight: 800 }}>No collectibles yet</div>
        <div style={{ fontFamily: SERIF, fontStyle: "italic" }}>@{truncateLabel(data.profile.login, 28)} · {data.year}</div>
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
      {wide ? (
        <div style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: 28, flex: 1, alignItems: "center" }}>
          <AchievementPatchSvg id={achievement.id} size={size} />
          <div>
            <div style={{ fontFamily: MONO, fontSize: 14, letterSpacing: "0.18em", textTransform: "uppercase", color: "#e8c547" }}>
              Collectible patch
            </div>
            <div style={{ fontSize: 48, fontWeight: 800, marginTop: 8 }}>{achievement.title}</div>
            <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 22, marginTop: 10 }}>{achievement.description}</div>
            <div style={{ fontFamily: MONO, fontSize: 14, marginTop: 14, opacity: 0.7 }}>{achievement.evidence}</div>
          </div>
        </div>
      ) : (
        <>
          <div style={{ fontFamily: MONO, fontSize: story ? 18 : 14, letterSpacing: "0.2em", textTransform: "uppercase", color: "#e8c547" }}>
            GitWrap collectible · @{truncateLabel(data.profile.login, 28)}
          </div>
          <AchievementPatchSvg id={achievement.id} size={size} />
          <div style={{ fontSize: story ? 56 : 40, fontWeight: 800 }}>{achievement.title}</div>
          <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: story ? 28 : 20, maxWidth: 820 }}>
            {achievement.description}
          </div>
          <div style={{ fontFamily: MONO, fontSize: 15, opacity: 0.65 }}>{achievement.evidence}</div>
        </>
      )}
    </div>
  );
}

/** Verified total used by every share artifact — mirrors WrapReportSnapshot. */
export function shareVerifiedTotal(data: WrapData): number | null {
  return buildWrapReportSnapshot(data).verifiedContributionTotal ?? wrapContributionTotal(data);
}
