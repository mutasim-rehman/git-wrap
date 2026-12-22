"use client";

import { useReducedMotion } from "framer-motion";
import { achievementEmblem } from "@/lib/visual/achievementEmblems";

export function CollectibleCard({
  id,
  title,
  description,
  evidence,
  index = 0,
  className = "",
}: {
  id: string;
  title: string;
  description: string;
  evidence?: string;
  index?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const emblem = achievementEmblem(id);
  const hex = emblem.shape === "hex";
  const edition = String(index + 1).padStart(2, "0");

  return (
    <article
      className={`group relative aspect-[3/4] w-[min(72vw,260px)] shrink-0 overflow-hidden rounded-sm sm:w-[240px] ${className}`}
      style={{
        background:
          "linear-gradient(145deg, #1a1915 0%, #0c0b09 42%, #171511 100%)",
        boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
        transition: reduceMotion ? undefined : "transform 280ms ease, box-shadow 280ms ease",
      }}
    >
      {/* Foil border */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          padding: 2,
          background:
            "linear-gradient(135deg, #e8c547 0%, #f3eee4 22%, #2457ff 48%, #d6ff3f 72%, #c45c26 100%)",
          WebkitMask:
            "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
          WebkitMaskComposite: "xor",
          maskComposite: "exclude",
        }}
      />
      <div className="relative flex h-full flex-col p-4">
        <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#e8c547]">
          GitWrap Collectible
        </p>

        {/* Perspective depth grid */}
        <div className="relative mt-3 flex flex-1 items-center justify-center">
          <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full opacity-30" aria-hidden>
            {Array.from({ length: 9 }).map((_, i) => (
              <line
                key={`v${i}`}
                x1={20 + i * 20}
                y1="10"
                x2={40 + i * 16}
                y2="190"
                stroke="#f3eee4"
                strokeWidth="0.6"
              />
            ))}
            {Array.from({ length: 7 }).map((_, i) => (
              <line
                key={`h${i}`}
                x1="10"
                y1={30 + i * 22}
                x2="190"
                y2={40 + i * 20}
                stroke="#f3eee4"
                strokeWidth="0.6"
              />
            ))}
          </svg>

          <div
            className="relative flex h-[46%] w-[58%] items-center justify-center"
            style={{
              background: "linear-gradient(160deg, #221f1a, #0c0b09)",
              border: "1px solid rgba(232,197,71,0.55)",
              boxShadow: "inset 0 0 0 1px rgba(243,238,228,0.12), 0 10px 24px rgba(0,0,0,0.45)",
              transform: "perspective(600px) rotateX(6deg)",
            }}
          >
            <svg viewBox={emblem.viewBox} className="h-[72%] w-[72%]" aria-hidden>
              {hex ? (
                <polygon
                  points="48,4 86,26 86,70 48,92 10,70 10,26"
                  fill="#0c0b09"
                  stroke="#e8c547"
                  strokeWidth="3"
                />
              ) : (
                <circle cx="48" cy="48" r="46" fill="#0c0b09" stroke="#e8c547" strokeWidth="3" />
              )}
              <circle
                cx="48"
                cy="48"
                r="40"
                fill="none"
                stroke="#f3eee4"
                strokeWidth="1.5"
                strokeDasharray="3 3"
                opacity="0.7"
              />
              {emblem.paths.map((path, pathIndex) => (
                <path
                  key={pathIndex}
                  d={path.d}
                  fill={path.fill ?? "none"}
                  stroke={path.stroke}
                  strokeWidth={path.strokeWidth}
                  opacity={path.opacity ?? 1}
                />
              ))}
            </svg>
          </div>
        </div>

        <div className="mt-auto space-y-1.5 pt-3">
          <h3 className="font-display text-xl font-bold leading-tight tracking-[-0.03em] text-[#f3eee4]">
            {title}
          </h3>
          <p className="line-clamp-3 font-serif text-sm italic leading-5 text-[#f3eee4]/80">
            {description}
          </p>
          {evidence ? (
            <p className="truncate font-mono text-[10px] text-[#f3eee4]/45">{evidence}</p>
          ) : null}
          <div className="flex items-center justify-between border-t border-[#f3eee4]/15 pt-2 font-mono text-[9px] uppercase tracking-[0.16em] text-[#e8c547]">
            <span>GitWrap 2026</span>
            <span>Ed. {edition}</span>
          </div>
        </div>
      </div>
    </article>
  );
}

export function CollectibleCarousel({
  achievements,
  className = "",
}: {
  achievements: { id: string; title: string; description: string; evidence: string }[];
  className?: string;
}) {
  return (
    <div
      className={`-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-3 pt-1 no-scrollbar ${className}`}
      role="list"
      aria-label="Collectible achievement cards"
    >
      {achievements.map((item, index) => (
        <div key={item.id} className="snap-center" role="listitem">
          <CollectibleCard
            id={item.id}
            title={item.title}
            description={item.description}
            evidence={item.evidence}
            index={index}
          />
        </div>
      ))}
    </div>
  );
}
