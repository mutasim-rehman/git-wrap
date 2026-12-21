"use client";

import { CountUp } from "@/components/CountUp";
import { formatNumber } from "@/lib/format";
import type { SlideId, WrapData } from "@/lib/types";
import { languageColor } from "@/lib/wrap/languages";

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

export function SlideView({
  id,
  data,
}: {
  id: SlideId;
  data: WrapData;
}) {
  switch (id) {
    case "opening":
      return <OpeningSlide data={data} />;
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
    case "achievements":
      return <AchievementsSlide data={data} />;
    case "empty":
      return <EmptySlide data={data} />;
    case "finale":
      return null;
    default:
      return null;
  }
}

export function slideTheme(id: SlideId): string {
  switch (id) {
    case "opening":
      return "bg-ink text-bone";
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
    case "achievements":
      return "bg-paper text-ink";
    case "empty":
      return "bg-ink text-bone";
    case "finale":
      return "bg-ink text-bone";
  }
}

function OpeningSlide({ data }: { data: WrapData }) {
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker>Your {data.year} on GitHub</Kicker>
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={data.profile.avatarUrl}
          alt=""
          className="h-24 w-24 border-2 border-acid object-cover sm:h-28 sm:w-28"
        />
        <h2 className="mt-6 font-display text-5xl font-extrabold leading-[0.9] tracking-[-0.05em] sm:text-6xl">
          {data.profile.name || data.profile.login}
        </h2>
        <p className="mt-3 font-mono text-lg text-acid">@{data.profile.login}</p>
        <p className="mt-5 max-w-md font-serif text-2xl italic leading-snug text-paper">
          {data.profile.bio || data.tenureLabel}
        </p>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs uppercase tracking-[0.16em] text-bone/70">
        <span>{data.tenureLabel}</span>
        {data.profile.location ? <span>{data.profile.location}</span> : null}
        <span>{formatNumber(data.profile.followers)} followers</span>
      </div>
    </div>
  );
}

function ActivitySlide({ data }: { data: WrapData }) {
  const total = data.contributions.total ?? 0;
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker>Total activity</Kicker>
      <div>
        <p className="font-serif text-2xl italic">You showed up</p>
        <CountUp
          value={total}
          className="mt-2 block max-w-full overflow-visible font-display text-[clamp(4.2rem,16vw,8.5rem)] font-extrabold leading-[0.82] tracking-[-0.07em]"
        />
        <p className="mt-3 font-display text-2xl font-semibold">
          contributions in {data.year}
        </p>
      </div>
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
  const rhythm = data.rhythm!;
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker>Coding rhythm</Kicker>
      <div>
        <p className="font-serif text-2xl italic text-bone/90">Longest streak</p>
        <p className="font-display text-[clamp(5rem,18vw,9.5rem)] font-extrabold leading-[0.8] tracking-[-0.07em]">
          {rhythm.longestStreak}
        </p>
        <p className="font-display text-2xl font-semibold">days in a row</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Metric label="Active days" value={rhythm.activeDays} />
        <div className="border-t border-current/20 pt-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] opacity-70">
            Peak month
          </p>
          <p className="mt-1 font-display text-3xl font-bold">
            {rhythm.mostProductiveMonth?.name ?? "—"}
          </p>
        </div>
        <div className="border-t border-current/20 pt-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] opacity-70">
            Peak weekday
          </p>
          <p className="mt-1 font-display text-3xl font-bold">
            {rhythm.peakWeekday?.name ?? "—"}
          </p>
        </div>
        <Metric label="Current streak" value={rhythm.currentStreak} />
      </div>
    </div>
  );
}

