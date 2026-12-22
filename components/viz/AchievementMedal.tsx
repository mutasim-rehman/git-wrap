"use client";

import { achievementEmblem } from "@/lib/visual/achievementEmblems";

/**
 * Tactile embroidered-style collectible patch — stitched border ring,
 * cloth-like fill, bespoke geometric emblem per achievement.
 */
export function AchievementMedal({
  id,
  title,
  size = 88,
}: {
  id: string;
  title: string;
  size?: number;
}) {
  const emblem = achievementEmblem(id);
  const hex = emblem.shape === "hex";

  return (
    <svg
      width={size}
      height={size}
      viewBox={emblem.viewBox}
      className="max-w-full shrink-0 drop-shadow-[0_6px_14px_rgba(0,0,0,0.35)]"
      role="img"
      aria-label={`${title} collectible patch`}
    >
      <defs>
        <radialGradient id={`patch-grain-${id}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#1c1a16" />
          <stop offset="55%" stopColor="#0c0b09" />
          <stop offset="100%" stopColor="#050504" />
        </radialGradient>
      </defs>

      {hex ? (
        <polygon
          points="48,4 86,26 86,70 48,92 10,70 10,26"
          fill={`url(#patch-grain-${id})`}
          stroke="#e8c547"
          strokeWidth="3"
        />
      ) : (
        <circle cx="48" cy="48" r="46" fill={`url(#patch-grain-${id})`} />
      )}

      {/* Stitched ring */}
      {hex ? (
        <polygon
          points="48,10 80,28 80,68 48,86 16,68 16,28"
          fill="none"
          stroke="#f3eee4"
          strokeWidth="1.6"
          strokeDasharray="3 3.5"
          opacity="0.75"
        />
      ) : (
        <>
          <circle
            cx="48"
            cy="48"
            r="42"
            fill="none"
            stroke="#f3eee4"
            strokeWidth="2.4"
            opacity="0.85"
          />
          <circle
            cx="48"
            cy="48"
            r="38"
            fill="none"
            stroke="#e8c547"
            strokeWidth="1.2"
            strokeDasharray="2.5 3"
            opacity="0.7"
          />
        </>
      )}

      {emblem.rings?.map((ring, index) => (
        <circle
          key={`r-${index}`}
          cx={ring.cx}
          cy={ring.cy}
          r={ring.r}
          fill="none"
          stroke={ring.stroke}
          strokeWidth={ring.strokeWidth}
          opacity={ring.opacity ?? 1}
        />
      ))}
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
