"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { SlideId, WrapData } from "@/lib/types";
import { formatNumber } from "@/lib/format";
import { wrapContributionTotal } from "@/lib/wrap/totals";
import { archetypeArtworkSrc } from "@/lib/artwork/maps";
import { CollectibleCarousel } from "@/components/viz/CollectibleCard";
import { DeveloperEmblem } from "@/components/viz/DeveloperEmblem";
import { ActivityFingerprint } from "@/components/viz/ActivityFingerprint";
import { SeismicRidgeline } from "@/components/viz/SeismicRidgeline";
import { UniverseSkyline } from "@/components/viz/UniverseSkyline";
import { OssStarChart } from "@/components/viz/OssStarChart";
import { CodingTwinCard } from "@/components/viz/CodingTwinCard";
import { formatMatchedWindowLabel } from "@/lib/intelligence/yoy";
import { archetypeVisual } from "@/lib/visual/archetypeTheme";

function chapterMeta(data: WrapData, id: SlideId) {
  return data.narrative.chapters.find((chapter) => chapter.id === id) ?? null;
}

export function chapterSurfaceClass(id: SlideId): string {
  switch (id) {
    case "opening":
      return "bg-ink text-bone";
    case "identity":
      return "bg-paper text-ink";
    case "coding-twin":
      return "bg-ink text-bone";
    case "evolution":
      return "bg-acid text-ink";
    case "peak-week":
      return "bg-ink text-bone";
    case "universe":
      return "bg-ink text-bone";
    case "opensource":
      return "bg-[#2457ff] text-bone";
    case "achievements":
      return "bg-ink text-bone";
    case "interest":
      return "bg-paper text-ink";
    case "empty":
      return "bg-ink text-bone";
    default:
      return "bg-ink text-bone";
  }
}

export function ChapterSlide({ id, data }: { id: SlideId; data: WrapData }) {
  switch (id) {
    case "opening":
      return <OpeningChapter data={data} />;
    case "evolution":
      return <EvolutionChapter data={data} />;
    case "peak-week":
      return <PeakWeekChapter data={data} />;
    case "universe":
      return <UniverseChapter data={data} />;
    case "opensource":
      return <OpenSourceChapter data={data} />;
    case "identity":
      return <IdentityChapter data={data} />;
    case "coding-twin":
      return <CodingTwinChapter data={data} />;
    case "achievements":
      return <AchievementsChapter data={data} />;
    case "interest":
      return <InterestChapter data={data} />;
    case "empty":
      return <EmptyChapter data={data} />;
    default:
      return null;
  }
}