function CadenceGraphic({
  days,
}: {
  days: WrapData["contributions"]["days"];
  max: number;
}) {
  const months = Array.from({ length: 12 }, (_, month) => {
    const count = days
      .filter((day) => Number(day.date.slice(5, 7)) === month + 1)
      .reduce((sum, day) => sum + day.count, 0);
    return { month, count, label: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"][month] };
  });
  const peak = Math.max(...months.map((item) => item.count), 1);

  return (
    <div className="mt-8 flex flex-1 flex-col justify-end">
      <div className="flex h-[42%] items-end gap-1.5 sm:gap-2">
        {months.map((item) => (
          <div key={item.month} className="flex h-full flex-1 flex-col justify-end">
            <div
              className="w-full bg-bone"
              style={{
                height: `${Math.max(item.count ? 8 : 2, (item.count / peak) * 100)}%`,
                opacity: item.count ? 0.35 + (item.count / peak) * 0.65 : 0.15,
              }}
              title={`${item.label}: ${item.count}`}
            />
            <span className="mt-2 text-center font-mono text-[10px] text-bone/70">
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CadenceSlide({ data }: { data: WrapData }) {
  const days = data.contributions.days;
  const max = Math.max(...days.map((day) => day.count), 1);
  return (
    <div className="flex h-full flex-col">
      <Kicker>Contribution cadence</Kicker>
      <h2 className="mt-4 font-display text-4xl font-extrabold leading-none tracking-[-0.04em] sm:text-5xl">
        The shape of
        <span className="block font-serif italic font-normal">your year.</span>
      </h2>
      <CadenceGraphic days={days} max={max} />
      <p className="mt-6 font-mono text-[11px] uppercase leading-5 tracking-[0.14em] text-bone/80">
        {data.rhythm?.busiestDay
          ? `Loudest day · ${data.rhythm.busiestDay.date} · ${data.rhythm.busiestDay.count} contributions`
          : "Daily counts from the GitHub contribution calendar"}
      </p>
    </div>
  );
}

function LanguagesSlide({ data }: { data: WrapData }) {
  const top = data.languages[0];
  return (
    <div className="flex h-full flex-col">
      <Kicker>Language palette</Kicker>
      <h2 className="mt-4 font-display text-5xl font-extrabold leading-[0.9] tracking-[-0.05em]">
        {top?.name}
        <span className="mt-2 block font-serif text-3xl italic font-normal">
          led the year.
        </span>
      </h2>
      <div className="mt-8 flex flex-1 flex-col justify-end gap-3">
        {data.languages.map((language, index) => (
          <div key={language.name} className="flex items-end gap-3">
            <span className="w-8 font-mono text-xs opacity-60">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="flex-1">
              <div className="mb-1 flex items-baseline justify-between gap-3">
                <span className="font-display text-xl font-bold">{language.name}</span>
                <span className="font-mono text-xs">
                  {Math.round(language.share * 100)}% · {language.repos}{" "}
                {language.repos === 1 ? "repo" : "repos"}
                </span>
              </div>
              <div className="h-4 bg-ink/10">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.max(8, language.share * 100)}%`,
                    background: languageColor(language.name, language.color),
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ShippedSlide({ data }: { data: WrapData }) {
  const featured = data.shipped.newRepos[0] ?? data.shipped.topRepos[0];
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker>What you shipped</Kicker>
      <div>
        <p className="font-serif text-2xl italic text-paper">
          {data.shipped.newRepos.length
            ? `${data.shipped.newRepos.length} new original ${
                data.shipped.newRepos.length === 1 ? "repo" : "repos"
              }`
            : "Highest-impact repositories"}
        </p>
        <h2 className="mt-3 break-words font-display text-4xl font-extrabold leading-[0.95] tracking-[-0.04em] sm:text-5xl">
          {featured?.name}
        </h2>
        {featured?.description ? (
          <p className="mt-4 max-w-md text-base leading-7 text-bone/70">
            {featured.description}
          </p>
        ) : null}
        {featured ? (
          <p className="mt-4 font-mono text-sm text-acid">
            {formatNumber(featured.stars)} stars
            {featured.language ? ` · ${featured.language}` : ""}
          </p>
        ) : null}
      </div>
      <ul className="space-y-2">
        {(data.shipped.newRepos.length ? data.shipped.newRepos : data.shipped.topRepos)
          .slice(0, 4)
          .map((repo) => (
            <li
              key={repo.fullName}
              className="flex items-baseline justify-between gap-4 border-t border-bone/15 pt-2"
            >
              <span className="truncate font-display text-lg">{repo.name}</span>
              <span className="font-mono text-xs text-bone/60">
                {formatNumber(repo.stars)} ★
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}

function CollabSlide({ data }: { data: WrapData }) {
  const collab = data.collaboration;
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker>Open source & collaboration</Kicker>
      <div>
        <p className="font-serif text-2xl italic">Pull requests opened</p>
        <p className="font-display text-[clamp(4.5rem,16vw,8.5rem)] font-extrabold leading-[0.82] tracking-[-0.07em]">
          {formatNumber(collab.pullRequests ?? 0)}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Metric label="Merged" value={collab.mergedPullRequests} />
        <Metric label="Issues opened" value={collab.issues} />
        <Metric label="Reviews" value={collab.reviews} />
        <Metric label="External PRs" value={collab.externalPullRequests} />
      </div>
      {collab.externalRepos.length ? (
        <p className="font-mono text-xs leading-6 opacity-70">
          Also contributed to {collab.externalRepos.slice(0, 3).join(" · ")}
        </p>
      ) : null}
    </div>
  );
}

function ArchetypeSlide({ data }: { data: WrapData }) {
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker>Developer archetype</Kicker>
      <div>
        <h2 className="font-display text-5xl font-extrabold leading-[0.88] tracking-[-0.05em] sm:text-6xl">
          {data.archetype.title}
        </h2>
        <p className="mt-5 max-w-md font-serif text-2xl italic leading-snug text-bone">
          {data.archetype.tagline}
        </p>
        <p className="mt-4 max-w-md text-sm leading-6 text-acid/80">
          {data.archetype.rationale}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {data.archetype.signals.map((signal) => (
          <div key={signal.label} className="border-t border-acid/30 pt-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-acid/70">
              {signal.label}
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-bone">
              {signal.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function AchievementsSlide({ data }: { data: WrapData }) {
  return (
    <div className="flex h-full flex-col">
      <Kicker>{data.year} achievements</Kicker>
      <h2 className="mt-4 font-display text-4xl font-extrabold tracking-[-0.04em]">
        Earned, not invented.
      </h2>
      <div className="mt-8 grid flex-1 grid-cols-1 content-start gap-3 sm:grid-cols-2">
        {data.achievements.map((badge) => (
          <article key={badge.id} className="border border-ink/15 bg-bone/40 p-4">
            <p className="font-display text-xl font-bold">{badge.title}</p>
            <p className="mt-2 text-sm leading-6 opacity-75">{badge.description}</p>
            <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em]">
              {badge.evidence}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

function EmptySlide({ data }: { data: WrapData }) {
  return (
    <div className="flex h-full flex-col justify-between">
      <Kicker>{data.year} was quiet</Kicker>
      <div>
        <h2 className="font-display text-5xl font-extrabold leading-[0.9] tracking-[-0.05em]">
          No public
          <span className="block text-acid">trail yet.</span>
        </h2>
        <p className="mt-6 max-w-md font-serif text-2xl italic leading-snug text-paper">
          GitWrap only reports verified activity. This year has no public
          contributions or new original repositories — and that can change with
          the next commit.
        </p>
      </div>
      <p className="font-mono text-xs uppercase tracking-[0.16em] text-bone/60">
        @{data.profile.login} · {data.tenureLabel}
      </p>
    </div>
  );
}
