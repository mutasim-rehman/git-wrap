"use client";

import { CountUp } from "@/components/CountUp";
import type { SlideId, WrapData } from "@/lib/types";
import { languageColor } from "@/lib/wrap/languages";
import { monthlyTotals } from "@/lib/wrap/series";
import { formatNumber, monthName } from "@/lib/format";
import { wrapContributionTotal } from "@/lib/wrap/totals";
import { IntelligenceSlide } from "./IntelligenceSlides";
import { ChapterSlide, chapterSurfaceClass } from "./StoryChapters";

function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-mono text-[11px] uppercase tracking-[0.28em] opacity-70">
      {children}
    </p>
  );
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: number | null | undefined;
}) {
  if (value == null || value === 0) return null;
  return (
    <div className="border-t border-current/20 pt-3">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] opacity-70">
        {label}
      </p>
      <p className="mt-1 font-display text-3xl font-bold">{formatNumber(value)}</p>
    </div>
  );
}

const STORY_CHAPTERS = new Set<SlideId>([
  "opening",
  "evolution",
  "peak-week",
  "universe",
  "opensource",
  "identity",
  "coding-twin",
  "achievements",
  "interest",
  "empty",
]);

export function SlideView({
  id,
  data,
}: {
  id: SlideId;
  data: WrapData;
}) {
  if (STORY_CHAPTERS.has(id)) {
    return <ChapterSlide id={id} data={data} />;
  }

  switch (id) {
    case "activity":
      return <ActivitySlide data={data} />;
    case "rhythm":
      return <RhythmSlide data={data} />;
    case "cadence":
      return <CadenceSlide data={data} />;
    case "languages":
      return <LanguagesSlide data={data} />;
    case "shipped":
      return <ShippedSlide data={data} />;
    case "collab":
      return <CollabSlide data={data} />;
    case "archetype":
      return <ArchetypeSlide data={data} />;
    case "waveform":
    case "galaxy":
    case "constellation":
    case "fingerprint":
    case "insight":
      return <IntelligenceSlide id={id} data={data} />;
    case "finale":
      return null;
    default:
      return null;
  }
}

export function slideTheme(id: SlideId): string {
  if (STORY_CHAPTERS.has(id) || id === "finale") {
    if (id === "finale") return "bg-ink text-bone";
    return chapterSurfaceClass(id);
  }
  switch (id) {
    case "activity":
      return "bg-acid text-ink";
    case "rhythm":
      return "bg-vermilion text-bone";
    case "cadence":
      return "bg-cobalt text-bone";
    case "languages":
      return "bg-paper text-ink";
    case "shipped":
      return "bg-ink text-bone";
    case "collab":
      return "bg-bone text-ink";
    case "archetype":
      return "bg-ink text-acid";
    default:
      return "bg-ink text-bone";
  }
}

function ActivitySlide({ data }: { data: WrapData }) {
  const total = wrapContributionTotal(data) ?? 0;
  return (
    <div className="flex h-full flex-col justify-end gap-6 pb-4">
      <Kicker>Verified total</Kicker>
      <p className="font-display text-7xl font-extrabold tracking-[-0.06em]">
        <CountUp value={total} />
      </p>
      <div className="grid grid-cols-2 gap-4">
        <Metric label="Commits" value={data.contributions.commits} />
        <Metric label="Pull requests" value={data.contributions.pullRequests} />
        <Metric label="Issues" value={data.contributions.issues} />
        <Metric label="Reviews" value={data.contributions.reviews} />
      </div>
    </div>
  );
}

function RhythmSlide({ data }: { data: WrapData }) {
  const rhythm = data.rhythm;
  if (!rhythm) return null;
  return (
    <div className="flex h-full flex-col justify-end gap-5 pb-4">
      <Kicker>Rhythm</Kicker>
      <p className="font-display text-5xl font-extrabold tracking-[-0.04em]">
        {rhythm.longestStreak}-day streak
      </p>
      <div className="grid grid-cols-2 gap-4">
        <Metric label="Active days" value={rhythm.activeDays} />
        <Metric label="Current streak" value={rhythm.currentStreak} />
      </div>
    </div>
  );
}

function CadenceSlide({ data }: { data: WrapData }) {
  const months = monthlyTotals(data.contributions.days);
  const peak = Math.max(...months, 1);
  return (
    <div className="flex h-full flex-col justify-end gap-5 pb-4">
      <Kicker>Cadence</Kicker>
      <div className="flex h-40 items-end gap-1">
        {months.map((count, index) => (
          <div key={monthName(index)} className="flex flex-1 flex-col items-center gap-2">
            <div
              className="w-full bg-current/80"
              style={{ height: `${(count / peak) * 100}%`, minHeight: count > 0 ? 4 : 0 }}
            />
            <span className="font-mono text-[9px] opacity-60">{monthName(index).slice(0, 1)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LanguagesSlide({ data }: { data: WrapData }) {
  return (
    <div className="flex h-full flex-col justify-end gap-5 pb-4">
      <Kicker>Languages</Kicker>
      <ul className="space-y-3">
        {data.languages.slice(0, 6).map((language) => (
          <li key={language.name} className="flex items-center gap-3">
            <span
              className="h-3 w-3 shrink-0"
              style={{ background: languageColor(language.name, language.color) }}
            />
            <span className="min-w-0 flex-1 font-display text-lg font-bold">{language.name}</span>
            <span className="font-mono text-sm opacity-70">
              {Math.round(language.share * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ShippedSlide({ data }: { data: WrapData }) {
  return (
    <div className="flex h-full flex-col justify-end gap-5 pb-4">
      <Kicker>Shipped</Kicker>
      <p className="font-display text-5xl font-extrabold">
        {data.shipped.newRepos.length} new repos
      </p>
      <ul className="space-y-2">
        {data.shipped.newRepos.slice(0, 5).map((repo) => (
          <li key={repo.fullName} className="font-display text-lg font-semibold">
            {repo.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

function CollabSlide({ data }: { data: WrapData }) {
  const pr = data.collaboration.pullRequestStatus;
  return (
    <div className="flex h-full flex-col justify-end gap-5 pb-4">
      <Kicker>Collaboration</Kicker>
      <div className="grid grid-cols-2 gap-4">
        <Metric label="Submitted" value={pr?.submitted ?? data.collaboration.pullRequests} />
        <Metric label="Merged" value={pr?.merged ?? data.collaboration.mergedPullRequests} />
        <Metric label="Open" value={pr?.open} />
        <Metric label="Closed" value={pr?.closed} />
      </div>
    </div>
  );
}

function ArchetypeSlide({ data }: { data: WrapData }) {
  return (
    <div className="flex h-full flex-col justify-end gap-5 pb-4">
      <Kicker>Archetype</Kicker>
      <p className="font-display text-5xl font-extrabold">{data.archetype.title}</p>
      <p className="font-serif text-xl italic">{data.archetype.tagline}</p>
    </div>
  );
}
