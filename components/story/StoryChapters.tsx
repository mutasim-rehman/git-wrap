"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { SlideId, WrapData } from "@/lib/types";
import { formatNumber } from "@/lib/format";
import { wrapContributionTotal } from "@/lib/wrap/totals";
import { DeveloperEmblem } from "@/components/viz/DeveloperEmblem";
import { AchievementMedal } from "@/components/viz/AchievementMedal";
import { DataTapestry } from "@/components/viz/DataTapestry";
import { ExtrudedType, HandArrow, HandCircle } from "@/components/viz/HandInk";
import { SeismicBurst } from "@/components/viz/SeismicBurst";
import { UniverseField } from "@/components/viz/UniverseField";
import { OssConstellation } from "@/components/viz/OssConstellation";

function chapterMeta(data: WrapData, id: SlideId) {
  return data.narrative.chapters.find((chapter) => chapter.id === id) ?? null;
}

export function chapterSurfaceClass(id: SlideId): string {
  switch (id) {
    case "opening":
      return "bg-acid text-ink";
    case "identity":
      return "bg-paper text-ink";
    case "evolution":
      return "bg-ink text-bone";
    case "peak-week":
      return "bg-vermilion text-ink";
    case "universe":
      return "bg-bone text-ink";
    case "opensource":
      return "bg-ink text-bone";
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
}: {
  children: React.ReactNode;
  accent?: string;
  bleed?: React.ReactNode;
}) {
  return (
    <div className="relative flex h-full min-h-0 w-full max-w-full flex-1 flex-col overflow-x-hidden overflow-y-auto no-scrollbar">
      {bleed}
      {accent ? (
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          aria-hidden
          style={{
            background: `radial-gradient(700px 420px at 80% 10%, ${accent}33, transparent 55%)`,
          }}
        />
      ) : null}
      <div className="relative z-10 flex min-h-0 w-full max-w-full flex-1 flex-col justify-center gap-4 py-2 lg:gap-6 lg:py-4">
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
      bleed={
        <div className="pointer-events-none absolute inset-0 opacity-90" aria-hidden>
          <DataTapestry days={data.contributions.days} />
          <div className="absolute inset-0 bg-gradient-to-r from-acid/75 via-acid/45 to-acid/15" />
        </div>
      }
    >
      <p className="max-w-full truncate font-mono text-[11px] uppercase tracking-[0.28em] opacity-70">
        {data.year} · @{data.profile.login}
      </p>
      <motion.h1
        className="max-w-5xl font-display text-[clamp(2.8rem,10vw,7rem)] font-extrabold leading-[0.88] tracking-[-0.055em] mix-blend-multiply"
        initial={reduceMotion ? false : { opacity: 0, y: 28, rotate: -1.5 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ duration: 0.65 }}
      >
        <span className="relative inline-block">
          <span
            aria-hidden
            className="absolute inset-0 translate-x-[3px] translate-y-[4px] text-cobalt/50"
          >
            {meta?.headline ?? "A year of building."}
          </span>
          <span className="relative">{meta?.headline ?? "A year of building."}</span>
        </span>
      </motion.h1>
      <p className="max-w-xl font-serif text-xl italic leading-8 sm:text-2xl">
        {meta?.support ?? `@${data.profile.login}`}
      </p>
      {total != null ? (
        <div className="flex flex-wrap items-end gap-3">
          <p className="font-display text-6xl font-bold tracking-tight sm:text-7xl">
            {formatNumber(total)}
          </p>
          <p className="mb-2 max-w-[10rem] font-mono text-[11px] uppercase leading-4 tracking-[0.16em] opacity-70">
            verified contributions cutting through the tapestry
          </p>
        </div>
      ) : null}
    </Shell>
  );
}

