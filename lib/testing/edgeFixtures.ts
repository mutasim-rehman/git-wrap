/**
 * Synthetic WrapData / narrative fixtures for Phase 3 edge-case stress tests.
 * Deterministic — no network. Live-profile Playwright checks use real GitHub users separately.
 */
import type { ContributionDay, RepoSummary, WrapData } from "@/lib/types";
import { runIntelligence } from "@/lib/intelligence";
import { planNarrative, type PlanNarrativeInput } from "@/lib/narrative/planner";
import { tenureLabel } from "@/lib/format";
import { verifiedContributionTotal } from "@/lib/wrap/totals";

export const LONG_LOGIN = "super-long-developer-handle-overflow-test-2026";
export const LONG_REPO = "enterprise-distributed-observability-pipeline-orchestrator-v2";

export function day(date: string, count: number): ContributionDay {
  return {
    date,
    count,
    level: count === 0 ? 0 : count < 3 ? 1 : count < 8 ? 2 : 4,
  };
}

/** Fill calendar days from start inclusive through end exclusive (UTC dates). */
export function fillRange(from: string, toExclusive: string, countFn: (date: string, i: number) => number): ContributionDay[] {
  const days: ContributionDay[] = [];
  const cursor = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${toExclusive}T00:00:00Z`);
  let i = 0;
  while (cursor < end) {
    const date = cursor.toISOString().slice(0, 10);
    days.push(day(date, countFn(date, i)));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    i += 1;
  }
  return days;
}

export function fillYear(year: number, countFn: (date: string, i: number) => number): ContributionDay[] {
  return fillRange(`${year}-01-01`, `${year + 1}-01-01`, countFn);
}

export function repo(
  partial: Partial<RepoSummary> & { name: string; owner?: string },
): RepoSummary {
  const owner = partial.owner ?? "dev";
  const { owner: _owner, ...rest } = partial;
  void _owner;
  const name = partial.name;
  return {
    description: null,
    htmlUrl: `https://github.com/${owner}/${name}`,
    language: "TypeScript",
    stars: 1,
    forks: 0,
    createdAt: "2024-01-01T00:00:00Z",
    pushedAt: "2026-06-01T00:00:00Z",
    fork: false,
    private: false,
    ...rest,
    name,
    fullName: partial.fullName ?? `${owner}/${name}`,
  };
}

const emptyCollab = {
  pullRequests: 0,
  mergedPullRequests: 0,
  issues: 0,
  reviews: 0,
  externalPullRequests: 0,
  externalRepos: [] as string[],
  source: "search" as const,
  pullRequestStatus: null,
};

function profile(
  login: string,
  extras: Partial<WrapData["profile"]> = {},
): WrapData["profile"] {
  return {
    login,
    name: extras.name === undefined ? login : extras.name,
    bio: extras.bio === undefined ? null : extras.bio,
    avatarUrl:
      extras.avatarUrl ??
      "https://avatars.githubusercontent.com/u/0?v=4",
    htmlUrl: `https://github.com/${login}`,
    company: extras.company === undefined ? null : extras.company,
    location: extras.location === undefined ? null : extras.location,
    blog: extras.blog === undefined ? null : extras.blog,
    createdAt: extras.createdAt ?? "2018-01-01T00:00:00Z",
    followers: extras.followers ?? 0,
    following: extras.following ?? 0,
    publicRepos: extras.publicRepos ?? 0,
  };
}

