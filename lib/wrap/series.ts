import type { ContributionDay } from "@/lib/types";

export function monthlyTotals(days: ContributionDay[]): number[] {
  const totals = new Array<number>(12).fill(0);
  for (const day of days) totals[Number(day.date.slice(5, 7)) - 1] += day.count;
  return totals;
}

export function weeklyTotals(days: ContributionDay[]): number[] {
  const totals: number[] = [];
  days.forEach((day, index) => {
    const week = Math.floor(index / 7);
    totals[week] = (totals[week] ?? 0) + day.count;
  });
  return totals;
}
