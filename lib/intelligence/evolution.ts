import type { ContributionDay, RepoSummary } from "@/lib/types";
import { mean, round1, stdev } from "./stats";
import type { ChangePoint, EvolutionReport, QuarterPoint } from "./types";
import { coverage, weeklySeries } from "./weeks";

const MIN_SIDE_WEEKS = 8;
const MIN_TOTAL = 40;

function quarterOf(date: string): 1 | 2 | 3 | 4 {
  const month = Number(date.slice(5, 7));
  if (month <= 3) return 1;
  if (month <= 6) return 2;
  if (month <= 9) return 3;
  return 4;
}

function detectChangePoint(weeks: { start: string; count: number }[]): ChangePoint | null {
  if (weeks.length < MIN_SIDE_WEEKS * 2) return null;
  let best: ChangePoint | null = null;
  let bestScore = 0;

  for (let split = MIN_SIDE_WEEKS; split <= weeks.length - MIN_SIDE_WEEKS; split += 1) {
    const before = weeks.slice(0, split).map((week) => week.count);
    const after = weeks.slice(split).map((week) => week.count);
    const beforeMean = mean(before);
    const afterMean = mean(after);
    const pooled = Math.sqrt((stdev(before) ** 2 + stdev(after) ** 2) / 2) || 1;
    const score =
      (Math.abs(afterMean - beforeMean) / pooled) *
      Math.sqrt(Math.min(before.length, after.length));
    const relative =
      Math.max(beforeMean, afterMean) === 0
        ? 0
        : Math.abs(afterMean - beforeMean) / Math.max(beforeMean, afterMean);
    if (score < 3 || relative < 0.4) continue;
    if (!best || score > bestScore) {
      bestScore = score;
      best = {
        weekIndex: split,
        date: weeks[split].start,
        beforeMean: round1(beforeMean),
        afterMean: round1(afterMean),
        direction: afterMean >= beforeMean ? "up" : "down",
      };
    }
  }
  return best;
}

export function analyzeEvolution(
  days: ContributionDay[],
  repos: RepoSummary[],
  year: number,
  expectedDays: number,
): EvolutionReport {
  const weeks = weeklySeries(days);
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const quarters: QuarterPoint[] = ([1, 2, 3, 4] as const).map((quarter) => {
    const contributions = days
      .filter((day) => quarterOf(day.date) === quarter)
      .reduce((sum, day) => sum + day.count, 0);
    const launched = repos.filter(
      (repo) => !repo.fork && repo.createdAt.startsWith(String(year)) && quarterOf(repo.createdAt) === quarter,
    );
    return {
      quarter,
      contributions,
      reposLaunched: launched.length,
      languages: [...new Set(launched.map((repo) => repo.language).filter((name): name is string => Boolean(name)))],
    };
  });

  const changePoint = total >= MIN_TOTAL ? detectChangePoint(weeks) : null;

  const midpoint = `${year}-07-01`;
  const h1 = days.filter((day) => day.date < midpoint).reduce((sum, day) => sum + day.count, 0);
  const h2 = days.filter((day) => day.date >= midpoint).reduce((sum, day) => sum + day.count, 0);
  const h1Weeks = weeks.filter((week) => week.start < midpoint && week.count > 0).length;
  const h2Weeks = weeks.filter((week) => week.start >= midpoint && week.count > 0).length;
  const momentum =
    h1 >= 20 && h2 >= 20 && h1Weeks >= 4 && h2Weeks >= 4
      ? { h1, h2, ratio: round1(h2 / h1) }
      : null;

  const dataCoverage = coverage(days, expectedDays);
  const evidence =
    total >= MIN_TOTAL && weeks.length >= 16
      ? {
          method:
            "Quarter totals sum daily contribution counts. The change-point is the week split with the largest standardized mean shift, requiring at least 8 weeks on each side, a score of 3, and a 40% relative change. Momentum is second-half contributions divided by first-half contributions, and only when each half has at least 20 contributions and 4 active weeks.",
          sampleSize: weeks.length,
          dataCoverage,
          confidence: (dataCoverage >= 0.9 ? "high" : "medium") as "high" | "medium",
          observation: changePoint
            ? `Weekly average moved from ${changePoint.beforeMean} to ${changePoint.afterMean} at the week of ${changePoint.date}.`
            : "No week split met the change-point thresholds.",
          interpretation: changePoint
            ? "This is an observed shift in contribution counts. GitWrap does not infer a cause."
            : "The weekly pace did not show a strong enough inflection to report.",
        }
      : null;

  return { quarters, changePoint, momentum, evidence };
}