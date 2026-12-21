import type { ContributionDay, RepoSummary } from "@/lib/types";
import { computeRhythm } from "@/lib/wrap/rhythm";
import type { YoyReport } from "./types";
import { weeklySeries } from "./weeks";

function languagesOf(repos: RepoSummary[], year: number): string[] {
  return [
    ...new Set(
      repos
        .filter((repo) => !repo.fork && repo.createdAt.startsWith(String(year)) && repo.language)
        .map((repo) => repo.language as string),
    ),
  ];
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
    deltas: [],
    previousWeeks: null,
    languageShift: null,
    evidence: null,
  };
  if (!input.previousDays?.length || input.previousTotal == null) return unavailable;

  const currentTotal = input.currentDays.reduce((sum, day) => sum + day.count, 0);
  if (currentTotal <= 0 && input.previousTotal <= 0) return unavailable;

  const currentRhythm = computeRhythm(input.currentDays);
  const previousRhythm = computeRhythm(input.previousDays);
  const currentNew = input.repos.filter(
    (repo) => !repo.fork && repo.createdAt.startsWith(String(input.year)),
  ).length;
  const previousNew = input.repos.filter(
    (repo) => !repo.fork && repo.createdAt.startsWith(String(previousYear)),
  ).length;

  const deltas = [
    {
      metric: "Contributions",
      current: currentTotal,
      previous: input.previousTotal,
      delta: currentTotal - input.previousTotal,
    },
    {
      metric: "Active days",
      current: currentRhythm?.activeDays ?? 0,
      previous: previousRhythm?.activeDays ?? 0,
      delta: (currentRhythm?.activeDays ?? 0) - (previousRhythm?.activeDays ?? 0),
    },
    {
      metric: "Longest streak",
      current: currentRhythm?.longestStreak ?? 0,
      previous: previousRhythm?.longestStreak ?? 0,
      delta: (currentRhythm?.longestStreak ?? 0) - (previousRhythm?.longestStreak ?? 0),
    },
    {
      metric: "New original repos",
      current: currentNew,
      previous: previousNew,
      delta: currentNew - previousNew,
    },
  ];

  const currentLangs = languagesOf(input.repos, input.year);
  const previousLangs = languagesOf(input.repos, previousYear);
  const languageShift =
    currentLangs.length >= 2 && previousLangs.length >= 2
      ? {
          gained: currentLangs.filter((name) => !previousLangs.includes(name)),
          lost: previousLangs.filter((name) => !currentLangs.includes(name)),
        }
      : null;

  return {
    available: true,
    previousYear,
    deltas,
    previousWeeks: weeklySeries(input.previousDays).map((week) => week.count),
    languageShift,
    evidence: {
      method:
        "Prior-year contributions come from the same calendar source as the selected year. New-repository counts use creation dates on the fetched repository list. Language shift compares primary languages of original repositories created in each year, and only when each year has at least two such languages.",
      sampleSize: input.previousDays.length,
      dataCoverage: Math.min(1, input.previousDays.length / 365),
      confidence: input.previousDays.length >= 360 ? "high" : "medium",
      observation: `Contributions moved from ${input.previousTotal} in ${previousYear} to ${currentTotal} in ${input.year}.`,
      interpretation:
        "These are year-over-year differences in verified counts. They are not a ranking against other developers.",
    },
  };
}
