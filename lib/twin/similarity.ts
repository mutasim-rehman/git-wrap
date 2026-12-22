import { monthName, weekdayName } from "@/lib/format";
import type {
  TwinDimensionScores,
  TwinMatch,
  TwinProfile,
  TwinSharedTrait,
} from "./types";
import {
  cosineSimilarity,
  languageCosine,
  logScaleProximity,
  ratioProximity,
} from "./vectors";

/** Transparent weights — style/rhythm dominate; activity is modest. */
export const TWIN_WEIGHTS = {
  languageDna: 0.28,
  monthlyRhythm: 0.22,
  weeklyCadence: 0.18,
  builderStyle: 0.18,
  activityScale: 0.14,
} as const;

export function scoreDimensions(a: TwinProfile, b: TwinProfile): TwinDimensionScores {
  const languageDna = languageCosine(a.topLanguages, b.topLanguages);
  const monthlyRhythm = cosineSimilarity(a.monthlyVector, b.monthlyVector);
  const weeklyCadence = cosineSimilarity(a.weekdayVector, b.weekdayVector);

  const archetypeMatch =
    a.archetypeId && b.archetypeId && a.archetypeId === b.archetypeId ? 1 : 0;
  const prProx = ratioProximity(a.prRatio, b.prRatio);
  const builderStyle = archetypeMatch * 0.55 + prProx * 0.45;

  const contribProx = logScaleProximity(a.totalContributions, b.totalContributions);
  const daysProx = logScaleProximity(a.activeDays, b.activeDays);
  const activityScale = contribProx * 0.6 + daysProx * 0.4;

  return {
    languageDna,
    monthlyRhythm,
    weeklyCadence,
    builderStyle,
    activityScale,
  };
}

export function weightedMatchPercent(dimensions: TwinDimensionScores): number {
  const raw =
    dimensions.languageDna * TWIN_WEIGHTS.languageDna +
    dimensions.monthlyRhythm * TWIN_WEIGHTS.monthlyRhythm +
    dimensions.weeklyCadence * TWIN_WEIGHTS.weeklyCadence +
    dimensions.builderStyle * TWIN_WEIGHTS.builderStyle +
    dimensions.activityScale * TWIN_WEIGHTS.activityScale;
  return Math.round(Math.min(100, Math.max(0, raw * 100)));
}

function peakIndex(vector: number[]): number {
  let best = 0;
  let bestVal = -1;
  for (let i = 0; i < vector.length; i++) {
    if ((vector[i] ?? 0) > bestVal) {
      bestVal = vector[i] ?? 0;
      best = i;
    }
  }
  return best;
}

function topLanguageNames(langs: Record<string, number>, n = 3): string[] {
  return Object.entries(langs)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([name]) => name);
}

export function sharedTraits(a: TwinProfile, b: TwinProfile): TwinSharedTrait[] {
  const traits: TwinSharedTrait[] = [];

  const sharedLangs = Object.keys(a.topLanguages)
    .filter((name) => (b.topLanguages[name] ?? 0) > 0)
    .sort(
      (x, y) =>
        Math.min(b.topLanguages[y] ?? 0, a.topLanguages[y] ?? 0) -
        Math.min(b.topLanguages[x] ?? 0, a.topLanguages[x] ?? 0),
    );
  if (sharedLangs[0]) {
    traits.push({
      label: "Shared language DNA",
      detail: `Both ship ${sharedLangs[0]}${sharedLangs[1] ? ` (and ${sharedLangs[1]})` : ""} among top languages.`,
    });
  }

  const monthA = peakIndex(a.monthlyVector);
  const monthB = peakIndex(b.monthlyVector);
  if (
    a.monthlyVector[monthA]! > 0 &&
    b.monthlyVector[monthB]! > 0 &&
    monthA === monthB
  ) {
    traits.push({
      label: "Same peak month",
      detail: `Contribution share peaked in ${monthName(monthA)}.`,
    });
  }

  const dayA = peakIndex(a.weekdayVector);
  const dayB = peakIndex(b.weekdayVector);
  if (
    a.weekdayVector[dayA]! > 0 &&
    b.weekdayVector[dayB]! > 0 &&
    dayA === dayB
  ) {
    traits.push({
      label: "Matching weekday rhythm",
      detail: `Both concentrate on ${weekdayName(dayA)}s.`,
    });
  }

  if (a.archetypeId && a.archetypeId === b.archetypeId) {
    traits.push({
      label: "Same builder archetype",
      detail: `Both land as ${a.archetypeName || b.archetypeName}.`,
    });
  }

  if (traits.length < 2 && ratioProximity(a.prRatio, b.prRatio) >= 0.85) {
    traits.push({
      label: "Similar PR cadence",
      detail: `Pull-request intensity sits within ${(1 - ratioProximity(a.prRatio, b.prRatio)).toFixed(2)} of each other on a 0–1 scale.`,
    });
  }

  if (traits.length < 2) {
    const scale = logScaleProximity(a.totalContributions, b.totalContributions);
    if (scale >= 0.7 && a.totalContributions > 0 && b.totalContributions > 0) {
      traits.push({
        label: "Comparable activity scale",
        detail: `${a.totalContributions.toLocaleString("en-US")} vs ${b.totalContributions.toLocaleString("en-US")} verified contributions.`,
      });
    }
  }

  return traits.slice(0, 3);
}

export function buildTwinMatch(self: TwinProfile, other: TwinProfile): TwinMatch {
  const dimensions = scoreDimensions(self, other);
  return {
    username: other.username,
    displayName: other.displayName,
    avatarUrl: other.avatarUrl,
    archetypeName: other.archetypeName,
    matchPercent: weightedMatchPercent(dimensions),
    totalContributions: other.totalContributions,
    topLanguages: topLanguageNames(other.topLanguages),
    dimensions,
    sharedTraits: sharedTraits(self, other),
  };
}

/**
 * Find the closest twin among `pool`, excluding the user's own username.
 * Returns null when the pool has no other developers.
 */
export function findClosestTwin(
  self: TwinProfile,
  pool: TwinProfile[],
): { twin: TwinMatch; poolSize: number } | null {
  const others = pool.filter(
    (p) => p.username.toLowerCase() !== self.username.toLowerCase() && p.year === self.year,
  );
  const poolSize = others.length + 1; // include self in reported pool size
  if (others.length === 0) return null;

  let best: TwinMatch | null = null;
  for (const other of others) {
    const match = buildTwinMatch(self, other);
    if (!best || match.matchPercent > best.matchPercent) {
      best = match;
    } else if (best && match.matchPercent === best.matchPercent) {
      // Stable tie-break: lower username
      if (match.username.localeCompare(best.username) < 0) best = match;
    }
  }
  if (!best) return null;
  return { twin: best, poolSize };
}