function assembleWrap(input: {
  login: string;
  year?: number;
  days: ContributionDay[];
  previousDays?: ContributionDay[] | null;
  repos?: RepoSummary[];
  profileExtras?: Partial<WrapData["profile"]>;
  collaboration?: Partial<WrapData["collaboration"]>;
  emptyYear?: boolean;
  dataMode?: WrapData["dataMode"];
  includesPrivate?: boolean;
  externalHits?: { repo: string; author: string | null }[];
}): WrapData {
  const year = input.year ?? 2026;
  const days = input.days;
  const total = verifiedContributionTotal(days, null);
  const repos = input.repos ?? [];
  const originals = repos.filter((r) => !r.fork);
  const newRepos = originals.filter((r) => r.createdAt.startsWith(String(year)));
  const collab = { ...emptyCollab, ...input.collaboration };
  const externalHits =
    input.externalHits ??
    (collab.externalRepos ?? []).map((r) => ({ repo: r, author: null }));

  const intelligence = runIntelligence({
    year,
    login: input.login,
    asOf: `${year}-12-22T00:00:00Z`,
    expectedDays: days.length || 356,
    days,
    total: total ?? 0,
    repos,
    reposTruncated: originals.length > 100,
    languages: [],
    collaboration: collab,
    externalHits,
    commitWeights: null,
    previousDays: input.previousDays ?? null,
    previousTotal: input.previousDays
      ? verifiedContributionTotal(input.previousDays, null)
      : null,
  });

  const prof = profile(input.login, {
    createdAt: "2018-01-01T00:00:00Z",
    publicRepos: originals.length,
    ...input.profileExtras,
  });
  const emptyYear =
    input.emptyYear ??
    ((total ?? 0) === 0 &&
      newRepos.length === 0 &&
      (collab.pullRequests ?? 0) === 0);

  const planInput: PlanNarrativeInput = {
    year,
    login: input.login,
    tenureLabel: tenureLabel(prof.createdAt, new Date("2026-12-22T00:00:00Z")),
    accountCreatedAt: prof.createdAt,
    emptyYear,
    contributions: {
      total,
      source: "public-calendar",
      commits: null,
      pullRequests: collab.pullRequests,
      issues: collab.issues,
      reviews: collab.reviews,
      restricted: null,
      days,
    },
    shipped: {
      newRepos: newRepos.slice(0, 48),
      topRepos: [...originals]
        .sort((a, b) => b.stars - a.stars)
        .slice(0, 8),
      totalStars: originals.reduce((s, r) => s + r.stars, 0),
      originalRepoCount: originals.length,
    },
    languages: [],
    repos,
    achievements: intelligence.achievements,
    collaboration: collab,
    intelligence: intelligence.report,
    archetype: intelligence.archetype,
  };

  // Derive simple language shares from repos for share cards.
  const langMap = new Map<string, number>();
  for (const r of originals) {
    if (!r.language) continue;
    langMap.set(r.language, (langMap.get(r.language) ?? 0) + 1);
  }
  const langTotal = [...langMap.values()].reduce((a, b) => a + b, 0) || 1;
  planInput.languages = [...langMap.entries()].map(([name, weight]) => ({
    name,
    color: null,
    repos: weight,
    weight,
    share: weight / langTotal,
  }));

  const narrative = planNarrative(planInput);

  return {
    year,
    generatedAt: "2026-12-22T04:00:00.000Z",
    dataMode: input.dataMode ?? "public",
    includesPrivate: input.includesPrivate ?? false,
    limitations: [],
    profile: prof,
    tenureLabel: planInput.tenureLabel,
    contributions: planInput.contributions,
    rhythm: null,
    languages: planInput.languages,
    shipped: planInput.shipped,
    collaboration: collab,
    emptyYear,
    achievements: intelligence.achievements,
    archetype: intelligence.archetype,
    intelligence: intelligence.report,
    narrative,
    slides: narrative.slides,
  };
}

/** 1. Account created mid-2026 — partial year, no prior calendar. */
export function fixtureNewMidYearUser(): WrapData {
  const days = fillRange("2026-07-01", "2026-12-23", (_, i) => (i % 4 === 0 ? 2 : 0));
  return assembleWrap({
    login: "newbie2026",
    days,
    previousDays: null,
    repos: [
      repo({ name: "hello-world", createdAt: "2026-08-01T00:00:00Z", pushedAt: "2026-11-01T00:00:00Z" }),
      repo({ name: "notes", createdAt: "2026-09-15T00:00:00Z", pushedAt: "2026-10-01T00:00:00Z" }),
      repo({ name: "sandbox", createdAt: "2026-10-01T00:00:00Z", pushedAt: "2026-12-01T00:00:00Z" }),
    ],
    profileExtras: { createdAt: "2026-07-04T12:00:00Z", name: "New Dev" },
  });
}

