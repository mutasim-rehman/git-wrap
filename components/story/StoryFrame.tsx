"use client";

import type { ReactNode } from "react";
import type { DesktopLayout } from "@/lib/visual/archetypeTheme";

export function Kicker({ children }: { children: ReactNode }) {
  return (
    <p className="font-mono text-[11px] uppercase tracking-[0.28em] opacity-70 sm:text-xs">
      {children}
    </p>
  );
}

/** Three-question editorial frame: discovery hero, why narrative, evidence viz. */
export function StoryFrame({
  kicker,
  discovery,
  why,
  evidence,
  layout = "split-left",
  accent,
  meta,
}: {
  kicker: ReactNode;
  discovery: ReactNode;
  why: ReactNode;
  evidence: ReactNode;
  layout?: DesktopLayout;
  accent?: string;
  meta?: ReactNode;
}) {
  const discoveryBlock = (
    <div className="flex min-h-0 flex-col justify-center lg:pr-6">
      <Kicker>{kicker}</Kicker>
      <div className="mt-3 lg:mt-5">{discovery}</div>
      <div className="mt-4 max-w-xl text-[16px] leading-7 text-current/85 sm:text-[17px] sm:leading-7 lg:mt-6 lg:text-[18px] lg:leading-8">
        {why}
      </div>
      {meta ? <div className="mt-4 lg:mt-6">{meta}</div> : null}
    </div>
  );

  const evidenceBlock = (
    <div className="relative z-20 mt-5 flex min-h-0 flex-1 flex-col justify-center lg:mt-0 lg:min-h-[420px]">
      {evidence}
    </div>
  );

  if (layout === "band-hero") {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div
          className="relative shrink-0 border-b border-current/15 pb-4 lg:pb-6"
          style={accent ? { borderColor: `${accent}44` } : undefined}
        >
          <Kicker>{kicker}</Kicker>
          <div className="mt-2 lg:mt-3">{discovery}</div>
          <div className="mt-3 max-w-3xl text-[16px] leading-7 text-current/85 sm:text-[17px] lg:text-[18px] lg:leading-8">
            {why}
          </div>
          {meta}
        </div>
        <div className="mt-4 min-h-0 flex-1 lg:mt-6">{evidenceBlock}</div>
      </div>
    );
  }

  if (layout === "poster-stack") {
    return (
      <div className="flex h-full min-h-0 flex-col gap-4 lg:gap-6">
        {discoveryBlock}
        {evidenceBlock}
      </div>
    );
  }

  const discoveryFirst = layout !== "split-right";

  return (
    <div
      className={`flex h-full min-h-0 flex-col lg:grid lg:items-stretch lg:gap-10 ${
        discoveryFirst ? "lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]" : "lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]"
      }`}
    >
      {discoveryFirst ? (
        <>
          {discoveryBlock}
          {evidenceBlock}
        </>
      ) : (
        <>
          {evidenceBlock}
          {discoveryBlock}
        </>
      )}
    </div>
  );
}

export function HeroStat({
  value,
  unit,
  className,
}: {
  value: string;
  unit?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="font-display text-[clamp(3.2rem,9vw,6.5rem)] font-extrabold leading-[0.85] tracking-[-0.06em]">
        {value}
      </p>
      {unit ? (
        <p className="mt-2 font-mono text-xs uppercase tracking-[0.18em] opacity-70 sm:text-sm">
          {unit}
        </p>
      ) : null}
    </div>
  );
}

export function DiscoveryHeadline({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-balance font-display text-[clamp(2rem,5.2vw,3.75rem)] font-extrabold leading-[0.95] tracking-[-0.045em]">
      {children}
    </h2>
  );
}
