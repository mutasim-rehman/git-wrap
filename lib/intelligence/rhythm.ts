import { weekdayName } from "@/lib/format";
import type { ContributionDay } from "@/lib/types";
import {
  coefficientOfVariation,
  gini,
  median,
  modifiedZ,
  round1,
} from "./stats";
import type { Anomaly, Comeback, InsightEvidence, RhythmPattern, RhythmReport } from "./types";
import { coverage, weeklySeries } from "./weeks";

const MIN_WEEKS = 12;
const MIN_CONTRIBUTIONS = 40;
const ANOMALY_Z = 3.5;
const QUIET_DAYS = 14;

function patternOf(input: {
  gini: number;
  cv: number;
  topShare: number;
  activeWeekShare: number;
}): RhythmPattern {
  if (input.topShare >= 0.5 || input.gini >= 0.62) return "burst";
  if (input.gini <= 0.38 && input.cv <= 0.85 && input.activeWeekShare >= 0.6) {
    return "steady";
  }
  if (input.cv >= 1.05 && input.activeWeekShare >= 0.35 && input.activeWeekShare < 0.75) {
    return "periodic";
  }
  return "mixed";
}

function findComeback(days: ContributionDay[], weeks: { count: number }[]): Comeback | null {
  if (days.length < 60) return null;
  const activeWeekMedian = median(weeks.map((week) => week.count).filter((count) => count > 0));
  if (activeWeekMedian <= 0) return null;

  let best: Comeback | null = null;
  let runStart = -1;
  for (let i = 0; i <= days.length; i += 1) {
    const quiet = i < days.length && days[i].count === 0;
    if (quiet && runStart < 0) runStart = i;
    if (!quiet && runStart >= 0) {
      const quietDays = i - runStart;
      if (quietDays >= QUIET_DAYS && i < days.length) {
        const rebound = days.slice(i, i + 7).reduce((sum, day) => sum + day.count, 0);
        if (rebound >= Math.max(8, activeWeekMedian)) {
          const candidate: Comeback = {
            quietStart: days[runStart].date,
            quietEnd: days[i - 1].date,
            quietDays,
            reboundStart: days[i].date,
            reboundCount: rebound,
          };
          if (!best || candidate.quietDays > best.quietDays) best = candidate;
        }
      }
      runStart = -1;
    }
  }
  return best;
}

export function analyzeRhythm(
  days: ContributionDay[],
  expectedDays: number,
): RhythmReport {
  const weeks = weeklySeries(days);
  const counts = weeks.map((week) => week.count);
  const total = counts.reduce((sum, count) => sum + count, 0);
  const activeWeeks = counts.filter((count) => count > 0).length;
  const dataCoverage = coverage(days, expectedDays);

  const empty: RhythmReport = {
    weeks,
    gini: null,
    cv: null,
    topWeekShare: null,
    topWeekCount: 6,
    pattern: null,
    weekendShare: null,
    peakWeekday: null,
    anomalies: [],
    peakWeekMultiple: null,
    comeback: null,
    evidence: null,
  };

  if (weeks.length < MIN_WEEKS || total < MIN_CONTRIBUTIONS || activeWeeks < 6) {
    return empty;
  }

  const giniValue = gini(counts);
  const cv = coefficientOfVariation(counts);
  const top = [...counts].sort((a, b) => b - a).slice(0, 6);
  const topShare = top.reduce((sum, count) => sum + count, 0) / total;
  const pattern =
    giniValue == null || cv == null
      ? null
      : patternOf({
          gini: giniValue,
          cv,
          topShare,
          activeWeekShare: activeWeeks / weeks.length,
        });

  const weekdayCounts = new Array<number>(7).fill(0);
  let weekend = 0;
  for (const day of days) {
    const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay();
    weekdayCounts[weekday] += day.count;
    if (weekday === 0 || weekday === 6) weekend += day.count;
  }
  const peakIndex = weekdayCounts.indexOf(Math.max(...weekdayCounts));
  const peakShare = weekdayCounts[peakIndex] / total;

  const anomalies: Anomaly[] = [];
  weeks.forEach((week) => {
    const z = modifiedZ(week.count, counts);
    if (z != null && z > ANOMALY_Z) {
      anomalies.push({ kind: "week", date: week.start, count: week.count, modifiedZ: round1(z) });
    }
  });
  const dayCounts = days.map((day) => day.count);
  days.forEach((day) => {
    const z = modifiedZ(day.count, dayCounts);
    if (z != null && z > ANOMALY_Z && day.count > 0) {
      anomalies.push({ kind: "day", date: day.date, count: day.count, modifiedZ: round1(z) });
    }
  });
  anomalies.sort((a, b) => b.modifiedZ - a.modifiedZ);

  const activeWeekMedian = median(counts.filter((count) => count > 0));
  const peakWeek = Math.max(...counts);
  const peakWeekMultiple =
    activeWeekMedian > 0 ? round1(peakWeek / activeWeekMedian) : null;

  const evidence: InsightEvidence = {
    method:
      "Weekly totals from the contribution calendar. Gini and coefficient of variation use every observed week, including zeros. Anomalies use the modified Z-score with median absolute deviation; a week or day is flagged only above 3.5.",
    sampleSize: weeks.length,
    dataCoverage,
    confidence: dataCoverage >= 0.9 && weeks.length >= 40 ? "high" : "medium",
    observation: `${Math.round(topShare * 100)}% of contributions landed in the 6 busiest weeks. Weekly Gini ${giniValue == null ? "n/a" : giniValue.toFixed(2)}, CV ${cv == null ? "n/a" : cv.toFixed(2)}.`,
    interpretation:
      pattern === "burst"
        ? "The year is concentrated in a small number of weeks."
        : pattern === "steady"
          ? "Weekly volume stayed relatively even across the observed calendar."
          : pattern === "periodic"
            ? "Active and quiet stretches alternate rather than staying flat or collapsing into a few weeks."
            : "The weekly pattern is mixed; no single rhythm label is strong enough.",
  };

  return {
    weeks,
    gini: giniValue,
    cv,
    topWeekShare: topShare,
    topWeekCount: 6,
    pattern,
    weekendShare: weekend / total,
    peakWeekday: {
      weekday: peakIndex,
      name: weekdayName(peakIndex),
      share: peakShare,
      deviation: peakShare - 1 / 7,
    },
    anomalies: anomalies.slice(0, 8),
    peakWeekMultiple,
    comeback: findComeback(days, weeks),
    evidence,
  };
}