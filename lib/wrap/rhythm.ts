import type { ContributionDay, RhythmStats } from "@/lib/types";
import { monthName, weekdayName } from "@/lib/format";

export function computeRhythm(days: ContributionDay[]): RhythmStats | null {
  if (!days.length) return null;

  let longestStreak = 0;
  let currentRun = 0;
  let activeDays = 0;
  let weekendContributions = 0;
  let weekdayContributions = 0;
  const monthCounts = new Array(12).fill(0) as number[];
  const weekdayCounts = new Array(7).fill(0) as number[];
  let busiestDay: { date: string; count: number } | null = null;

  for (const day of days) {
    const date = new Date(`${day.date}T00:00:00Z`);
    const weekday = date.getUTCDay();
    const month = date.getUTCMonth();
    monthCounts[month] += day.count;
    weekdayCounts[weekday] += day.count;
    if (weekday === 0 || weekday === 6) weekendContributions += day.count;
    else weekdayContributions += day.count;

    if (day.count > 0) {
      activeDays += 1;
      currentRun += 1;
      longestStreak = Math.max(longestStreak, currentRun);
    } else {
      currentRun = 0;
    }

    if (!busiestDay || day.count > busiestDay.count) {
      busiestDay = { date: day.date, count: day.count };
    }
  }

  let currentStreak = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (days[i].count > 0) currentStreak += 1;
    else break;
  }

  const monthMax = Math.max(...monthCounts);
  const monthIndex = monthCounts.findIndex((count) => count === monthMax);
  const weekdayMax = Math.max(...weekdayCounts);
  const weekdayIndex = weekdayCounts.findIndex((count) => count === weekdayMax);
  const monthsActive = monthCounts.filter((count) => count > 0).length;

  return {
    longestStreak,
    currentStreak,
    activeDays,
    totalDays: days.length,
    mostProductiveMonth:
      monthMax > 0
        ? { month: monthIndex + 1, name: monthName(monthIndex), count: monthMax }
        : null,
    peakWeekday:
      weekdayMax > 0
        ? {
            weekday: weekdayIndex,
            name: weekdayName(weekdayIndex),
            count: weekdayMax,
          }
        : null,
    weekendContributions,
    weekdayContributions,
    busiestDay: busiestDay && busiestDay.count > 0 ? busiestDay : null,
    monthsActive,
  };
}
