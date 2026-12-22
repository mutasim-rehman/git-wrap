"use client";

import { achievementEmblem } from "@/lib/visual/achievementEmblems";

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
  return (
    <svg
      width={size}
      height={size}
      viewBox={emblem.viewBox}
      className="max-w-full shrink-0"
      role="img"
      aria-label={`${title} emblem`}
    >
      <circle cx="48" cy="48" r="46" fill="#0c0b09" />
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