/** 2a. Zero contributions. */
export function fixtureZeroContributions(): WrapData {
  const days = fillYear(2026, () => 0);
  return assembleWrap({
    login: "quiet-zero",
    days,
    previousDays: fillYear(2025, () => 0),
    repos: [],
    emptyYear: true,
    profileExtras: { createdAt: "2020-01-01T00:00:00Z", name: null, bio: null },
  });
}

/** 2b. Three contributions — near-zero Quiet Year. */
export function fixtureNearZeroContributions(): WrapData {
  const days = fillYear(2026, (date) =>
    date === "2026-03-01" || date === "2026-06-15" || date === "2026-11-02" ? 1 : 0,
  );
  return assembleWrap({
    login: "quiet-three",
    days,
    previousDays: fillYear(2025, () => 0),
    repos: [repo({ name: "tiny", createdAt: "2026-03-01T00:00:00Z", pushedAt: "2026-03-01T00:00:00Z", stars: 0 })],
    profileExtras: { createdAt: "2019-05-01T00:00:00Z" },
  });
}

/** 3. Highly active + 150 repositories. */
export function fixtureHighVolume150Repos(): WrapData {
  const days = fillYear(2026, (_, i) => (i % 7 === 0 ? 12 : i % 3 === 0 ? 4 : 1));
  const repos = Array.from({ length: 150 }, (_, i) =>
    repo({
      name: i === 0 ? LONG_REPO : `repo-${String(i).padStart(3, "0")}`,
      createdAt:
        i < 40
          ? `2026-${String((i % 12) + 1).padStart(2, "0")}-15T00:00:00Z`
          : `202${(i % 4) + 0}-01-01T00:00:00Z`,
      pushedAt: `2026-${String((i % 12) + 1).padStart(2, "0")}-20T00:00:00Z`,
      stars: (150 - i) * 3,
      language: ["TypeScript", "Python", "Go", "Rust", "JavaScript"][i % 5],
      private: i === 7,
    }),
  );
  return assembleWrap({
    login: "hyper-dev",
    days,
    previousDays: fillYear(2025, (_, i) => (i % 5 === 0 ? 3 : 0)),
    repos,
    collaboration: {
      pullRequests: 80,
      externalPullRequests: 12,
      externalRepos: [
        "pytorch/pytorch",
        "pandas-dev/pandas",
        "scipy/scipy",
        "duckdb/duckdb",
      ],
    },
    includesPrivate: true,
    dataMode: "oauth",
  });
}

/** 4. Single-repo long-term maintainer. */
export function fixtureSingleRepoMaintainer(): WrapData {
  const days = fillYear(2026, (_, i) => (i % 7 === 0 ? 8 : i % 2 === 0 ? 2 : 0));
  const weights = null;
  const wrap = assembleWrap({
    login: "flagship-dev",
    days,
    previousDays: fillYear(2025, (_, i) => (i % 7 === 0 ? 6 : 0)),
    repos: [
      repo({
        name: "linux-core",
        createdAt: "2011-01-01T00:00:00Z",
        pushedAt: "2026-12-01T00:00:00Z",
        stars: 90000,
        language: "C",
        description: "The flagship.",
      }),
    ],
    profileExtras: { createdAt: "2005-04-01T00:00:00Z", name: "Maintainer" },
  });
  void weights;
  return wrap;
}

/** 5. Active year but zero external PRs — OSS chapter omitted. */
export function fixtureZeroExternalPrs(): WrapData {
  const days = fillYear(2026, (_, i) => (i % 4 === 0 ? 5 : 0));
  return assembleWrap({
    login: "solo-builder",
    days,
    previousDays: fillYear(2025, (_, i) => (i % 6 === 0 ? 4 : 0)),
    repos: [
      repo({ name: "alpha", createdAt: "2026-01-10T00:00:00Z" }),
      repo({ name: "beta", createdAt: "2026-02-10T00:00:00Z" }),
      repo({ name: "gamma", createdAt: "2026-03-10T00:00:00Z" }),
      repo({ name: "delta", createdAt: "2025-01-01T00:00:00Z", pushedAt: "2026-08-01T00:00:00Z" }),
    ],
    collaboration: {
      pullRequests: 5,
      externalPullRequests: 0,
      externalRepos: [],
    },
  });
}

