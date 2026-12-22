import type { ContributionDay, WrapData } from "@/lib/types";

/**
 * Single verified contribution total for a year.
 * Prefer the sum of year-filtered calendar days so every surface
 * (slides, analytics, posters) shares one number. Fall back to a
 * headline total only when the day series is empty.
 */
export function sumContributionDays(days: ContributionDay[]): number {
  return days.reduce((sum, day) => sum + day.count, 0);
}

export function verifiedContributionTotal(
  days: ContributionDay[],
  headlineTotal: number | null | undefined,
): number | null {
  if (days.length > 0) return sumContributionDays(days);
  if (headlineTotal == null || !Number.isFinite(headlineTotal)) return null;
  return Math.max(0, Math.round(headlineTotal));
}

/** Canonical total used by story slides, analytics, and share exports. */
export function wrapContributionTotal(data: Pick<WrapData, "contributions">): number | null {
  return verifiedContributionTotal(data.contributions.days, data.contributions.total);
}
