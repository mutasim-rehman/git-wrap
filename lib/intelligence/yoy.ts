import type { ContributionDay, RepoSummary } from "@/lib/types";
import { yearRange } from "@/lib/validate";
import { mirrorPriorDate } from "@/lib/wrap/snapshot";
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

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Human label: `Jan 1–Dec 22, 2025`. Never invents Dec 31 for an incomplete window. */
export function formatWindowSpan(fromDate: string, toDate: string, year: number): string {
  const fromParts = fromDate.split("-").map(Number);
  const toParts = toDate.split("-").map(Number);
  const fromMonth = MONTHS[(fromParts[1] ?? 1) - 1] ?? "Jan";
  const toMonth = MONTHS[(toParts[1] ?? 1) - 1] ?? "Jan";
  const fromDay = fromParts[2] ?? 1;
  const toDay = toParts[2] ?? 1;
  if (fromMonth === toMonth) {
    return `${fromMonth} ${fromDay}–${toDay}, ${year}`;
  }
  return `${fromMonth} ${fromDay}–${toMonth} ${toDay}, ${year}`;
}

/** Matched YTD copy used in Story beats and Analytics notes. */
export function formatMatchedWindowLabel(
  currentFrom: string,
  currentTo: string,
  currentYear: number,
  previousFrom: string,
  previousTo: string,
  previousYear: number,
): string {
  return `${formatWindowSpan(previousFrom, previousTo, previousYear)} vs. ${formatWindowSpan(currentFrom, currentTo, currentYear)}`;
}

function sliceByInclusiveWindow(
  days: ContributionDay[],
  fromDate: string,
  toDate: string,
): ContributionDay[] {
  return days.filter((day) => day.date >= fromDate && day.date <= toDate);
}

/**
 * Year-over-year comparison on an exact calendar window.
 *
 * When `year` is the current (incomplete) year, prior-year totals are summed
 * strictly over Jan 1 → the same month/day as `yearRange(...).toDate`
 * (leap-day clamped). Incomplete years never compare against a full Dec 31 prior.
 */
export function analyzeYoy(input: {
  year: number;
  currentDays: ContributionDay[];
  previousDays: ContributionDay[] | null;
  previousTotal: number | null;
  repos: RepoSummary[];
  /** Report "as of" instant — Date or ISO string. Controls incomplete-year cutoff. */
  asOf?: Date | string;
}): YoyReport {
  const asOf =
    input.asOf instanceof Date
      ? input.asOf
      : input.asOf
        ? new Date(input.asOf)
        : new Date();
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

  const range = yearRange(input.year, asOf);
  const currentFrom = range.fromDate;
  const currentTo = range.toDate;
  const previousFrom = `${previousYear}-01-01`;
  const previousTo = mirrorPriorDate(currentTo, previousYear);
  const incompleteYear =
    asOf.getUTCFullYear() === input.year && currentTo < `${input.year}-12-31`;

  const currentAll = input.currentDays.filter((day) => day.date.startsWith(String(input.year)));
  const previousAll = (input.previousDays ?? []).filter((day) =>
    day.date.startsWith(String(previousYear)),
  );
  if (!currentAll.length || !previousAll.length) return unavailable;

  // Always slice both sides to the official calendar window — never activity extremes.
  const currentSlice = sliceByInclusiveWindow(currentAll, currentFrom, currentTo);
  const previousSlice = sliceByInclusiveWindow(previousAll, previousFrom, previousTo);

  const currentTotal = sumCounts(currentSlice);
  const previousWindowTotal = sumCounts(previousSlice);
  if (currentTotal <= 0 && previousWindowTotal <= 0) return unavailable;

  // Incomplete years ALWAYS use the matched YTD window. Full prior-year totals
  // are never substituted, even when prior daily coverage is sparse.
  const priorCoverageEnds = previousAll.reduce(
    (max, day) => (day.date > max ? day.date : max),
    previousAll[0]?.date ?? previousFrom,
  );
  const priorCoversWindow = priorCoverageEnds >= previousTo;
  const comparison =
    incompleteYear || priorCoversWindow || currentTo.endsWith("-12-31")
      ? "aligned-window"
      : "full-year";

  // Safety: incomplete years must never claim Dec 31 endpoints.
  if (incompleteYear && (currentTo.endsWith("-12-31") || previousTo.endsWith("-12-31"))) {
    throw new Error(
      `Incomplete year ${input.year} produced a Dec 31 YoY endpoint (${currentTo} / ${previousTo}).`,
    );
  }

  const matchedLabel = formatMatchedWindowLabel(
    currentFrom,
    currentTo,
    input.year,
    previousFrom,
    previousTo,
    previousYear,
  );
  const note =
    comparison === "aligned-window"
      ? `Matched window ${matchedLabel}. Totals are sums of those calendar days, not a prior full-year headline.`
      : `Prior-year days end ${priorCoverageEnds}, before the current cutoff ${currentTo}, so coverage is partial — still sliced to ${matchedLabel}, never a Dec 31 full-year substitute.`;

  const cutoff = monthDay(currentTo);
  const currentRhythm = computeRhythm(currentSlice);
  const previousRhythm = computeRhythm(previousSlice);
  const currentNew = input.repos.filter(
    (repo) =>
      !repo.fork &&
      repo.createdAt.startsWith(String(input.year)) &&
      monthDay(repo.createdAt) <= cutoff,
  ).length;
  const previousNew = input.repos.filter((repo) => {
    if (repo.fork || !repo.createdAt.startsWith(String(previousYear))) return false;
    if (monthDay(repo.createdAt) > cutoff) return false;
    return true;
  }).length;

  const deltas = [
    delta("Contributions", currentTotal, previousWindowTotal),
    delta("Active days", currentRhythm?.activeDays ?? 0, previousRhythm?.activeDays ?? 0),
    delta("Longest streak", currentRhythm?.longestStreak ?? 0, previousRhythm?.longestStreak ?? 0),
    delta("New original repos", currentNew, previousNew),
  ];

  const currentLangs = languagesOf(input.repos, input.year, cutoff);
  const previousLangs = languagesOf(input.repos, previousYear, cutoff);
  const languageShift =
    currentLangs.length >= 2 && previousLangs.length >= 2
      ? {
          gained: currentLangs.filter((name) => !previousLangs.includes(name)),
          lost: previousLangs.filter((name) => !currentLangs.includes(name)),
        }
      : null;

  const expectedDays = Math.max(1, currentSlice.length);
  const dataCoverage = Math.min(1, previousSlice.length / expectedDays);

  return {
    available: true,
    previousYear,
    comparison,
    window: { currentFrom, currentTo, previousFrom, previousTo, note },
    deltas,
    previousWeeks: weeklySeries(previousSlice).map((week) => week.count),
    languageShift,
    evidence: {
      method: `${note} New-repository counts use creation dates inside the same month-day cutoff. Language shift compares primary languages of original repositories created in each window (a classification of repos, not a measure of developer proficiency), and only when each window has at least two such languages. The prior full-year total argument is ignored once daily counts exist.`,
      sampleSize: previousSlice.length,
      dataCoverage,
      confidence:
        comparison !== "aligned-window"
          ? "low"
          : previousSlice.length >= 300 && currentSlice.length >= 300
            ? "high"
            : "medium",
      observation: `Contributions moved from ${previousWindowTotal} to ${currentTotal} (${deltas[0].percent == null ? "n/a" : `${deltas[0].percent > 0 ? "+" : ""}${deltas[0].percent}%`}) using a matched calendar window.`,
      interpretation:
        "These are year-over-year differences on the same calendar dates. They are not a ranking against other developers.",
    },
  };
}
