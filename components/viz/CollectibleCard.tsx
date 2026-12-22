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
      className={`group relative aspect-[3/4] w-[min(78vw,300px)] shrink-0 overflow-hidden bg-[#f3eee4] text-ink sm:w-[280px] ${className}`}
      style={{
        border: "1px solid rgba(12,11,9,0.55)",
        transition: reduceMotion ? undefined : "transform 280ms ease",
      }}
    >
      {/* Swiss editorial hairline rules */}
      <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-ink/40" />
      <div aria-hidden className="pointer-events-none absolute inset-[9px] border border-ink/15" />

      <div className="relative flex h-full flex-col p-3">
        <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.22em] text-ink/60">
          <span>GitWrap · 2026</span>
          <span>Ed. {edition}</span>
        </div>

        <div className="relative mt-2 min-h-0 flex-1 overflow-hidden border border-ink/25 bg-ink">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={art}
            alt=""
            className="h-full w-full object-cover"
            draggable={false}
          />
        </div>

        <div className="mt-2.5 space-y-0.5">
          <div className="h-px w-full bg-ink/25" aria-hidden />
          <h3 className="pt-1.5 font-display text-xl font-bold leading-tight tracking-[-0.03em]">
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
      className={`-mx-1 flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto px-1 pb-2 pt-1 no-scrollbar ${className}`}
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
