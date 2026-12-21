import { cacheGet, cacheSet, WRAP_TTL_MS } from "@/lib/cache";
import { tenureLabel } from "@/lib/format";
import { fetchPublicCalendar } from "@/lib/github/calendar";
import {
  GitHubNotFoundError,
  GitHubRateLimitError,
  GitHubUpstreamError,
} from "@/lib/github/errors";
import { fetchGraphQlBundle } from "@/lib/github/graphql";
import { fetchProfile, fetchRepos } from "@/lib/github/rest";
import { fetchSearchCollaboration } from "@/lib/github/search";
import type { DataMode, RepoSummary, WrapData } from "@/lib/types";
import { yearRange } from "@/lib/validate";
import { deriveAchievements } from "./achievements";
import { archetypeFromWrap } from "./archetype";
import { computeLanguages } from "./languages";
import { computeRhythm } from "./rhythm";
import { selectSlides } from "./slides";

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

export async function buildWrap(input: BuildWrapInput): Promise<WrapData> {
  const username = input.username;
  const year = input.year;
  const viewingSelf =
    Boolean(input.oauthToken) &&
    input.oauthLogin?.toLowerCase() === username.toLowerCase();
  const token = viewingSelf ? input.oauthToken : input.serverToken;
  const dataMode: DataMode = viewingSelf ? "oauth" : token ? "token" : "public";
  const cacheKey = `wrap:${username.toLowerCase()}:${year}:${dataMode}:${viewingSelf ? "self" : "other"}`;
  const cached = cacheGet<WrapData>(cacheKey);
  if (cached) return cached;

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
      total = graph.total;
      commits = graph.commits;
      issues = graph.issues;
      pullRequests = graph.pullRequests;
      reviews = graph.reviews;
      restricted = graph.restricted;
      contributionSource = "graphql";
      repos = graph.repos;
      reposTruncated = graph.repoTotal > graph.repos.length;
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
    days = calendar.days;
    total = calendar.total;
    contributionSource = "public-calendar";
    const repoResult = await fetchRepos(profile.login, auth, token ? 8 : 3);
    repos = repoResult.repos;
    reposTruncated = repoResult.truncated;
    limitations.push(
      "Commit, issue, pull request, and review totals from GraphQL need a server GITHUB_TOKEN or GitHub sign-in. Public mode uses the contribution calendar plus Search API counts.",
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
  };
  let collabSource: WrapData["collaboration"]["source"] =
    contributionSource === "graphql" ? "graphql" : "search";

  try {
    const searched = await fetchSearchCollaboration(
      profile.login,
      year,
      range.fromDate,
      range.toDate,
      auth,
    );
    search = {
      pullRequests: pullRequests ?? searched.pullRequests,
      mergedPullRequests: searched.mergedPullRequests,
      issues: issues ?? searched.issues,
      reviews: reviews ?? searched.reviews,
      externalPullRequests: searched.externalPullRequests,
      externalRepos: searched.externalRepos,
    };
    if (contributionSource !== "graphql") {
      pullRequests = searched.pullRequests;
      issues = searched.issues;
      reviews = searched.reviews;
      collabSource = "search";
    }
  } catch (error) {
    if (error instanceof GitHubRateLimitError) throw error;
    limitations.push(
      "Pull request search counts could not be loaded; collaboration slides use only metrics that were verified.",
    );
    collabSource = contributionSource === "graphql" ? "graphql" : "unavailable";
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
      newRepos: newRepos.slice(0, 8),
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
    },
    emptyYear,
  };

  const achievements = deriveAchievements(draft);
  const archetype = archetypeFromWrap({
    contributions: draft.contributions,
    rhythm: draft.rhythm,
    languages: draft.languages,
    shipped: draft.shipped,
    collaboration: draft.collaboration,
  });

  const withPersona = { ...draft, achievements, archetype };
  const wrap: WrapData = {
    ...withPersona,
    slides: selectSlides(withPersona),
  };

  cacheSet(cacheKey, wrap, WRAP_TTL_MS);
  return wrap;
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
