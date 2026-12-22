import type { WrapData } from "@/lib/types";
import { wrapContributionTotal } from "@/lib/wrap/totals";
import type { TwinProfile } from "./types";
import {
  monthlyShareVector,
  normalizeLanguageWeights,
  weekdayShareVector,
} from "./vectors";

/**
 * Build a public twin-pool profile from WrapData.
 * Never includes private repo names; counts use public originals only.
 */
export function twinProfileFromWrap(
  data: WrapData,
  now = new Date(data.generatedAt),
): TwinProfile | null {
  const username = data.profile.login.trim().toLowerCase();
  if (!username) return null;

  const total = wrapContributionTotal(data) ?? 0;

  const publicNew = data.shipped.newRepos.filter((r) => !r.private && !r.fork);
  const publicTop = data.shipped.topRepos.filter((r) => !r.private && !r.fork);
  const publicNames = new Set(
    [...publicNew, ...publicTop].map((r) => r.fullName.toLowerCase()),
  );

  const submitted =
    data.collaboration.pullRequestStatus?.submitted ??
    data.collaboration.pullRequests ??
    0;
  const submittedSafe = Math.max(0, submitted ?? 0);
  const prRatio = total > 0 ? Math.min(1, Math.max(0, submittedSafe / total)) : 0;

  return {
    username,
    year: data.year,
    displayName: data.profile.name?.trim() || data.profile.login,
    avatarUrl: data.profile.avatarUrl,
    updatedAt: now.toISOString(),
    totalContributions: Math.max(0, total),
    activeDays: data.rhythm?.activeDays ?? 0,
    longestStreak: data.rhythm?.longestStreak ?? 0,
    peakWeekContributions: data.narrative.peakWeek?.count ?? 0,
    reposCreated: publicNew.length,
    activeRepos: publicNames.size,
    submittedPrs: submittedSafe,
    archetypeId: data.archetype.id,
    archetypeName: data.archetype.title,
    topLanguages: normalizeLanguageWeights(data.languages),
    monthlyVector: monthlyShareVector(data.contributions.days),
    weekdayVector: weekdayShareVector(data.contributions.days),
    prRatio,
  };
}
