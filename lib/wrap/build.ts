import { cacheGet, cacheSet, singleflight, WRAP_TTL_MS } from "@/lib/cache";
import { tenureLabel } from "@/lib/format";
import { createBudget, runWithBudget } from "@/lib/github/budget";
import { fetchPublicCalendar } from "@/lib/github/calendar";
import {
  GitHubNotFoundError,
  GitHubRateLimitError,
  GitHubUpstreamError,
} from "@/lib/github/errors";
import { fetchGraphQlBundle, fetchPriorYearCalendar } from "@/lib/github/graphql";
import {
  breakdownFromSearchItems,
  fetchPullRequestStatus,
} from "@/lib/github/pullRequests";
import { runIntelligence } from "@/lib/intelligence";
import type { RepoCommitWeight } from "@/lib/intelligence/projectDna";
import { planNarrative } from "@/lib/narrative";
import { fetchProfile, fetchRepos } from "@/lib/github/rest";
import { fetchSearchCollaboration } from "@/lib/github/search";
import type {
  DataMode,
  PullRequestStatusBreakdown,
  RepoSummary,
  WrapData,
  WrapDiagnostics,
} from "@/lib/types";
import { isValidUsername, SUPPORTED_YEARS, yearRange } from "@/lib/validate";
import { computeLanguages } from "./languages";
import { computeRhythm } from "./rhythm";
import { verifiedContributionTotal } from "./totals";

export type BuildWrapInput = {
  username: string;
  year: number;
  serverToken?: string;
  oauthToken?: string;
  oauthLogin?: string;
};

function originalRepos(repos: RepoSummary[]): RepoSummary[] {
  return repos.filter((repo) => !repo.fork);
}

function inYear(iso: string, year: number): boolean {
  return iso.startsWith(String(year));
}

function cacheKeyFor(input: BuildWrapInput, dataMode: DataMode, viewingSelf: boolean): string {
  return `wrap:v5:${input.username.toLowerCase()}:${input.year}:${dataMode}:${viewingSelf ? "self" : "other"}`;
}

function withCacheDiagnostics(wrap: WrapData, cache: WrapDiagnostics["cache"]): WrapData {
  return {
    ...wrap,
    diagnostics: {
      durationMs: 0,
      apiCalls: 0,
      searchCalls: 0,
      cache,
    },
  };
}

export async function buildWrap(input: BuildWrapInput): Promise<WrapData> {
  if (
    !isValidUsername(input.username) ||
    !SUPPORTED_YEARS.includes(input.year as (typeof SUPPORTED_YEARS)[number])
  ) {
    throw new GitHubUpstreamError("Invalid wrap request", 400);
  }
  const viewingSelf =
    Boolean(input.oauthToken) &&
    input.oauthLogin?.toLowerCase() === input.username.toLowerCase();
  const token = viewingSelf ? input.oauthToken : input.serverToken;
  const dataMode: DataMode = viewingSelf ? "oauth" : token ? "token" : "public";
  const key = cacheKeyFor(input, dataMode, viewingSelf);
  const cached = cacheGet<WrapData>(key);
  if (cached?.state === "fresh") return withCacheDiagnostics(cached.value, "hit");
  if (cached?.state === "stale") {
    void singleflight(key, () => produceWrap(input, key)).catch(() => undefined);
    return withCacheDiagnostics(cached.value, "revalidating");
  }
  return singleflight(key, () => produceWrap(input, key));
}

async function produceWrap(input: BuildWrapInput, cacheKey: string): Promise<WrapData> {
  const budget = createBudget();
  const started = performance.now();
  return runWithBudget(budget, async () => {
    const wrap = await produceWrapInner(input);
    const diagnostics: WrapDiagnostics = {
      durationMs: Math.round(performance.now() - started),
      apiCalls: budget.apiCalls,
      searchCalls: budget.searchCalls,
      cache: "miss",
    };
    const stored = { ...wrap, diagnostics };
    cacheSet(cacheKey, stored, WRAP_TTL_MS);
    return stored;
  });
}

