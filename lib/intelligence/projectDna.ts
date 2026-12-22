import { monthName } from "@/lib/format";
import type { RepoSummary } from "@/lib/types";
import { herfindahl, kaplanMeierMedian, normalizedEntropy, round2, shannonEntropy } from "./stats";
import type { GalaxyRepo, ProjectClass, ProjectReport, RepoLifeStatus, RepoLifecycle, WorkMix } from "./types";

export type RepoCommitWeight = {
  fullName: string;
  commits: number;
};

const DAY_MS = 86_400_000;
const ABANDON_DAYS = 180;
const COMMIT_DAYS = 30;
const SHORT_LIFE_OBSERVATION_DAYS = 90;

function daysBetween(fromIso: string, toIso: string): number {
  const from = Date.parse(fromIso);
  const to = Date.parse(toIso);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 0;
  return Math.floor((to - from) / DAY_MS);
}

function yearsBetween(fromIso: string, toIso: string): number {
  return Math.max(0, daysBetween(fromIso, toIso) / 365.25);
}

function emptyLifecycle(): RepoLifecycle {
  return {
    medianActiveLifespanDays: null,
    censoredRepos: 0,
    eventRepos: 0,
    revivals: [],
    shortLived: [],
    nascent: [],
    commitmentRatio: null,
    eligibleLaunches: 0,
    sustainedLaunches: 0,
    rightCensoredLaunches: 0,
  };
}

function emptyWorkMix(): WorkMix {
  return {
    basis: null,
    shannonEntropy: null,
    effectiveRepos: null,
    flagshipShare: null,
    switchingIndex: null,
  };
}

function lifecycleOf(repo: RepoSummary, year: number, asOf: string): {
  status: RepoLifeStatus;
  revived: boolean;
  dormantDays: number | null;
  launchedThisYear: boolean;
  pushedThisYear: boolean;
  ageYears: number;
  km: { time: number; event: boolean };
} {
  const launchedThisYear = repo.createdAt.startsWith(String(year));
  const pushedThisYear = Boolean(repo.pushedAt?.startsWith(String(year)));
  const pushedAt = repo.pushedAt && Date.parse(repo.pushedAt) >= Date.parse(repo.createdAt) ? repo.pushedAt : repo.createdAt;
  const ageDays = Math.max(0, daysBetween(repo.createdAt, asOf));
  const spanDays = Math.max(0, daysBetween(repo.createdAt, pushedAt));
  const quietDays = Math.max(0, daysBetween(pushedAt, asOf));
  const previous = repo.previousPushAt;
  const dormantDays =
    previous && repo.pushedAt && Date.parse(previous) < Date.parse(repo.pushedAt)
      ? daysBetween(previous, repo.pushedAt)
      : null;
  const revived = Boolean(pushedThisYear && dormantDays != null && dormantDays >= ABANDON_DAYS);

  let status: RepoLifeStatus;
  if (revived) status = "revived";
  else if (launchedThisYear && ageDays < SHORT_LIFE_OBSERVATION_DAYS) status = "nascent";
  else if (launchedThisYear && ageDays >= SHORT_LIFE_OBSERVATION_DAYS && spanDays <= COMMIT_DAYS && quietDays > COMMIT_DAYS) {
    status = "short-lived";
  } else if (launchedThisYear && spanDays >= COMMIT_DAYS) status = "committed";
  else if (pushedThisYear && !launchedThisYear) status = "maintained";
  else if (ageDays >= ABANDON_DAYS && quietDays >= ABANDON_DAYS) status = "abandoned";
  else if (quietDays <= COMMIT_DAYS) status = "active";
  else status = "nascent";

  const km =
    ageDays < ABANDON_DAYS
      ? { time: ageDays, event: false }
      : quietDays >= ABANDON_DAYS
        ? { time: spanDays, event: true }
        : { time: ageDays, event: false };

  return {
    status,
    revived,
    dormantDays: revived ? dormantDays : null,
    launchedThisYear,
    pushedThisYear,
    ageYears: yearsBetween(repo.createdAt, asOf),
    km,
  };
}

