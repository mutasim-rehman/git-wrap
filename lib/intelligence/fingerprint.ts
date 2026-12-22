import type { LanguageShare, RepoSummary } from "@/lib/types";
import type { CollaborationReport, EvolutionReport, ProjectReport, RhythmReport } from "./types";
import { clamp, median, spearman } from "./stats";
import type { Fingerprint, FingerprintAxis } from "./types";

export const FINGERPRINT_AXES: FingerprintAxis[] = [
  "cadence",
  "intensity",
  "breadth",
  "collaboration",
  "longevity",
  "exploration",
  "focus",
  "momentum",
];

export const FINGERPRINT_GUIDE: Record<
  FingerprintAxis,
  { label: string; tooltip: string; formula: string }
> = {
  cadence: {
    label: "Cadence",
    tooltip: "How regularly weeks contain any contribution. Volume does not raise this axis.",
    formula: "100 × (weeks with count > 0) / observed weeks",
  },
  intensity: {
    label: "Intensity",
    tooltip: "How large a typical active day is, on a log scale so one huge day cannot dominate.",
    formula: "100 × log2(median active-day count + 1) / log2(21)",
  },
  breadth: {
    label: "Breadth",
    tooltip: "How evenly original repositories are spread across primary languages.",
    formula: "100 × Shannon entropy of language counts / log(number of languages)",
  },
  collaboration: {
    label: "Collaboration",
    tooltip: "Work that landed outside this account: external repositories, pull requests, and reviews.",
    formula: "100 × (min(1, external repos / 8) × 0.5 + min(1, pull requests / 40) × 0.25 + min(1, reviews / 20) × 0.25)",
  },
  longevity: {
    label: "Longevity",
    tooltip: "How old the oldest repository pushed this year is. Streak length is not part of this axis.",
    formula: "100 × min(1, age in years of the oldest repository pushed this year / 6)",
  },
  exploration: {
    label: "Exploration",
    tooltip: "New repositories and primary languages that did not appear on older repositories.",
    formula: "100 × (min(1, launches this year / 6) × 0.7 + min(1, new languages / 3) × 0.3)",
  },
  focus: {
    label: "Focus",
    tooltip: "Share of this year's commits that landed in the single busiest repository. Star counts are not used.",
    formula: "100 × max(commit weights) / sum(commit weights), or 50 when commit weights are missing",
  },
  momentum: {
    label: "Momentum",
    tooltip: "Whether the second half's daily pace ran ahead of the first half. 50 means even or not enough data.",
    formula: "clamp(50 + 25 × log2(second-half daily rate / first-half daily rate), 0, 100)",
  },
};

