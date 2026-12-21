import type { ContributionDay, RepoSummary } from "@/lib/types";
import { computeRhythm } from "@/lib/wrap/rhythm";
import { round1 } from "./stats";
import type { YoyDelta, YoyReport } from "./types";
import { weeklySeries } from "./weeks";

function monthDay(iso: string): string {
  return iso.slice(5, 10);
}

function sumCounts(days: ContributionDay[]): number {
  return days.reduce((total, day) => total + day.count, 0);
}

function extremeDate(days: ContributionDay[], which: "min" | "max"): string {
  return days.reduce(
    (best, day) => (which === "min" ? (day.date < best ? day.date : best) : day.date > best ? day.date : best),
    days[0]?.date ?? "",
  );
}

function languagesOf(repos: RepoSummary[], year: number, cutoff: string | null): string[] {
  return [
    ...new Set(
      repos
        .filter((repo) => {
          if (repo.fork || !repo.language || !repo.createdAt.startsWith(String(year))) return false;
          if (cutoff && monthDay(repo.createdAt) > cutoff) return false;
          return true;
        })
        .map((repo) => repo.language as string),
    ),
  ];
}

function delta(metric: string, current: number, previous: number): YoyDelta {
  return {
    metric,
    current,
    previous,
    delta: current - previous,
    percent: previous > 0 ? round1(((current - previous) / previous) * 100) : null,
  };
}

export function analyzeYoy(input: {
  year: number;
  currentDays: ContributionDay[];
  previousDays: ContributionDay[] | null;
  previousTotal: number | null;
  repos: RepoSummary[];
}): YoyReport {
  const previousYear = input.year - 1;
  const unavailable: YoyReport = {
    available: false,
    previousYear,
    comparison: null,
    window: null,
    deltas: [],
    previousWeeks: null,
    languageShift: null,
    evidence: null,
  };

  const current = input.currentDays.filter((day) => day.date.startsWith(String(input.year)));
  const previous = (input.previousDays ?? []).filter((day) => day.date.startsWith(String(previousYear)));
  if (!current.length || !previous.length) return unavailable;

  const currentFrom = extremeDate(current, "min");
  const currentTo = extremeDate(current, "max");
  const cutoff = monthDay(currentTo);
  const previousMax = extremeDate(previous, "max");
  const aligned = monthDay(previousMax) >= cutoff;

  const currentSlice = current.filter((day) => monthDay(day.date) <= cutoff);
  const previousSlice = aligned
    ? previous.filter((day) => monthDay(day.date) <= cutoff)
    : previous;
  const currentTotal = sumCounts(currentSlice);
  const previousWindowTotal = sumCounts(previousSlice);
  if (currentTotal <= 0 && previousWindowTotal <= 0) return unavailable;

  const comparison = aligned ? "aligned-window" : "full-year";
  const previousFrom = extremeDate(previousSlice, "min");
  const previousTo = extremeDate(previousSlice, "max");
  const note = aligned
    ? `Matched window: ${input.year} ${currentFrom} through ${currentTo} against ${previousYear} ${previousFrom} through ${previousTo}. Totals are sums of those days, not the prior full-year headline.`
    : `Only full-year totals exist for the overlap. Prior-year days end ${previousMax}, which is before the current cutoff ${currentTo}, so this comparison is not apples-to-apples and should not be read as a year-to-date change.`;

  const currentRhythm = computeRhythm(currentSlice);
  const previousRhythm = computeRhythm(previousSlice);
  const currentNew = input.repos.filter(
    (repo) => !repo.fork && repo.createdAt.startsWith(String(input.year)) && monthDay(repo.createdAt) <= cutoff,
  ).length;
  const previousNew = input.repos.filter((repo) => {
    if (repo.fork || !repo.createdAt.startsWith(String(previousYear))) return false;
    if (aligned && monthDay(repo.createdAt) > cutoff) return false;
    return true;
  }).length;

  const deltas = [
    delta("Contributions", currentTotal, previousWindowTotal),
    delta("Active days", currentRhythm?.activeDays ?? 0, previousRhythm?.activeDays ?? 0),
    delta("Longest streak", currentRhythm?.longestStreak ?? 0, previousRhythm?.longestStreak ?? 0),
    delta("New original repos", currentNew, previousNew),
  ];

  const currentLangs = languagesOf(input.repos, input.year, cutoff);
  const previousLangs = languagesOf(input.repos, previousYear, aligned ? cutoff : null);
  const languageShift =
    currentLangs.length >= 2 && previousLangs.length >= 2
      ? {
          gained: currentLangs.filter((name) => !previousLangs.includes(name)),
          lost: previousLangs.filter((name) => !currentLangs.includes(name)),
        }
      : null;

  const expected = aligned ? currentSlice.length : Math.max(currentSlice.length, previousSlice.length);
  const dataCoverage = expected > 0 ? Math.min(currentSlice.length, previousSlice.length) / expected : 0;

  return {
    available: true,
    previousYear,
    comparison,
    window: { currentFrom, currentTo, previousFrom, previousTo, note },
    deltas,
    previousWeeks: weeklySeries(previousSlice).map((week) => week.count),
    languageShift,
    evidence: {
      method: `${note} New-repository counts use creation dates inside the same month-day cutoff when the windows align. Language shift compares primary languages of original repositories created in each window, and only when each window has at least two such languages. The prior full-year total argument is ignored once daily counts exist.`,
      sampleSize: previousSlice.length,
      dataCoverage,
      confidence: !aligned ? "low" : previousSlice.length >= 300 && currentSlice.length >= 300 ? "high" : "medium",
      observation: `Contributions moved from ${previousWindowTotal} to ${currentTotal} (${deltas[0].percent == null ? "n/a" : `${deltas[0].percent > 0 ? "+" : ""}${deltas[0].percent}%`}) using a ${comparison === "aligned-window" ? "matched" : "full-year"} comparison.`,
      interpretation: aligned
        ? "These are year-over-year differences on the same calendar window. They are not a ranking against other developers."
        : "The windows do not match, so the difference mixes a partial year with a longer prior year.",
    },
  };
}