function EvolutionChapter({ data }: { data: WrapData }) {
  const reduceMotion = useReducedMotion();
  const meta = chapterMeta(data, "evolution");
  const yoy = data.intelligence.yoy.deltas.find((item) => item.metric === "Contributions");
  const pace = data.intelligence.evolution.changePoint;
  const before = yoy?.previous ?? pace?.beforeMean ?? null;
  const after = yoy?.current ?? pace?.afterMean ?? null;
  const hero = meta?.hero?.value ?? null;

  return (
    <Shell accent="#d6ff3f">
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-acid">Your evolution</p>
      <motion.h1
        className="max-w-4xl font-display text-[clamp(2.2rem,6.5vw,5rem)] font-extrabold leading-[0.92] tracking-[-0.05em]"
        initial={reduceMotion ? false : { opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
      >
        {meta?.headline ?? "Compared with your previous self."}
      </motion.h1>

      {hero ? (
        <div className="relative mt-2 flex flex-wrap items-center gap-6">
          <HandCircle stroke="#d6ff3f">
            <ExtrudedType
              text={hero}
              className="px-3 text-[clamp(3.5rem,12vw,7.5rem)]"
              echo="#2457ff"
              front="#d6ff3f"
            />
          </HandCircle>
          <HandArrow
            label={meta?.hero?.unit ?? "vs previous self"}
            stroke="#d6ff3f"
            direction="right"
            className="mb-2"
          />
        </div>
      ) : null}

      <p className="max-w-2xl font-serif text-xl italic leading-8 text-bone/90">{meta?.support}</p>

      {before != null && after != null ? (
        <div className="relative mt-2 flex max-w-xl items-end gap-8">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone/55">Before</p>
            <p className="mt-1 font-display text-4xl font-bold text-bone/70">{before}</p>
          </div>
          <div className="relative">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-acid">After</p>
            <p className="mt-1 font-display text-5xl font-bold text-acid">{after}</p>
            <svg
              className="pointer-events-none absolute -left-10 -top-6 h-16 w-24 overflow-visible"
              viewBox="0 0 96 64"
              aria-hidden
            >
              <path
                d="M8,48 C28,20 52,12 84,22"
                fill="none"
                stroke="#d6ff3f"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M72,12 L86,24 L70,30"
                fill="none"
                stroke="#d6ff3f"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      ) : null}

      <ul className="space-y-2 font-mono text-sm text-bone/70">
        {(meta?.beats ?? []).map((beat) => (
          <li key={beat}>{beat}</li>
        ))}
      </ul>
    </Shell>
  );
}

function PeakWeekChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "peak-week");
  const peak = data.narrative.peakWeek;

  return (
    <Shell>
      <div className="flex min-h-0 w-full max-w-full flex-1 flex-col justify-start gap-3 lg:justify-center lg:gap-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] opacity-80">Peak week</p>
        <h1 className="max-w-4xl font-display text-[clamp(1.9rem,5.5vw,4rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
          {meta?.headline ?? "The week you went into overdrive."}
        </h1>
        <p className="max-w-2xl font-serif text-lg italic leading-7 sm:text-xl sm:leading-8">
          {meta?.support}
        </p>
        {peak ? (
          <SeismicBurst
            days={data.contributions.days}
            peakStart={peak.start}
            peakEnd={peak.end}
            peakCount={peak.count}
            drivingRepos={peak.drivingRepos.map((repo) => ({
              name: repo.name,
              reason: repo.reason,
            }))}
            className="mt-1 shrink-0"
          />
        ) : (
          <p className="max-w-xl font-mono text-sm leading-6 opacity-80">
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
    <Shell>
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] opacity-70">Project universe</p>
      <h1 className="max-w-4xl font-display text-[clamp(2.1rem,6vw,4.4rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
        {meta?.headline ?? "Your project universe."}
      </h1>
      <p className="max-w-2xl font-serif text-xl italic leading-8">{meta?.support}</p>
      <UniverseField
        items={items}
        seed={`${data.profile.login}-${data.year}-universe`}
        className="mt-1"
      />
    </Shell>
  );
}

function OpenSourceChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "opensource");
  const oss = data.narrative.openSource;

  return (
    <Shell accent="#d6ff3f">
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-acid">
        Open-source footprint
      </p>
      <h1 className="max-w-4xl font-display text-[clamp(2.1rem,6vw,4.4rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
        {meta?.headline ?? "Beyond your own repos."}
      </h1>
      <p className="max-w-2xl font-serif text-xl italic leading-8 text-bone/90">{meta?.support}</p>
      {oss ? <OssConstellation story={oss} className="mt-1 min-h-0 flex-1" /> : null}
    </Shell>
  );
}

function IdentityChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "identity");
  const reduceMotion = useReducedMotion();

  return (
    <Shell>
      <div className="grid w-full max-w-full items-start gap-3 sm:gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-10">
        <motion.div
          className="mx-auto w-full max-w-[220px] sm:max-w-[300px] lg:max-w-[340px]"
          initial={reduceMotion ? false : { scale: 0.9, opacity: 0.65, rotate: -4 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <DeveloperEmblem data={data} size={300} className="h-auto w-full" />
          <p className="mt-1.5 text-center font-mono text-[9px] uppercase tracking-[0.16em] text-ink/50 sm:mt-3 sm:text-[10px]">
            Collectible crest · GitWrap 2026
          </p>
        </motion.div>
        <div className="min-w-0 pb-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.28em] opacity-70 sm:text-[11px]">
            Developer identity
          </p>
          <h1 className="mt-1 font-display text-[clamp(1.85rem,5.5vw,4.5rem)] font-extrabold leading-[0.94] tracking-[-0.05em] sm:mt-2">
            {meta?.headline ?? data.archetype.title}
          </h1>
          <p className="mt-2 max-w-xl font-serif text-base italic leading-6 sm:mt-4 sm:text-xl sm:leading-8">
            {data.narrative.identityNarrative}
          </p>
          <ul className="mt-3 flex flex-wrap gap-1.5 sm:mt-5 sm:gap-2">
            {(meta?.beats ?? []).slice(0, 4).map((beat) => (
              <li
                key={beat}
                className="border border-ink/30 bg-bone/40 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] sm:px-3 sm:py-1.5 sm:text-[11px] sm:tracking-[0.12em]"
              >
                {beat}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Shell>
  );
}

function AchievementsChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "achievements");
  return (
    <Shell accent="#2457ff">
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-cobalt">Collectibles</p>
      <h1 className="max-w-4xl font-display text-[clamp(2.1rem,6vw,4.3rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
        {meta?.headline ?? "Collectibles unlocked."}
      </h1>
      <p className="max-w-2xl font-serif text-xl italic leading-8 text-bone/90">{meta?.support}</p>
      <ul className="grid w-full max-w-4xl gap-5 sm:grid-cols-2">
        {data.achievements.map((item) => (
          <li key={item.id} className="flex gap-4">
            <AchievementMedal id={item.id} title={item.title} size={88} />
            <div className="min-w-0 pt-1">
              <p className="font-display text-xl font-bold">{item.title}</p>
              <p className="mt-1 text-sm leading-6 text-bone/80">{item.description}</p>
              <p className="mt-2 font-mono text-[11px] text-bone/55">{item.evidence}</p>
            </div>
          </li>
        ))}
      </ul>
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
