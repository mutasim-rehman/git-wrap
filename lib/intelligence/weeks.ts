import type { ContributionDay } from "@/lib/types";
import type { WeekPoint } from "./types";

/** Monday-start weeks covering the observed calendar, including zero weeks. */
export function weeklySeries(days: ContributionDay[]): WeekPoint[] {
  if (!days.length) return [];
  const weeks: WeekPoint[] = [];
  let current: WeekPoint | null = null;

  for (const day of days) {
    const date = new Date(`${day.date}T00:00:00Z`);
    const weekday = date.getUTCDay();
    const mondayOffset = weekday === 0 ? 6 : weekday - 1;
    const monday = new Date(date);
    monday.setUTCDate(date.getUTCDate() - mondayOffset);
    const start = monday.toISOString().slice(0, 10);
    if (!current || current.start !== start) {
      current = { start, count: 0, index: weeks.length };
      weeks.push(current);
    }
    current.count += day.count;
  }
  return weeks;
}

export function coverage(days: ContributionDay[], expectedDays: number): number {
  if (expectedDays <= 0) return 0;
  return Math.min(1, days.length / expectedDays);
}
