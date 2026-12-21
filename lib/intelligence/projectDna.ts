import { monthName } from "@/lib/format";
import type { RepoSummary } from "@/lib/types";
import { herfindahl, normalizedEntropy, shannonEntropy } from "./stats";
import type { GalaxyRepo, ProjectClass, ProjectReport } from "./types";

export type RepoCommitWeight = {
  fullName: string;
  commits: number;
};

function yearsBetween(fromIso: string, toIso: string): number {
  const from = new Date(fromIso).getTime();
  const to = new Date(toIso).getTime();
  return Math.max(0, (to - from) / (365.25 * 24 * 3600 * 1000));
}

function toGalaxy(repo: RepoSummary, year: number, asOf: string): GalaxyRepo {
  const pushedThisYear = Boolean(repo.pushedAt?.startsWith(String(year)));
  const launchedThisYear = repo.createdAt.startsWith(String(year));
  const ageYears = yearsBetween(repo.createdAt, asOf);
  return {
    name: repo.name,
    fullName: repo.fullName,
    createdAt: repo.createdAt,
    pushedAt: repo.pushedAt,
    language: repo.language,
    stars: repo.stars,
    ageYears: Math.round(ageYears * 10) / 10,
    launchedThisYear,
    revived: pushedThisYear && !launchedThisYear && ageYears >= 2,
    pushedThisYear,
  };
}

export function analyzeProjects(input: {
  repos: RepoSummary[];
  year: number;
  asOf: string;
  commitWeights?: RepoCommitWeight[] | null;
  truncated: boolean;
}): ProjectReport {
  const originals = input.repos.filter((repo) => !repo.fork);
  const forks = input.repos.filter((repo) => repo.fork);
  const galaxy = originals
    .map((repo) => toGalaxy(repo, input.year, input.asOf))
    .sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name))
    .slice(0, 24);

  const pushed = originals.filter((repo) => repo.pushedAt?.startsWith(String(input.year)));
  const launched = originals.filter((repo) => repo.createdAt.startsWith(String(input.year)));
  const revived = galaxy.filter((repo) => repo.revived);

  const languageWeights = new Map<string, number>();
  for (const repo of originals) {
    if (!repo.language) continue;
    languageWeights.set(repo.language, (languageWeights.get(repo.language) ?? 0) + 1);
  }
  const entropy = shannonEntropy([...languageWeights.values()]);
  const languageEvenness = normalizedEntropy([...languageWeights.values()]);

  const commitWeights = (input.commitWeights ?? []).filter((item) => item.commits > 0);
  const starWeights = originals.map((repo) => repo.stars).filter((stars) => stars > 0);
  const concentrationBasis = commitWeights.length >= 2 ? "commits" : starWeights.length >= 2 ? "stars" : null;
  const concentration = herfindahl(
    concentrationBasis === "commits"
      ? commitWeights.map((item) => item.commits)
      : starWeights,
  );

  const monthCounts = new Map<number, number>();
  for (const repo of launched) {
    const month = Number(repo.createdAt.slice(5, 7)) - 1;
    monthCounts.set(month, (monthCounts.get(month) ?? 0) + 1);
  }
  let launchBurst: ProjectReport["launchBurst"] = null;
  for (const [month, count] of monthCounts) {
    if (count >= 3 && (!launchBurst || count > launchBurst.count)) {
      launchBurst = { month: monthName(month), count };
    }
  }

  const oldest = [...pushed].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
  const oldestMaintained = oldest ? toGalaxy(oldest, input.year, input.asOf) : null;

  let classification: ProjectClass | null = null;
  if (originals.length >= 3) {
    const topCommitShare =
      commitWeights.length >= 2
        ? Math.max(...commitWeights.map((item) => item.commits)) /
          commitWeights.reduce((sum, item) => sum + item.commits, 0)
        : null;
    if (topCommitShare != null && topCommitShare >= 0.55) classification = "flagship";
    else if (launched.length >= 5) classification = "serial-launcher";
    else if (revived.length >= 2 && launched.length <= 2) classification = "revisit";
    else if (
      oldestMaintained &&
      oldestMaintained.ageYears >= 2 &&
      launched.length <= 2 &&
      pushed.length >= 1
    ) {
      classification = "maintainer";
    } else classification = "mixed";
  }

  const evidence =
    originals.length >= 3
      ? {
          method:
            concentrationBasis === "commits"
              ? "Repository set is the fetched original (non-fork) repositories. Concentration uses commit counts by repository from the contribution collection. Language entropy uses one vote per original repository with a primary language. Stars are current totals, not stars earned this year."
              : "Repository set is the fetched original (non-fork) repositories. Commit counts by repository were unavailable, so concentration falls back to current star totals and is labeled as such. Language entropy uses one vote per original repository with a primary language.",
          sampleSize: originals.length,
          dataCoverage: input.truncated ? 0.7 : 1,
          confidence: (input.truncated ? "medium" : concentrationBasis === "commits" ? "high" : "low") as
            | "high"
            | "medium"
            | "low",
          observation: `${pushed.length} original repositories were pushed in ${input.year}; ${launched.length} were created that year; ${revived.length} pushed repositories are at least 2 years old.`,
          interpretation:
            classification === "flagship"
              ? "Most counted commits landed in one repository."
              : classification === "serial-launcher"
                ? "Several original repositories were created during the year."
                : classification === "revisit"
                  ? "Work returned to repositories created in earlier years."
                  : classification === "maintainer"
                    ? "An older repository was still being pushed, with few new launches."
                    : "No single project pattern cleared its threshold.",
        }
      : null;

  return {
    classification,
    originalCount: originals.length,
    forkCount: forks.length,
    entropy: languageEvenness ?? entropy,
    herfindahl: concentration,
    concentrationBasis,
    oldestMaintained,
    reposPushedThisYear: pushed.length,
    launchBurst,
    galaxy,
    evidence,
  };
}