export function buildFingerprint(input: {
  days: { count: number }[];
  weeks: { count: number }[];
  languages: LanguageShare[];
  repos: RepoSummary[];
  year: number;
  rhythm: RhythmReport;
  evolution: EvolutionReport;
  projects: ProjectReport;
  collaboration: CollaborationReport;
  pullRequests: number | null;
  reviews: number | null;
  total: number;
}): Fingerprint {
  const activeWeeks = input.weeks.filter((week) => week.count > 0).length;
  const cadence = input.weeks.length ? clamp((activeWeeks / input.weeks.length) * 100) : 0;

  const activeDayCounts = input.days.map((day) => day.count).filter((count) => count > 0);
  const medianActive = median(activeDayCounts);
  const intensity = clamp((Math.log2(medianActive + 1) / Math.log2(21)) * 100);

  const breadth = clamp((input.projects.entropy ?? 0) * 100);

  const external = input.collaboration.externalRepos.length;
  const collabRaw =
    Math.min(1, external / 8) * 50 +
    Math.min(1, (input.pullRequests ?? 0) / 40) * 25 +
    Math.min(1, (input.reviews ?? 0) / 20) * 25;
  const collaboration = clamp(collabRaw);

  const longevity = input.projects.oldestMaintained
    ? clamp(Math.min(1, input.projects.oldestMaintained.ageYears / 6) * 100)
    : 0;

  const launched = input.repos.filter(
    (repo) => !repo.fork && repo.createdAt.startsWith(String(input.year)),
  ).length;
  const olderLanguages = new Set(
    input.repos
      .filter((repo) => !repo.fork && !repo.createdAt.startsWith(String(input.year)) && repo.language)
      .map((repo) => repo.language as string),
  );
  const newLanguages = new Set(
    input.repos
      .filter(
        (repo) =>
          !repo.fork &&
          repo.createdAt.startsWith(String(input.year)) &&
          repo.language &&
          !olderLanguages.has(repo.language),
      )
      .map((repo) => repo.language as string),
  );
  const exploration = clamp(Math.min(1, launched / 6) * 70 + Math.min(1, newLanguages.size / 3) * 30);

  const focus =
    input.projects.workMix.flagshipShare == null
      ? 50
      : clamp(input.projects.workMix.flagshipShare * 100);

  const rate = input.evolution.momentum?.rateRatio;
  const momentum = rate ? clamp(50 + Math.log2(rate) * 25) : 50;

  const axes: Record<FingerprintAxis, number> = {
    cadence: Math.round(cadence),
    intensity: Math.round(intensity),
    breadth: Math.round(breadth),
    collaboration: Math.round(collaboration),
    longevity: Math.round(longevity),
    exploration: Math.round(exploration),
    focus: Math.round(focus),
    momentum: Math.round(momentum),
  };

  return {
    axes,
    evidence: {
      cadence: `${FINGERPRINT_GUIDE.cadence.formula}. ${activeWeeks} active weeks out of ${input.weeks.length} observed weeks.`,
      intensity: `${FINGERPRINT_GUIDE.intensity.formula}. Median contributions on an active day: ${medianActive}.`,
      breadth: `${FINGERPRINT_GUIDE.breadth.formula}. Normalized language entropy: ${(input.projects.entropy ?? 0).toFixed(2)}.`,
      collaboration: `${FINGERPRINT_GUIDE.collaboration.formula}. ${external} external repositories, ${input.pullRequests ?? 0} pull requests, ${input.reviews ?? 0} reviews.`,
      longevity: `${FINGERPRINT_GUIDE.longevity.formula}. Oldest repository pushed this year is ${input.projects.oldestMaintained?.ageYears ?? 0} years old.`,
      exploration: `${FINGERPRINT_GUIDE.exploration.formula}. ${launched} original repositories created this year; ${newLanguages.size} primary languages not seen on older repositories.`,
      focus:
        input.projects.workMix.basis === "commits"
          ? `${FINGERPRINT_GUIDE.focus.formula}. Flagship share ${(input.projects.workMix.flagshipShare ?? 0).toFixed(2)}.`
          : `${FINGERPRINT_GUIDE.focus.formula}. Commit weights were missing, so Focus stays at the midpoint instead of using star totals.`,
      momentum: input.evolution.momentum
        ? `${FINGERPRINT_GUIDE.momentum.formula}. Second-half daily rate ${input.evolution.momentum.h2Daily}, first-half daily rate ${input.evolution.momentum.h1Daily}.`
        : "Momentum stayed at the midpoint because each half of the year did not meet the minimum activity gate.",
    },
  };
}

export function dominantAxes(fingerprint: Fingerprint): FingerprintAxis[] {
  return (Object.entries(fingerprint.axes) as [FingerprintAxis, number][])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([axis]) => axis);
}

/** Pairwise Spearman correlations. Used to audit whether two axes are the same measurement. */
export function fingerprintCorrelations(
  rows: Record<FingerprintAxis, number>[],
): { a: FingerprintAxis; b: FingerprintAxis; rho: number }[] {
  const pairs: { a: FingerprintAxis; b: FingerprintAxis; rho: number }[] = [];
  for (let left = 0; left < FINGERPRINT_AXES.length; left += 1) {
    for (let right = left + 1; right < FINGERPRINT_AXES.length; right += 1) {
      const a = FINGERPRINT_AXES[left];
      const b = FINGERPRINT_AXES[right];
      const rho = spearman(
        rows.map((row) => row[a]),
        rows.map((row) => row[b]),
      );
      if (rho == null) continue;
      pairs.push({ a, b, rho });
    }
  }
  return pairs;
}
