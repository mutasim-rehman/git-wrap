import type { ContributionDay, RepoSummary } from "@/lib/types";
import { mannWhitney, mean, permutationMeanP, round1, stdev } from "./stats";
import type { ChangePoint, EvolutionReport, QuarterPoint } from "./types";
import { coverage, weeklySeries } from "./weeks";

const MIN_SIDE_WEEKS = 6;
const MIN_TOTAL = 40;
const PERMUTATIONS = 499;

function quarterOf(date: string): 1 | 2 | 3 | 4 {
  const month = Number(date.slice(5, 7));
  if (month <= 3) return 1;
  if (month <= 6) return 2;
  if (month <= 9) return 3;
  return 4;
}

function percentLift(beforeMean: number, afterMean: number): number | null {
  if (beforeMean < 1) return null;
  return round1(((afterMean - beforeMean) / beforeMean) * 100);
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
    const test = mannWhitney(before, after);
    if (!test) continue;
    const lift = percentLift(beforeMean, afterMean);
    const fromSilence = beforeMean < 1 && afterMean >= 8 && Math.abs(test.rankBiserial) >= 0.5;
    const sharpLift = beforeMean >= 1 && lift != null && Math.abs(lift) >= 40;
    if (!fromSilence && !sharpLift) continue;
    if (Math.abs(test.rankBiserial) < 0.35) continue;
    if (test.p > 0.05) continue;
    const pooled = Math.sqrt((stdev(before) ** 2 + stdev(after) ** 2) / 2) || 1;
    const score =
      (Math.abs(test.rankBiserial) * Math.abs(afterMean - beforeMean)) /
      pooled *
      Math.sqrt(Math.min(before.length, after.length));
    if (best && score <= bestScore) continue;
    bestScore = score;
    best = {
      weekIndex: split,
      date: weeks[split].start,
      beforeMean: round1(beforeMean),
      afterMean: round1(afterMean),
      direction: afterMean >= beforeMean ? "up" : "down",
      percentLift: lift,
      beforeWeeks: before.length,
      afterWeeks: after.length,
      beforeSeries: before,
      afterSeries: after,
      mannWhitneyU: round1(test.uAfter),
      mannWhitneyP: test.p,
      rankBiserial: round1(test.rankBiserial),
      permutationP: 1,
    };
  }

  if (!best) return null;
  const before = best.beforeSeries;
  const after = best.afterSeries;
  const permutationP = permutationMeanP(before, after, PERMUTATIONS);
  if (permutationP > 0.05) return null;
  return { ...best, permutationP };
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
  const h1Days = days.filter((day) => day.date < midpoint);
  const h2Days = days.filter((day) => day.date >= midpoint);
  const h1 = h1Days.reduce((sum, day) => sum + day.count, 0);
  const h2 = h2Days.reduce((sum, day) => sum + day.count, 0);
  const h1ActiveWeeks = weeks.filter((week) => week.start < midpoint && week.count > 0).length;
  const h2ActiveWeeks = weeks.filter((week) => week.start >= midpoint && week.count > 0).length;
  const h1Daily = h1Days.length ? h1 / h1Days.length : 0;
  const h2Daily = h2Days.length ? h2 / h2Days.length : 0;
  const momentum =
    h1 >= 20 &&
    h2 >= 20 &&
    h1Days.length >= 60 &&
    h2Days.length >= 60 &&
    h1ActiveWeeks >= 4 &&
    h2ActiveWeeks >= 4 &&
    h1Daily > 0
      ? {
          h1,
          h2,
          ratio: round1(h2 / h1),
          h1Days: h1Days.length,
          h2Days: h2Days.length,
          h1Daily: round1(h1Daily),
          h2Daily: round1(h2Daily),
          rateRatio: round1(h2Daily / h1Daily),
        }
      : null;

  const dataCoverage = coverage(days, expectedDays);
  const evidence =
    total >= MIN_TOTAL && weeks.length >= 12
      ? {
          method:
            "Quarter totals sum daily contribution counts. A pace shift is the week split with the strongest mean change that also clears every gate: at least 6 weeks on each side, a 40% change in the weekly mean (or a rise from a near-zero mean), a Mann–Whitney rank-biserial effect of at least 0.35, a two-sided Mann–Whitney p-value at or below 0.05, and a conditional permutation p-value at or below 0.05 (499 shuffles of that split). The permutation p-value is conditional on the chosen split; the effect-size and percent-lift gates are what keep a scan across many splits from promoting a noisy spike. Momentum compares daily rates as well as totals, and only when each half has at least 60 observed days, 20 contributions, and 4 active weeks.",
          sampleSize: weeks.length,
          dataCoverage,
          confidence: (dataCoverage >= 0.9 ? "high" : "medium") as "high" | "medium",
          observation: changePoint
            ? changePoint.percentLift == null
              ? `Weekly average moved from ${changePoint.beforeMean} to ${changePoint.afterMean} at the week of ${changePoint.date}. Mann–Whitney p ${changePoint.mannWhitneyP.toFixed(3)}, permutation p ${changePoint.permutationP.toFixed(3)}, rank-biserial ${changePoint.rankBiserial}.`
              : `Weekly average moved from ${changePoint.beforeMean} to ${changePoint.afterMean} (${changePoint.percentLift > 0 ? "+" : ""}${changePoint.percentLift}%) at the week of ${changePoint.date}. Mann–Whitney p ${changePoint.mannWhitneyP.toFixed(3)}, permutation p ${changePoint.permutationP.toFixed(3)}, rank-biserial ${changePoint.rankBiserial}.`
            : "No week split met the change-point thresholds.",
          interpretation: changePoint
            ? "This is an observed shift in contribution counts. GitWrap does not infer a cause."
            : "The weekly pace did not show a strong enough inflection to report.",
        }
      : null;

  return { quarters, changePoint, momentum, evidence };
}