function Shell({
  children,
  accent,
  bleed,
  compact = false,
}: {
  children: React.ReactNode;
  accent?: string;
  bleed?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={`relative flex h-full min-h-0 w-full max-w-full flex-1 flex-col overflow-x-hidden ${
        compact ? "overflow-hidden" : "overflow-y-auto no-scrollbar"
      }`}
    >
      {bleed}
      {accent ? (
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          aria-hidden
          style={{
            background: `radial-gradient(700px 420px at 80% 10%, ${accent}33, transparent 55%)`,
          }}
        />
      ) : null}
      <div
        className={`relative z-10 flex min-h-0 w-full max-w-full flex-1 flex-col gap-2 py-1 sm:gap-3 lg:gap-4 lg:py-2 ${
          compact ? "justify-start" : "justify-center"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function OpeningChapter({ data }: { data: WrapData }) {
  const reduceMotion = useReducedMotion();
  const meta = chapterMeta(data, "opening");
  const total = wrapContributionTotal(data);

  return (
    <Shell
      compact
      bleed={
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <ActivityFingerprint
            days={data.contributions.days}
            languages={data.languages}
            seed={`${data.profile.login}-${data.year}-topo`}
          />
          {/* Editorial vignette / scrim for title contrast */}
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/25" />
          <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-ink to-transparent" />
        </div>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col justify-end gap-3 pb-2 lg:justify-center lg:pb-0">
        <p className="max-w-full truncate font-mono text-[11px] uppercase tracking-[0.28em] text-bone/75">
          {data.year} · @{data.profile.login}
        </p>
        <motion.h1
          className="max-w-5xl font-display text-[clamp(2.6rem,9vw,6.5rem)] font-extrabold leading-[0.9] tracking-[-0.055em] text-bone"
          initial={reduceMotion ? false : { opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65 }}
        >
          {meta?.headline ?? "A year of building."}
        </motion.h1>
        <p className="max-w-xl font-serif text-xl italic leading-8 text-bone/85 sm:text-2xl">
          {meta?.support ?? `@${data.profile.login}`}
        </p>
        {total != null ? (
          <div className="mt-1 flex flex-wrap items-end gap-3">
            <p className="font-display text-6xl font-bold tracking-tight text-acid sm:text-7xl">
              {formatNumber(total)}
            </p>
            <p className="mb-2 font-mono text-[11px] uppercase leading-4 tracking-[0.16em] text-bone/70">
              contributions
            </p>
          </div>
        ) : null}
      </div>
    </Shell>
  );
}

function EvolutionChapter({ data }: { data: WrapData }) {
  const reduceMotion = useReducedMotion();
  const meta = chapterMeta(data, "evolution");
  const yoy = data.intelligence.yoy.deltas.find((item) => item.metric === "Contributions");
  const hero = meta?.hero?.value ?? null;
  const yoyWindow = data.intelligence.yoy.window;
  const windowLabel =
    meta?.beats?.[0] ||
    (yoyWindow
      ? formatMatchedWindowLabel(
          yoyWindow.currentFrom,
          yoyWindow.currentTo,
          data.year,
          yoyWindow.previousFrom,
          yoyWindow.previousTo,
          data.year - 1,
        )
      : null);

  // Numbers appear exactly once: either hero equation context or a single before→after line.
  const before = yoy?.previous ?? null;
  const after = yoy?.current ?? null;
  const onceLine =
    before != null && after != null
      ? `${before.toLocaleString("en-US")} → ${after.toLocaleString("en-US")}`
      : null;

  return (
    <Shell compact>
      <div className="flex min-h-0 flex-1 flex-col justify-between gap-4 py-1">
        <div className="flex items-start justify-between gap-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-ink/70">
            Evolution
          </p>
          {windowLabel ? (
            <p className="max-w-[58%] text-right font-mono text-[10px] uppercase leading-4 tracking-[0.12em] text-ink/55">
              {windowLabel}
            </p>
          ) : null}
        </div>

        {hero ? (
          <motion.p
            className="font-display text-[clamp(5.5rem,32vw,14rem)] font-extrabold leading-[0.82] tracking-[-0.07em] text-ink"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55 }}
            aria-label={`Year-over-year ${hero}`}
          >
            {hero}
          </motion.p>
        ) : (
          <h1 className="font-display text-[clamp(2.1rem,6vw,4.6rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
            {meta?.headline ?? "Compared with your previous self."}
          </h1>
        )}

        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink/60">
            {meta?.hero?.unit ?? "year-over-year"}
          </p>
          {onceLine ? (
            <p className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              {onceLine}
            </p>
          ) : null}
          {/* Support without repeating the same numbers when onceLine is shown */}
          {!onceLine && meta?.support ? (
            <p className="max-w-2xl font-serif text-xl italic leading-8 text-ink/85">
              {meta.support}
            </p>
          ) : meta?.support && onceLine ? (
            <p className="max-w-2xl font-serif text-lg italic leading-7 text-ink/75">
              {meta.headline}
            </p>
          ) : null}
        </div>
      </div>
    </Shell>
  );
}

function PeakWeekChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "peak-week");
  const peak = data.narrative.peakWeek;

  return (
    <Shell compact>
      <div className="flex min-h-0 w-full max-w-full flex-1 flex-col gap-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-vermilion">
          Peak week
        </p>
        <h1 className="max-w-4xl font-display text-[clamp(1.7rem,4.8vw,3.4rem)] font-extrabold leading-[0.94] tracking-[-0.05em] text-bone">
          {meta?.headline ?? "The week you went into overdrive."}
        </h1>
        {peak ? (
          <SeismicRidgeline
            days={data.contributions.days}
            peakStart={peak.start}
            peakEnd={peak.end}
            peakCount={peak.count}
            className="min-h-0 flex-1"
          />
        ) : (
          <p className="max-w-xl font-mono text-sm leading-6 text-bone/70">
            No single peak week cleared the evidence bar for this calendar.
          </p>
        )}
      </div>
    </Shell>
  );
}

function UniverseChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "universe");
  const items = data.narrative.universe;

  return (
    <Shell compact>
      <div className="flex min-h-0 w-full flex-1 flex-col gap-1.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-acid">
          Project universe
        </p>
        <h1 className="max-w-4xl font-display text-[clamp(1.7rem,4.8vw,3.4rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
          {meta?.headline ?? "Your project universe."}
        </h1>
        <p className="max-w-2xl font-serif text-base italic leading-6 text-bone/80 sm:text-lg">
          {meta?.support}
        </p>
        <UniverseSkyline
          items={items}
          seed={`${data.profile.login}-${data.year}-skyline`}
          className="min-h-0 flex-1"
        />
      </div>
    </Shell>
  );
}

function OpenSourceChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "opensource");
  const oss = data.narrative.openSource;

  return (
    <Shell compact>
      <div className="flex min-h-0 w-full flex-1 flex-col gap-1.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#2457ff]">
          Open-source footprint
        </p>
        <h1 className="max-w-4xl font-display text-[clamp(1.7rem,4.8vw,3.4rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
          {meta?.headline ?? "Beyond your own repos."}
        </h1>
        <p className="max-w-2xl font-serif text-base italic leading-6 text-bone/80 sm:text-lg">
          {meta?.support}
        </p>
        {oss ? <OssStarChart story={oss} className="min-h-0 flex-1" /> : null}
      </div>
    </Shell>
  );
}

function CodingTwinChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "coding-twin");
  return (
    <Shell compact>
      <div className="flex min-h-0 w-full flex-1 flex-col gap-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-acid">
          Coding Twin
        </p>
        <h1 className="max-w-4xl font-display text-[clamp(1.7rem,4.8vw,3.4rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
          {meta?.headline ?? "Your Coding Twin."}
        </h1>
        <p className="max-w-2xl font-serif text-base italic leading-6 text-bone/80 sm:text-lg">
          {meta?.support ??
            "The closest real GitWrap developer — matched on language DNA, rhythm, and builder style."}
        </p>
        <CodingTwinCard
          username={data.profile.login}
          year={data.year}
          variant="story"
        />
      </div>
    </Shell>
  );
}

function IdentityChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "identity");
  const reduceMotion = useReducedMotion();
  const art = archetypeArtworkSrc(data.archetype.id);
  const visual = archetypeVisual(data.archetype.id);

  return (
    <Shell compact>
      <div className="flex min-h-0 w-full flex-1 flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-stretch lg:gap-6">
        <div className="flex min-w-0 flex-col justify-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.28em] opacity-70 sm:text-[11px]">
            Developer identity
          </p>
          <h1 className="mt-1 font-display text-[clamp(1.9rem,6vw,4.2rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
            {meta?.headline ?? data.archetype.title}
          </h1>
          <p className="mt-2 max-w-xl font-serif text-base italic leading-6 sm:text-lg sm:leading-7">
            {data.narrative.identityNarrative}
          </p>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {(meta?.beats ?? []).slice(0, 4).map((beat) => (
              <li
                key={beat}
                className="border border-ink/30 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.1em] sm:text-[11px]"
                style={{ borderColor: `${visual.accent}66` }}
              >
                {beat}
              </li>
            ))}
          </ul>
        </div>
        <motion.div
          className="relative mx-auto aspect-[3/4] w-full max-w-[min(100%,480px)] overflow-hidden bg-ink lg:mx-0 lg:max-w-none lg:h-full lg:min-h-[min(62vh,560px)] lg:aspect-auto"
          style={{ border: `2px solid ${visual.accent}` }}
          initial={reduceMotion ? false : { opacity: 0.8, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65 }}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-[7px] border border-bone/40"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute left-3 top-3 z-10 font-mono text-[10px] uppercase tracking-[0.2em] text-bone/80"
            style={{ textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}
          >
            Plate · {data.archetype.title}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={art}
            alt={`${data.archetype.title} editorial illustration`}
            className="h-full w-full object-cover"
            draggable={false}
          />
        </motion.div>
      </div>
    </Shell>
  );
}

function AchievementsChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "achievements");
  return (
    <Shell compact>
      <div className="flex min-h-0 w-full flex-1 flex-col gap-1.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-acid">
          Collectibles
        </p>
        <h1 className="max-w-4xl font-display text-[clamp(1.8rem,5vw,3.6rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
          {meta?.headline ?? "Collectibles unlocked."}
        </h1>
        <p className="max-w-2xl font-serif text-base italic leading-6 text-bone/90 sm:text-lg sm:leading-7">
          {meta?.support}
        </p>
        <CollectibleCarousel achievements={data.achievements} className="min-h-0 flex-1" />
      </div>
    </Shell>
  );
}

function InterestChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "interest");
  const interest = data.narrative.interest;
  const ribbons = useMemo(() => {
    const gained = interest?.gained ?? [];
    const revisited = interest?.revisited ?? [];
    return [
      ...gained.map((name) => ({ name, kind: "gained" as const })),
      ...revisited.slice(0, 4).map((name) => ({ name, kind: "revisited" as const })),
    ];
  }, [interest]);

  return (
    <Shell>
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] opacity-70">Interest shift</p>
      <h1 className="max-w-4xl font-display text-[clamp(2.1rem,6vw,4.3rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
        {meta?.headline ?? interest?.headline ?? "How interests moved."}
      </h1>
      <p className="max-w-2xl font-serif text-xl italic leading-8">
        {meta?.support ?? interest?.support}
      </p>
      <div className="relative mt-4 flex min-h-[140px] w-full max-w-3xl flex-col justify-center gap-3 overflow-hidden">
        {ribbons.map((ribbon, index) => (
          <div
            key={`${ribbon.kind}-${ribbon.name}`}
            className={`inline-flex w-fit max-w-full items-center gap-3 px-4 py-2 font-display text-xl font-bold tracking-tight sm:text-2xl ${
              ribbon.kind === "gained" ? "bg-ink text-acid" : "bg-vermilion/90 text-bone"
            }`}
            style={{
              transform: `rotate(${index % 2 === 0 ? -2.5 : 2}deg) translateX(${index * 8}px)`,
            }}
          >
            <span className="font-mono text-[10px] font-normal uppercase tracking-[0.16em] opacity-70">
              {ribbon.kind === "gained" ? "Gained" : "Revisited"}
            </span>
            {ribbon.name}
          </div>
        ))}
      </div>
    </Shell>
  );
}

function EmptyChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "empty");
  return (
    <Shell>
      <div className="mx-auto mb-6 w-full max-w-[220px]">
        <DeveloperEmblem data={data} size={220} />
      </div>
      <h1 className="max-w-3xl font-display text-5xl font-extrabold tracking-[-0.05em]">
        {meta?.headline ?? "A quiet year on the public calendar."}
      </h1>
      <p className="mt-4 max-w-xl font-serif text-xl italic leading-8 text-bone/80">
        {meta?.support ??
          `GitWrap only shows what GitHub exposes for @${data.profile.login}.`}
      </p>
    </Shell>
  );
}