function toGalaxy(repo: RepoSummary, year: number, asOf: string): GalaxyRepo {
  const life = lifecycleOf(repo, year, asOf);
  return {
    name: repo.name,
    fullName: repo.fullName,
    createdAt: repo.createdAt,
    pushedAt: repo.pushedAt,
    language: repo.language,
    stars: repo.stars,
    ageYears: Math.round(life.ageYears * 10) / 10,
    launchedThisYear: life.launchedThisYear,
    revived: life.revived,
    pushedThisYear: life.pushedThisYear,
    status: life.status,
    dormantDays: life.dormantDays,
  };
}

function workMixFrom(weights: number[]): WorkMix {
  const positive = weights.filter((weight) => weight > 0);
  const total = positive.reduce((sum, weight) => sum + weight, 0);
  if (!positive.length || total <= 0) return emptyWorkMix();
  const shares = positive.map((weight) => weight / total);
  const entropy =
    shares.length === 1
      ? 0
      : -shares.reduce((sum, share) => sum + share * Math.log(share), 0);
  const hhi = shares.reduce((sum, share) => sum + share ** 2, 0);
  return {
    basis: "commits",
    shannonEntropy: round2(entropy),
    effectiveRepos: round2(Math.exp(entropy)),
    flagshipShare: round2(Math.max(...shares)),
    switchingIndex: round2(1 - hhi),
  };
}