async function produceWrapInner(input: BuildWrapInput): Promise<WrapData> {
  const username = input.username;
  const year = input.year;
  const viewingSelf =
    Boolean(input.oauthToken) &&
    input.oauthLogin?.toLowerCase() === username.toLowerCase();
  const token = viewingSelf ? input.oauthToken : input.serverToken;
  const dataMode: DataMode = viewingSelf ? "oauth" : token ? "token" : "public";

  const range = yearRange(year);
  const auth = token ? { token } : undefined;
  const limitations: string[] = [];

  const profile = await fetchProfile(username, auth);

  let days = [] as WrapData["contributions"]["days"];
  let total: number | null = null;
  let commits: number | null = null;
  let issues: number | null = null;
  let pullRequests: number | null = null;
  let reviews: number | null = null;
  let restricted: number | null = null;
  let contributionSource: WrapData["contributions"]["source"] = "unavailable";
  let repos: RepoSummary[] = [];
  let reposTruncated = false;
  let commitWeights: RepoCommitWeight[] | null = null;
  let graphExternal: { repo: string; author: string | null }[] = [];

  if (token) {
    try {
      const graph = await fetchGraphQlBundle(
        profile.login,
        range.from,
        range.to,
        { token },
        viewingSelf ? 8 : 6,
      );
      days = graph.days.filter((day) => day.date.startsWith(String(year)));
      // Canonical total = sum of year-filtered days so every surface shares one number.
      total = verifiedContributionTotal(days, graph.total);
      commits = graph.commits;
      issues = graph.issues;
      pullRequests = graph.pullRequests;
      reviews = graph.reviews;
      restricted = graph.restricted;
      contributionSource = "graphql";
      repos = graph.repos;
      reposTruncated = graph.repoTotal > graph.repos.length;
      commitWeights = graph.commitWeights;
      graphExternal = graph.externalHits;
    } catch (error) {
      if (error instanceof GitHubRateLimitError || error instanceof GitHubNotFoundError) {
        throw error;
      }
      limitations.push(
        "GraphQL contribution data was unavailable, so GitWrap fell back to the public calendar and REST APIs.",
      );
    }
  }

  if (contributionSource !== "graphql") {
    const calendar = await fetchPublicCalendar(
      profile.login,
      year,
      range.fromDate,
      range.toDate,
    );
    days = calendar.days.filter((day) => day.date.startsWith(String(year)));
    total = verifiedContributionTotal(days, calendar.total);
    contributionSource = "public-calendar";
    const repoResult = await fetchRepos(profile.login, auth, token ? 8 : 3);
    repos = repoResult.repos;
    reposTruncated = repoResult.truncated;
    limitations.push(
      "Commit totals need a server GITHUB_TOKEN or GitHub sign-in. Public mode uses the contribution calendar and at most two Search requests.",
    );
  }

  if (!viewingSelf) {
    limitations.push(
      "Private repository activity is only included when you sign in with GitHub and wrap your own username.",
    );
  } else {
    limitations.push(
      "Signed-in wrap includes private contribution counts GitHub exposes to your account.",
    );
  }

  if (reposTruncated) {
    limitations.push(
      "Repository lists were truncated to stay within GitHub API limits; language and star totals reflect the fetched set.",
    );
  }

  let search = {
    pullRequests: pullRequests,
    mergedPullRequests: null as number | null,
    issues: issues,
    reviews: reviews,
    externalPullRequests: null as number | null,
    externalRepos: [] as string[],
    externalHits: [] as { repo: string; author: string | null }[],
  };
  let pullRequestStatus: PullRequestStatusBreakdown | null = null;
  let collabSource: WrapData["collaboration"]["source"] =
    contributionSource === "graphql" ? "graphql" : "search";

  if (contributionSource === "graphql") {
    search = {
      pullRequests,
      mergedPullRequests: null,
      issues,
      reviews,
      externalPullRequests: null,
      externalRepos: graphExternal.map((hit) => hit.repo),
      externalHits: graphExternal,
    };
    collabSource = "graphql";
    limitations.push(
      "External repositories come from the contribution collection in the same GraphQL request. Search was not called.",
    );
    if (token) {
      try {
        pullRequestStatus = await fetchPullRequestStatus(
          profile.login,
          year,
          range.fromDate,
          range.toDate,
          { token },
        );
        search.mergedPullRequests = pullRequestStatus.merged;
        if (pullRequestStatus.submitted != null) {
          // Prefer authored PR census when GraphQL contribution total disagrees.
          search.pullRequests = pullRequestStatus.submitted;
          pullRequests = pullRequestStatus.submitted;
        }
      } catch {
        limitations.push(
          "Pull request status breakdown (merged / open / closed) could not be loaded from GraphQL.",
        );
      }
    }
  } else {
    const searched = await fetchSearchCollaboration(
      profile.login,
      year,
      range.fromDate,
      range.toDate,
      auth,
    );
    search = {
      pullRequests: searched.pullRequests,
      mergedPullRequests: null,
      issues: null,
      reviews: null,
      externalPullRequests: searched.externalPullRequests,
      externalRepos: searched.externalRepos,
      externalHits: searched.externalHits,
    };
    pullRequests = searched.pullRequests;
    issues = null;
    reviews = null;
    pullRequestStatus = breakdownFromSearchItems(
      searched.pullRequests,
      searched.pullRequestItems,
    );
    search.mergedPullRequests = pullRequestStatus.merged;
    collabSource = searched.failures.length && searched.pullRequests == null && searched.externalHits.length === 0
      ? "unavailable"
      : "search";
    if (searched.failures.length) {
      limitations.push(
        "Some Search requests failed and were skipped. Issue and review counts are omitted so a wrap stays within two Search calls.",
      );
    } else {
      limitations.push(
        "Public mode uses two Search requests: pull request total and external pull requests. Merged / open / closed are omitted so sampled page counts are never shown beside the complete submitted total.",
      );
    }
  }

  const originals = originalRepos(repos);
  const newRepos = originals
    .filter((repo) => inYear(repo.createdAt, year))
    .sort((a, b) => b.stars - a.stars || b.createdAt.localeCompare(a.createdAt));
  const topRepos = [...originals]
    .sort((a, b) => b.stars - a.stars || (b.pushedAt ?? "").localeCompare(a.pushedAt ?? ""))
    .slice(0, 5);
  const totalStars = originals.reduce((sum, repo) => sum + repo.stars, 0);
  const languages = computeLanguages(repos);
  const rhythm = computeRhythm(days);
  // Keep the full launch count for storytelling; UI lists stay capped below.

  const emptyYear =
    (total ?? 0) === 0 &&
    newRepos.length === 0 &&
    (search.pullRequests ?? 0) === 0 &&
    (search.issues ?? 0) === 0;

  const draft = {
    year,
    generatedAt: new Date().toISOString(),
    dataMode,
    includesPrivate: viewingSelf,
    limitations,
    profile,
    tenureLabel: tenureLabel(profile.createdAt),
    contributions: {
      total,
      source: contributionSource,
      commits,
      pullRequests,
      issues,
      reviews,
      restricted,
      days,
    },
    rhythm,
    languages,
    shipped: {
      newRepos: newRepos.slice(0, 24),
      topRepos,
      totalStars,
      originalRepoCount: originals.length,
    },
    collaboration: {
      pullRequests: search.pullRequests,
      mergedPullRequests: search.mergedPullRequests,
      issues: search.issues,
      reviews: search.reviews,
      externalPullRequests: search.externalPullRequests,
      externalRepos: search.externalRepos,
      source: collabSource,
      pullRequestStatus,
    },
    emptyYear,
  };

  let previousDays: WrapData["contributions"]["days"] | null = null;
  let previousTotal: number | null = null;
  if (year > 2024 || year === 2024) {
    try {
      const prior = yearRange(year - 1);
      if (token && contributionSource === "graphql") {
        const calendar = await fetchPriorYearCalendar(
          profile.login,
          prior.from,
          prior.to,
          year - 1,
          { token },
        );
        previousDays = calendar?.days ?? null;
        previousTotal = verifiedContributionTotal(previousDays ?? [], calendar?.total ?? null);
      } else {
        const calendar = await fetchPublicCalendar(
          profile.login,
          year - 1,
          prior.fromDate,
          prior.toDate,
        );
        previousDays = calendar.days.filter((day) => day.date.startsWith(String(year - 1)));
        previousTotal = verifiedContributionTotal(previousDays, calendar.total);
      }
    } catch {
      limitations.push(
        "Prior-year contribution data could not be loaded, so year-over-year comparisons were omitted.",
      );
    }
  } else {
    limitations.push("Year-over-year comparison is available for 2025 and 2026.");
  }

  const intelligence = runIntelligence({
    year,
    login: profile.login,
    asOf: range.to,
    expectedDays: (Date.parse(range.toDate) - Date.parse(range.fromDate)) / 86_400_000 + 1,
    days,
    total: total ?? 0,
    repos,
    reposTruncated,
    languages,
    collaboration: draft.collaboration,
    externalHits: search.externalHits,
    commitWeights,
    previousDays,
    previousTotal,
  });

  const narrative = planNarrative({
    year,
    login: profile.login,
    tenureLabel: draft.tenureLabel,
    accountCreatedAt: profile.createdAt,
    emptyYear,
    contributions: draft.contributions,
    shipped: draft.shipped,
    languages,
    repos,
    achievements: intelligence.achievements,
    collaboration: draft.collaboration,
    intelligence: intelligence.report,
    archetype: intelligence.archetype,
  });

  return {
    ...draft,
    limitations,
    achievements: intelligence.achievements,
    archetype: intelligence.archetype,
    intelligence: intelligence.report,
    narrative,
    slides: narrative.slides,
  };
}

export function wrapErrorFromUnknown(error: unknown): {
  status: number;
  body: { code: string; message: string; resetAt?: string };
} {
  if (error instanceof GitHubNotFoundError) {
    return {
      status: 404,
      body: {
        code: "not_found",
        message: "That GitHub username does not exist.",
      },
    };
  }
  if (error instanceof GitHubRateLimitError) {
    return {
      status: 429,
      body: {
        code: "rate_limited",
        message: "GitHub rate-limited this request. Try again after the reset time.",
        resetAt: error.resetAt.toISOString(),
      },
    };
  }
  if (error instanceof GitHubUpstreamError && error.status === 400) {
    return {
      status: 400,
      body: {
        code: "invalid_username",
        message: "Enter a valid GitHub username.",
      },
    };
  }
  if (error instanceof GitHubUpstreamError && error.status === 0) {
    return {
      status: 502,
      body: {
        code: "network",
        message: "Could not reach GitHub. Check your connection and try again.",
      },
    };
  }
  return {
    status: 502,
    body: {
      code: "upstream",
      message: "GitHub returned an unexpected error while building this wrap.",
    },
  };
}
