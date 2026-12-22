"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { WrapData } from "@/lib/types";
import { archetypeVisual, ACID, BONE, COBALT, INK } from "@/lib/visual/archetypeTheme";
import { buildDeveloperEmblem } from "@/lib/visual/developerEmblem";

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
  const layers = useMemo(
    () =>
      buildDeveloperEmblem({
        size,
        seed: `${data.profile.login}-${data.year}`,
        axes: data.intelligence.fingerprint.axes,
        ink: INK,
        bone: BONE,
        accent: visual.accent || ACID,
        secondary: visual.secondary || COBALT,
      }),
    [data.profile.login, data.year, data.intelligence.fingerprint.axes, visual.accent, visual.secondary, size],
  );

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={`max-w-full ${className}`}
      role="img"
      aria-label={`${data.archetype.title} developer emblem for ${data.profile.login}`}
      initial={reduceMotion ? false : { rotate: -8, opacity: 0.6 }}
      animate={reduceMotion ? undefined : { rotate: 0, opacity: 1 }}
      transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
    >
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
        return (
          <path
            key={index}
            d={layer.d}
            fill={layer.fill ?? "none"}
            stroke={layer.stroke}
            strokeWidth={layer.strokeWidth}
            opacity={layer.opacity ?? 1}
            fillRule={layer.fillRule}
          />
        );
      })}
    </motion.svg>
  );
}
