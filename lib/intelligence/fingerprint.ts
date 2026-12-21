import type { LanguageShare, RepoSummary } from "@/lib/types";
import type { CollaborationReport, EvolutionReport, ProjectReport, RhythmReport } from "./types";
import { clamp, median } from "./stats";
import type { Fingerprint, FingerprintAxis } from "./types";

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
  const consistency = input.weeks.length
    ? clamp((activeWeeks / input.weeks.length) * 100)
    : 0;

  const activeDayCounts = input.days.map((day) => day.count).filter((count) => count > 0);
  const medianActive = median(activeDayCounts);
  const intensity = clamp((Math.log2(medianActive + 1) / Math.log2(21)) * 100);

  const diversity = clamp((input.projects.entropy ?? 0) * 100);

  const external = input.collaboration.externalRepos.length;
  const collabRaw =
    Math.min(1, external / 8) * 50 +
    Math.min(1, (input.pullRequests ?? 0) / 40) * 25 +
    Math.min(1, (input.reviews ?? 0) / 20) * 25;
  const collaboration = clamp(collabRaw);

  let longest = 0;
  let run = 0;
  for (const day of input.days) {
    if (day.count > 0) {
      run += 1;
      longest = Math.max(longest, run);
    } else run = 0;
  }
  const longevity = input.projects.oldestMaintained
    ? Math.min(1, input.projects.oldestMaintained.ageYears / 6)
    : 0;
  const persistence = clamp((Math.min(1, longest / 60) * 0.7 + longevity * 0.3) * 100);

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
  const exploration = clamp(Math.min(1, launched / 6) * 60 + Math.min(1, newLanguages.size / 3) * 40);

  const focus = clamp((input.projects.herfindahl ?? 0) * 100);

  const momentum = input.evolution.momentum
    ? clamp(50 + Math.log2(input.evolution.momentum.ratio) * 25)
    : 50;

  const axes: Record<FingerprintAxis, number> = {
    consistency: Math.round(consistency),
    intensity: Math.round(intensity),
    diversity: Math.round(diversity),
    collaboration: Math.round(collaboration),
    persistence: Math.round(persistence),
    exploration: Math.round(exploration),
    focus: Math.round(focus),
    momentum: Math.round(momentum),
  };

  return {
    axes,
    evidence: {
      consistency: `${activeWeeks} active weeks out of ${input.weeks.length} observed weeks.`,
      intensity: `Median contributions on an active day: ${medianActive}. Scaled with log2 against a reference of 20 contributions, not against other users.`,
      diversity: `Normalized language entropy across original repositories: ${(input.projects.entropy ?? 0).toFixed(2)}.`,
      collaboration: `${external} external repositories, ${input.pullRequests ?? 0} pull requests, ${input.reviews ?? 0} reviews.`,
      persistence: `Longest streak ${longest} days. Oldest repository pushed this year is ${input.projects.oldestMaintained?.ageYears ?? 0} years old.`,
      exploration: `${launched} original repositories created this year; ${newLanguages.size} primary languages not seen on older repositories.`,
      focus:
        input.projects.concentrationBasis === "commits"
          ? `Herfindahl index of commit counts by repository: ${(input.projects.herfindahl ?? 0).toFixed(2)}.`
          : `Commit-by-repository counts were unavailable. Herfindahl index uses current star totals: ${(input.projects.herfindahl ?? 0).toFixed(2)}.`,
      momentum: input.evolution.momentum
        ? `Second half ${input.evolution.momentum.h2} contributions, first half ${input.evolution.momentum.h1}.`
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