export function analyzeProjects(input: {
  repos: RepoSummary[];
  year: number;
  asOf: string;
  commitWeights?: RepoCommitWeight[] | null;
  truncated: boolean;
  /**
   * When false, `pushedAt` is not treated as this user's activity.
   * Repository push timestamps are not author-attributed.
   */
  attributePushes?: boolean;
}): ProjectReport {
  const originals = input.repos.filter((repo) => !repo.fork);
  const forks = input.repos.filter((repo) => repo.fork);
  const attributePushes = input.attributePushes !== false;
  const lives = originals.map((repo) => ({ repo, life: lifecycleOf(repo, input.year, input.asOf) }));
  const galaxy = lives
    .map(({ repo }) => toGalaxy(repo, input.year, input.asOf))
    .sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name))
    .slice(0, 24);

  const pushed = originals.filter((repo) => repo.pushedAt?.startsWith(String(input.year)));
  const launched = originals.filter((repo) => repo.createdAt.startsWith(String(input.year)));
  const kmSamples = lives.map(({ life }) => life.km);
  const lifecycle: RepoLifecycle = {
    ...emptyLifecycle(),
    medianActiveLifespanDays: kaplanMeierMedian(kmSamples),
    censoredRepos: kmSamples.filter((sample) => !sample.event).length,
    eventRepos: kmSamples.filter((sample) => sample.event).length,
    revivals: lives
      .filter(({ life }) => life.revived && life.dormantDays != null)
      .map(({ repo, life }) => ({ fullName: repo.fullName, dormantDays: life.dormantDays as number })),
    shortLived: lives.filter(({ life }) => life.status === "short-lived").map(({ repo }) => repo.fullName),
    nascent: lives.filter(({ life }) => life.status === "nascent").map(({ repo }) => repo.fullName),
  };

  let eligible = 0;
  let sustained = 0;
  let censoredLaunches = 0;
  for (const { repo } of lives) {
    if (!repo.createdAt.startsWith(String(input.year))) continue;
    const ageDays = daysBetween(repo.createdAt, input.asOf);
    const pushedAt =
      repo.pushedAt && Date.parse(repo.pushedAt) >= Date.parse(repo.createdAt) ? repo.pushedAt : repo.createdAt;
    const spanDays = daysBetween(repo.createdAt, pushedAt);
    if (ageDays < COMMIT_DAYS) {
      censoredLaunches += 1;
      continue;
    }
    eligible += 1;
    if (spanDays >= COMMIT_DAYS) sustained += 1;
  }
  lifecycle.eligibleLaunches = eligible;
  lifecycle.sustainedLaunches = sustained;
  lifecycle.rightCensoredLaunches = censoredLaunches;
  lifecycle.commitmentRatio = eligible > 0 ? round2(sustained / eligible) : null;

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
    concentrationBasis === "commits" ? commitWeights.map((item) => item.commits) : starWeights,
  );
  const workMix = commitWeights.length ? workMixFrom(commitWeights.map((item) => item.commits)) : emptyWorkMix();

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
    const topCommitShare = workMix.flagshipShare;
    if (topCommitShare != null && topCommitShare >= 0.55) classification = "flagship";
    else if (launched.length >= 5) classification = "serial-launcher";
    else if (lifecycle.revivals.length >= 2 && launched.length <= 2) classification = "revisit";
    else if (
      oldestMaintained &&
      oldestMaintained.ageYears >= 2 &&
      launched.length <= 2 &&
      pushed.length >= 1
    ) {
      classification = "maintainer";
    } else classification = "mixed";
    if (!attributePushes && (classification === "maintainer" || classification === "revisit")) {
      classification = "mixed";
    }
  }

  const lifespanText =
    lifecycle.medianActiveLifespanDays == null
      ? "The Kaplan–Meier median active lifespan was not reached, so most repositories were still active or had not been observed long enough to count as abandoned."
      : `Kaplan–Meier median active lifespan is ${lifecycle.medianActiveLifespanDays} days (${lifecycle.eventRepos} abandonment events, ${lifecycle.censoredRepos} censored).`;
  const commitmentText =
    lifecycle.commitmentRatio == null
      ? `${lifecycle.rightCensoredLaunches} launches were created less than 30 days before the cutoff and were excluded from the commitment ratio.`
      : `${Math.round(lifecycle.commitmentRatio * 100)}% of eligible new repositories stayed active beyond 30 days (${lifecycle.sustainedLaunches}/${lifecycle.eligibleLaunches}). ${lifecycle.rightCensoredLaunches} newer launches were right-censored and excluded.`;
  const mixText =
    workMix.effectiveRepos == null
      ? "Commit counts by repository were unavailable, so context switching was not estimated from star totals."
      : `Effective repositories exp(H) = ${workMix.effectiveRepos.toFixed(2)} (Shannon H ${workMix.shannonEntropy?.toFixed(2)} nats). Flagship share ${Math.round((workMix.flagshipShare ?? 0) * 100)}%. Switching index ${workMix.switchingIndex?.toFixed(2)}.`;

  const evidence =
    originals.length >= 3
      ? {
          method:
            "Lifespan uses a Kaplan–Meier curve. Abandonment is an event only when a repository is at least 180 days old and its last push is at least 180 days before the cutoff. Younger repositories, including anything created in the last 180 days, are right-censored and are never called short-lived. Short-lived requires a launch this year, at least 90 days of observation, and activity that ended within 30 days. Revival requires a previous push timestamp at least 180 days before a push this year; a last-push date alone cannot prove a gap, so those repositories stay maintainers. Commitment is the share of this year's launches, observable for at least 30 days, whose last push is at least 30 days after creation. Context switching uses commit weights only: effective repositories are exp(Shannon entropy) and the flagship share is the largest repository's fraction of those commits. Maintainer and revival labels are withheld when the user has no contributions and no commit weights, because a repository pushedAt timestamp is not proof that this user pushed.",
          sampleSize: originals.length,
          dataCoverage: input.truncated ? 0.7 : 1,
          confidence: (input.truncated ? "medium" : workMix.basis === "commits" ? "high" : "medium") as
            | "high"
            | "medium",
          observation: `${pushed.length} original repositories were pushed in ${input.year}; ${launched.length} were created that year; ${lifecycle.revivals.length} verified revivals; ${lifecycle.shortLived.length} short-lived; ${lifecycle.nascent.length} still too new to judge. ${lifespanText} ${commitmentText} ${mixText}`,
          interpretation:
            classification === "flagship"
              ? "Most counted commits landed in one repository."
              : classification === "serial-launcher"
                ? "Several original repositories were created during the year. Launches from the last 90 days are not treated as short-lived."
                : classification === "revisit"
                  ? "At least two repositories received a push this year after a verified dormancy of 180 days or more."
                  : classification === "maintainer"
                    ? "An older repository was still being pushed. Without a prior push timestamp that dormancy is not called a revival."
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
    lifecycle,
    workMix,
    evidence,
  };
}
