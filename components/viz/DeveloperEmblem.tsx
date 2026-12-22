"use client";

import { useId, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { WrapData } from "@/lib/types";
import { archetypeVisual, ACID, BONE, COBALT, INK } from "@/lib/visual/archetypeTheme";
import { buildDeveloperEmblem, type EmblemLayer } from "@/lib/visual/developerEmblem";

export function DeveloperEmblem({
  data,
  size = 320,
  className = "",
}: {
  data: WrapData;
  size?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const visual = archetypeVisual(data.archetype.id);
  const layers = useMemo(() => {
    const activeWeeks =
      data.intelligence.rhythm.weeks.filter((week) => week.count > 0).length;
    const peak = data.intelligence.rhythm.weeks.reduce(
      (max, week) => Math.max(max, week.count),
      0,
    );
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
      ink: INK,
      bone: BONE,
      accent: visual.accent || ACID,
      secondary: visual.secondary || COBALT,
    });
  }, [data, visual.accent, visual.secondary, size]);

  const pad = Math.max(10, Math.ceil(size * 0.08));
  const box = size + pad * 2;
  return (
    <motion.svg
      width={box}
      height={box}
      viewBox={`0 0 ${box} ${box}`}
      className={`max-w-full drop-shadow-[0_12px_28px_rgba(0,0,0,0.35)] ${className}`}
      style={{ overflow: "visible" }}
      role="img"
      aria-label={`${data.archetype.title} collectible crest for ${data.profile.login}`}
      initial={reduceMotion ? false : { scale: 0.92, opacity: 0.65 }}
      animate={reduceMotion ? undefined : { scale: 1, opacity: 1 }}
      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
    >
      <g transform={`translate(${pad} ${pad})`}>
        <EmblemLayers layers={layers} size={size} />
      </g>
    </motion.svg>
  );
}

export function EmblemLayers({ layers, size = 320 }: { layers: EmblemLayer[]; size?: number }) {
  const uid = useId().replace(/:/g, "");
  const textPaths = layers.filter((layer) => layer.kind === "textPath");
  const clipId = `story-crest-art-clip-${uid}`;
  const artR = size * 0.36;
  return (
    <>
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
    </>
  );
}
