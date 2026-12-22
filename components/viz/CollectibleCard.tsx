"use client";

import { useReducedMotion } from "framer-motion";
import { collectibleArtworkSrc } from "@/lib/artwork/maps";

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
  const art = collectibleArtworkSrc(id);
  const edition = String(index + 1).padStart(2, "0");

  return (
    <article
      className={`group relative aspect-[3/4] w-[min(72vw,280px)] shrink-0 overflow-hidden bg-[#f3eee4] text-ink sm:w-[260px] ${className}`}
      style={{
        boxShadow: "0 16px 36px rgba(0,0,0,0.28)",
        border: "1px solid rgba(12,11,9,0.35)",
        transition: reduceMotion ? undefined : "transform 280ms ease",
      }}
    >
      {/* Ivory / metallic hairline frame */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-[5px] border border-[#c9a227]/70"
      />
      <div aria-hidden className="pointer-events-none absolute inset-[8px] border border-ink/15" />

      <div className="relative flex h-full flex-col p-3.5">
        <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.2em] text-ink/55">
          <span>GitWrap collectible</span>
          <span>Ed. {edition}</span>
        </div>

        <div className="relative mt-2 min-h-0 flex-1 overflow-hidden border border-ink/20 bg-ink">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={art}
            alt=""
            className="h-full w-full object-cover"
            draggable={false}
          />
          {/* Subtle specular sheen */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background:
                "linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.18) 48%, transparent 62%)",
            }}
          />
        </div>

        <div className="mt-3 space-y-1">
          <h3 className="font-display text-xl font-bold leading-tight tracking-[-0.03em]">
            {title}
          </h3>
          <p className="line-clamp-2 font-serif text-sm italic leading-5 text-ink/75">
            {description}
          </p>
          {evidence ? (
            <p className="truncate font-mono text-[10px] text-ink/50">{evidence}</p>
          ) : null}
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
