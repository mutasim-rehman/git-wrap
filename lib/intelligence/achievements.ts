import type { Achievement, RepoSummary } from "@/lib/types";
import type { CollaborationReport, EvolutionReport, RhythmReport } from "./types";

export function hiddenAchievements(input: {
  year: number;
  total: number;
  repos: RepoSummary[];
  rhythm: RhythmReport;
  evolution: EvolutionReport;
  collaboration: CollaborationReport;
}): Achievement[] {
  const earned: Achievement[] = [];
  const comeback = input.rhythm.comeback;
  if (comeback && input.total >= 40) {
    earned.push({
      id: "phoenix-comeback",
      title: "Phoenix Comeback",
      description: "A quiet stretch of at least 14 days was followed by a verified rebound week.",
      evidence: `${comeback.quietDays} quiet days, then ${comeback.reboundCount} contributions from ${comeback.reboundStart}`,
    });
  }

  const outlier = input.rhythm.anomalies.find((item) => item.kind === "week" && item.modifiedZ > 3.5);
  if (outlier) {
    earned.push({
      id: "outlier-week",
      title: "Outlier Week",
      description: "One week sat more than 3.5 modified Z-scores above the weekly median.",
      evidence: `Week of ${outlier.date}: ${outlier.count} contributions, modified Z ${outlier.modifiedZ}`,
    });
  }

  const revived = input.repos.find((repo) => {
    if (repo.fork || !repo.pushedAt?.startsWith(String(input.year))) return false;
    const created = new Date(repo.createdAt).getTime();
    const yearStart = Date.UTC(input.year, 0, 1);
    return yearStart - created >= 2 * 365.25 * 24 * 3600 * 1000;
  });
  if (revived) {
    earned.push({
      id: "time-traveler",
      title: "Time Traveler",
      description: "A repository created at least two years before this year was pushed again.",
      evidence: `${revived.fullName}, created ${revived.createdAt.slice(0, 10)}`,
    });
  }

  if (
    input.rhythm.weekendShare != null &&
    input.rhythm.weekendShare > 0.4 &&
    input.total >= 40
  ) {
    earned.push({
      id: "weekend-architect",
      title: "Weekend Architect",
      description: "More than 40% of contributions landed on Saturday or Sunday.",
      evidence: `${Math.round(input.rhythm.weekendShare * 100)}% weekend share`,
    });
  }

  const older = new Set(
    input.repos
      .filter((repo) => !repo.fork && repo.createdAt < `${input.year}-01-01` && repo.language)
      .map((repo) => repo.language as string),
  );
  const gained = [
    ...new Set(
      input.repos
        .filter(
          (repo) =>
            !repo.fork &&
            repo.createdAt.startsWith(String(input.year)) &&
            repo.language &&
            older.size > 0 &&
            !older.has(repo.language),
        )
        .map((repo) => repo.language as string),
    ),
  ];
  if (gained.length >= 2) {
    earned.push({
      id: "polyglot-shift",
      title: "Polyglot Shift",
      description: "Repositories created this year introduced at least two primary languages not seen on older repositories.",
      evidence: gained.join(", "),
    });
  }

  if (input.collaboration.externalRepos.length >= 3) {
    earned.push({
      id: "open-source-bridge",
      title: "Open-Source Bridge",
      description: "Pull requests reached at least three external repositories after bot filtering.",
      evidence: `${input.collaboration.externalRepos.length} external repositories`,
    });
  }

  return earned;
}