/** 6. Extreme long username + repository name. */
export function fixtureLongNames(): WrapData {
  const days = fillYear(2026, (_, i) => (i % 5 === 0 ? 3 : 0));
  return assembleWrap({
    login: LONG_LOGIN,
    days,
    previousDays: fillYear(2025, (_, i) => (i % 8 === 0 ? 2 : 0)),
    repos: [
      repo({
        owner: LONG_LOGIN,
        name: LONG_REPO,
        createdAt: "2026-02-01T00:00:00Z",
        pushedAt: "2026-11-01T00:00:00Z",
        stars: 42,
        description: "A very long repository name used to stress typography and export layouts.",
      }),
      repo({
        owner: LONG_LOGIN,
        name: "short",
        createdAt: "2026-04-01T00:00:00Z",
      }),
      repo({
        owner: LONG_LOGIN,
        name: "another-quite-lengthy-repository-identifier-for-overflow",
        createdAt: "2026-05-01T00:00:00Z",
      }),
    ],
    profileExtras: {
      createdAt: "2016-01-01T00:00:00Z",
      name: "Super Long Developer Handle Overflow Test 2026",
      bio: null,
      location: null,
      company: null,
    },
    collaboration: {
      pullRequests: 4,
      externalPullRequests: 3,
      externalRepos: ["apache/arrow", "pola-rs/polars", "duckdb/duckdb"],
    },
  });
}

/** 7. Missing profile fields + fallback avatar. */
export function fixtureMissingProfile(): WrapData {
  const days = fillYear(2026, (_, i) => (i % 10 === 0 ? 2 : 0));
  return assembleWrap({
    login: "anon-dev",
    days,
    previousDays: null,
    repos: [
      repo({ name: "one", createdAt: "2026-01-01T00:00:00Z" }),
      repo({ name: "two", createdAt: "2026-02-01T00:00:00Z" }),
      repo({ name: "three", createdAt: "2026-03-01T00:00:00Z" }),
    ],
    profileExtras: {
      name: null,
      bio: null,
      location: null,
      company: null,
      blog: null,
      avatarUrl: "https://avatars.githubusercontent.com/u/0?v=4",
      createdAt: "2022-06-01T00:00:00Z",
    },
  });
}

/** 9. Private repos present — share payloads must strip them. */
export function fixturePrivateShareSafety(): WrapData {
  const days = fillYear(2026, (_, i) => (i % 6 === 0 ? 4 : 0));
  return assembleWrap({
    login: "private-mix",
    days,
    previousDays: fillYear(2025, (_, i) => (i % 7 === 0 ? 3 : 0)),
    repos: [
      repo({
        name: "public-app",
        createdAt: "2026-01-01T00:00:00Z",
        private: false,
        stars: 10,
      }),
      repo({
        name: "secret-sauce",
        createdAt: "2026-02-01T00:00:00Z",
        private: true,
        stars: 0,
        description: "should never appear in public share",
      }),
      repo({
        name: "also-public",
        createdAt: "2026-03-01T00:00:00Z",
        private: false,
      }),
    ],
    includesPrivate: true,
    dataMode: "oauth",
    collaboration: {
      pullRequests: 6,
      externalPullRequests: 2,
      externalRepos: ["vercel/next.js", "facebook/react"],
    },
  });
}

export const EDGE_FIXTURES = {
  newMidYear: fixtureNewMidYearUser,
  zero: fixtureZeroContributions,
  nearZero: fixtureNearZeroContributions,
  highVolume: fixtureHighVolume150Repos,
  singleRepo: fixtureSingleRepoMaintainer,
  zeroExternal: fixtureZeroExternalPrs,
  longNames: fixtureLongNames,
  missingProfile: fixtureMissingProfile,
  privateShare: fixturePrivateShareSafety,
} as const;
