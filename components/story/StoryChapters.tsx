"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { SlideId, WrapData } from "@/lib/types";
import { formatNumber } from "@/lib/format";
import { wrapContributionTotal } from "@/lib/wrap/totals";
import { DeveloperEmblem } from "@/components/viz/DeveloperEmblem";
import { AchievementMedal } from "@/components/viz/AchievementMedal";

function chapterMeta(data: WrapData, id: SlideId) {
  return data.narrative.chapters.find((chapter) => chapter.id === id) ?? null;
}

export function chapterSurfaceClass(id: SlideId): string {
  switch (id) {
    case "opening":
    case "identity":
      return "bg-acid text-ink";
    case "evolution":
      return "bg-ink text-bone";
    case "peak-week":
      return "bg-vermilion text-bone";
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
}: {
  children: React.ReactNode;
  accent?: string;
}) {
  return (
    <div className="relative flex h-full min-h-0 w-full max-w-full flex-1 flex-col overflow-x-hidden overflow-y-auto no-scrollbar">
      {accent ? (
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          aria-hidden
          style={{
            background: `radial-gradient(700px 420px at 80% 10%, ${accent}33, transparent 55%)`,
          }}
        />
      ) : null}
      <div className="relative z-10 flex min-h-0 w-full max-w-full flex-1 flex-col justify-center gap-5 py-2 lg:gap-8 lg:py-4">
        {children}
      </div>
    </div>
  );
}

function OpeningChapter({ data }: { data: WrapData }) {
  const reduceMotion = useReducedMotion();
  const meta = chapterMeta(data, "opening");
  const total = wrapContributionTotal(data);
  const cells = useMemo(() => {
    const days = data.contributions.days;
    if (!days.length) return [];
    const step = Math.max(1, Math.floor(days.length / 84));
    return days.filter((_, index) => index % step === 0).slice(0, 84);
  }, [data.contributions.days]);

  return (
    <Shell>
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] opacity-70">
        {data.year} · @{data.profile.login}
      </p>
      <motion.h1
        className="max-w-5xl font-display text-[clamp(2.6rem,9vw,6.5rem)] font-extrabold leading-[0.92] tracking-[-0.05em]"
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
      >
        {meta?.headline ?? "A year of building."}
      </motion.h1>
      <p className="max-w-2xl font-serif text-xl italic leading-8 sm:text-2xl">
        {meta?.support ?? `@${data.profile.login}`}
      </p>
      {total != null ? (
        <p className="font-display text-5xl font-bold tracking-tight sm:text-6xl">
          {formatNumber(total)}
          <span className="ml-3 font-mono text-sm font-normal uppercase tracking-[0.16em] opacity-70">
            verified contributions
          </span>
        </p>
      ) : null}
      {cells.length > 0 ? (
        <div
          className="mt-2 grid max-w-xl grid-cols-12 gap-1 sm:grid-cols-[repeat(14,minmax(0,1fr))]"
          aria-hidden
        >
          {cells.map((day) => (
            <span
              key={day.date}
              className="aspect-square"
              style={{
                background:
                  day.count === 0
                    ? "rgba(12,11,9,0.18)"
                    : day.count < 3
                      ? "rgba(12,11,9,0.35)"
                      : day.count < 8
                        ? "rgba(12,11,9,0.55)"
                        : "#0c0b09",
              }}
            />
          ))}
        </div>
      ) : null}
    </Shell>
  );
}

function EvolutionChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "evolution");
  const yoy = data.intelligence.yoy.deltas.find((item) => item.metric === "Contributions");
  const pace = data.intelligence.evolution.changePoint;
  const before = yoy?.previous ?? pace?.beforeMean ?? null;
  const after = yoy?.current ?? pace?.afterMean ?? null;

  return (
    <Shell accent="#d6ff3f">
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-acid">Your evolution</p>
      <h1 className="max-w-4xl font-display text-[clamp(2.4rem,7vw,5.5rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
        {meta?.headline ?? "Compared with your previous self."}
      </h1>
      {meta?.hero ? (
        <p className="font-display text-6xl font-bold text-acid sm:text-7xl">
          {meta.hero.value}
          <span className="ml-3 font-mono text-sm font-normal uppercase tracking-[0.14em] text-bone/70">
            {meta.hero.unit}
          </span>
        </p>
      ) : null}
      <p className="max-w-2xl font-serif text-xl italic leading-8 text-bone/90">{meta?.support}</p>
      {before != null && after != null ? (
        <div className="mt-2 grid max-w-lg grid-cols-2 gap-4">
          <div className="border border-bone/20 p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone/55">Before</p>
            <p className="mt-2 font-display text-4xl font-bold">{before}</p>
          </div>
          <div className="border border-acid/40 bg-acid/10 p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-acid">After</p>
            <p className="mt-2 font-display text-4xl font-bold text-acid">{after}</p>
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
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] opacity-80">Peak week</p>
      <h1 className="max-w-4xl font-display text-[clamp(2.3rem,7vw,5rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
        {meta?.headline ?? "The week you went into overdrive."}
      </h1>
      {meta?.hero ? (
        <p className="font-display text-7xl font-bold tracking-tight sm:text-8xl">
          {meta.hero.value}
        </p>
      ) : null}
      <p className="max-w-2xl font-serif text-xl italic leading-8">{meta?.support}</p>
      {peak?.drivingRepos.length ? (
        <ul className="mt-2 grid w-full max-w-3xl gap-3 sm:grid-cols-2">
          {peak.drivingRepos.map((repo) => (
            <li key={`${repo.fullName}-${repo.reason}`} className="border border-current/25 p-3">
              <p className="font-display text-lg font-bold">{repo.name}</p>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] opacity-70">
                {repo.reason === "created" ? "Created" : "Pushed"} that week
                {repo.language ? ` · ${repo.language}` : ""}
              </p>
              {repo.description ? (
                <p className="mt-2 text-sm leading-5 opacity-85 line-clamp-3">{repo.description}</p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : peak?.note ? (
        <p className="max-w-xl font-mono text-sm leading-6 opacity-80">{peak.note}</p>
      ) : null}
    </Shell>
  );
}

function UniverseChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "universe");
  const [selected, setSelected] = useState<string | null>(null);
  const items = data.narrative.universe;
  const active = items.find((item) => item.fullName === selected) ?? null;

  return (
    <Shell>
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] opacity-70">Project universe</p>
      <h1 className="max-w-4xl font-display text-[clamp(2.2rem,6.5vw,4.8rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
        {meta?.headline ?? "Your project universe."}
      </h1>
      <p className="max-w-2xl font-serif text-xl italic leading-8">{meta?.support}</p>
      <div className="grid w-full max-w-full grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {items.slice(0, 12).map((item) => {
          const lit = selected === item.fullName;
          return (
            <button
              key={item.fullName}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setSelected(lit ? null : item.fullName);
              }}
              className={`min-w-0 border p-3 text-left transition-colors ${
                lit ? "border-ink bg-ink text-bone" : "border-ink/20 bg-transparent"
              }`}
            >
              <p className="truncate font-display text-base font-bold sm:text-lg">{item.name}</p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] opacity-70">
                {item.status}
                {item.language ? ` · ${item.language}` : ""}
              </p>
            </button>
          );
        })}
      </div>
      {active ? (
        <div className="max-w-2xl border border-ink/20 p-4">
          <p className="font-display text-xl font-bold">{active.fullName}</p>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] opacity-70">
            {active.status}
            {active.language ? ` · ${active.language}` : ""}
            {active.stars ? ` · ★ ${active.stars}` : ""}
          </p>
          <p className="mt-3 text-sm leading-6 opacity-90">
            {active.description ?? "No description on this repository."}
          </p>
        </div>
      ) : (
        <p className="font-mono text-xs uppercase tracking-[0.14em] opacity-60">
          Tap a project for details
        </p>
      )}
    </Shell>
  );
}

function OpenSourceChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "opensource");
  const oss = data.narrative.openSource;
  const pr = oss?.pullRequestStatus ?? data.collaboration.pullRequestStatus;
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <Shell accent="#d6ff3f">
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-acid">
        Open-source footprint
      </p>
      <h1 className="max-w-4xl font-display text-[clamp(2.2rem,6.5vw,4.8rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
        {meta?.headline ?? "Beyond your own repos."}
      </h1>
      <p className="max-w-2xl font-serif text-xl italic leading-8 text-bone/90">{meta?.support}</p>

      {pr ? (
        <div className="grid w-full max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ["Submitted", pr.submitted],
            ["Merged", pr.merged],
            ["Open", pr.open],
            ["Closed", pr.closed],
          ].map(([label, value]) => (
            <div key={String(label)} className="border border-bone/20 p-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-bone/55">
                {label}
              </p>
              <p className="mt-1 font-display text-2xl font-bold">
                {value == null ? "—" : formatNumber(Number(value))}
              </p>
            </div>
          ))}
        </div>
      ) : null}
      {pr && !pr.complete && pr.note ? (
        <p className="max-w-2xl font-mono text-[11px] leading-5 text-bone/55">{pr.note}</p>
      ) : null}

      {oss?.ecosystems.length ? (
        <div className="flex w-full max-w-3xl flex-wrap gap-2">
          {oss.ecosystems.map((eco) => (
            <button
              key={eco.id}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setSelected(selected === eco.id ? null : eco.id);
              }}
              className={`border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] ${
                selected === eco.id ? "border-acid bg-acid/15 text-acid" : "border-bone/25"
              }`}
            >
              {eco.label} · {eco.repos.length}
            </button>
          ))}
        </div>
      ) : null}

      <ul className="grid w-full max-w-3xl gap-2 sm:grid-cols-2">
        {(selected
          ? oss?.ecosystems.find((eco) => eco.id === selected)?.repos
          : oss?.highlightNames.map((name) => {
              const match = oss.ecosystems.flatMap((eco) => eco.repos).find((repo) => repo.includes(name) || repo.endsWith(`/${name}`));
              return match ?? name;
            })
        )
          ?.slice(0, 8)
          .map((repo) => (
            <li key={repo} className="border-t border-bone/15 pt-2 font-display text-lg font-semibold">
              {repo}
            </li>
          ))}
      </ul>

      {pr?.samples?.length ? (
        <div className="max-w-3xl space-y-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone/55">
            Sample pull requests
          </p>
          {pr.samples.slice(0, 4).map((sample) => (
            <div key={`${sample.repo}-${sample.title}`} className="border-t border-bone/10 pt-2">
              <p className="font-display text-base font-semibold">{sample.title}</p>
              <p className="font-mono text-[11px] text-bone/60">
                {sample.repo} · {sample.status}
              </p>
            </div>
          ))}
        </div>
      ) : null}
    </Shell>
  );
}

function IdentityChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "identity");
  const reduceMotion = useReducedMotion();

  return (
    <Shell>
      <div className="grid w-full max-w-full items-center gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10">
        <motion.div
          className="mx-auto w-full max-w-[280px] sm:max-w-[320px]"
          initial={reduceMotion ? false : { scale: 0.92, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.7 }}
        >
          <DeveloperEmblem data={data} size={300} className="h-auto w-full" />
        </motion.div>
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] opacity-70">
            Developer identity
          </p>
          <h1 className="mt-2 font-display text-[clamp(2.2rem,6vw,4.5rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
            {meta?.headline ?? data.archetype.title}
          </h1>
          <p className="mt-4 max-w-xl font-serif text-xl italic leading-8">
            {data.narrative.identityNarrative}
          </p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {(meta?.beats ?? [])
              .slice(0, 4)
              .map((beat) => (
                <li
                  key={beat}
                  className="border border-ink/30 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em]"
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
      <h1 className="max-w-4xl font-display text-[clamp(2.2rem,6.5vw,4.5rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
        {meta?.headline ?? "Collectibles unlocked."}
      </h1>
      <p className="max-w-2xl font-serif text-xl italic leading-8 text-bone/90">{meta?.support}</p>
      <ul className="grid w-full max-w-4xl gap-4 sm:grid-cols-2">
        {data.achievements.map((item) => (
          <li
            key={item.id}
            className="flex gap-4 border border-bone/15 bg-ink-soft/40 p-4"
          >
            <AchievementMedal id={item.id} title={item.title} size={72} />
            <div className="min-w-0">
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
  return (
    <Shell>
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] opacity-70">Interest shift</p>
      <h1 className="max-w-4xl font-display text-[clamp(2.2rem,6.5vw,4.5rem)] font-extrabold leading-[0.94] tracking-[-0.05em]">
        {meta?.headline ?? interest?.headline ?? "How interests moved."}
      </h1>
      <p className="max-w-2xl font-serif text-xl italic leading-8">
        {meta?.support ?? interest?.support}
      </p>
      <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
        {interest?.gained.length ? (
          <div className="border border-ink/15 p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] opacity-60">Gained</p>
            <p className="mt-2 font-display text-2xl font-bold">{interest.gained.join(", ")}</p>
          </div>
        ) : null}
        {interest?.revisited.length ? (
          <div className="border border-ink/15 p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] opacity-60">Revisited</p>
            <p className="mt-2 font-display text-2xl font-bold">
              {interest.revisited.slice(0, 4).join(", ")}
            </p>
          </div>
        ) : null}
      </div>
    </Shell>
  );
}

function EmptyChapter({ data }: { data: WrapData }) {
  const meta = chapterMeta(data, "empty");
  return (
    <Shell>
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
