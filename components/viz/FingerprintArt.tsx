"use client";

import type { FingerprintAxis } from "@/lib/intelligence/types";
import {
  artAriaLabel,
  buildFingerprintArt,
  type ArtLayer,
} from "@/lib/visual/fingerprintArt";
import type { VisualMotif } from "@/lib/visual/archetypeTheme";
import { ACID, BONE, INK, VERMILION } from "@/lib/visual/archetypeTheme";

function Layer({ layer }: { layer: ArtLayer }) {
  switch (layer.kind) {
    case "rect":
      return (
        <rect
          x={layer.x}
          y={layer.y}
          width={layer.w}
          height={layer.h}
          fill={layer.fill}
          opacity={layer.opacity ?? 1}
          transform={
            layer.rotate
              ? `rotate(${layer.rotate} ${layer.x + layer.w / 2} ${layer.y + layer.h / 2})`
              : undefined
          }
        />
      );
    case "circle":
      return (
        <circle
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
          d={layer.d}
          fill={layer.fill ?? "none"}
          stroke={layer.stroke}
          strokeWidth={layer.strokeWidth}
          opacity={layer.opacity ?? 1}
        />
      );
  }
}

export function FingerprintArt({
  axes,
  seed,
  motif,
  accent = ACID,
  secondary = VERMILION,
  ink = INK,
  bone = BONE,
  size = 360,
  className,
  archetypeTitle = "developer",
}: {
  axes: Record<FingerprintAxis, number>;
  seed: string;
  motif: VisualMotif;
  accent?: string;
  secondary?: string;
  ink?: string;
  bone?: string;
  size?: number;
  className?: string;
  archetypeTitle?: string;
}) {
  const layers = buildFingerprintArt({
    size,
    seed,
    axes,
    accent,
    secondary,
    ink,
    bone,
    motif,
  });

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className={className}
      role="img"
      aria-label={artAriaLabel(axes, archetypeTitle)}
    >
      {layers.map((layer, index) => (
        <Layer key={index} layer={layer} />
      ))}
    </svg>
  );
}
