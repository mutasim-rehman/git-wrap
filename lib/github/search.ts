import { GitHubRateLimitError, GitHubUpstreamError } from "./errors";
import { isSearchPaused } from "./budget";
import { githubJson, type GitHubAuth } from "./http";

type SearchResponse = {
  total_count: number;
  items: {
    repository_url: string;
    html_url?: string;
    title: string;
    state?: string;
    created_at?: string;
    user?: { login: string } | null;
    pull_request?: { merged_at: string | null };
  }[];
};

export type SearchCollaboration = {
  pullRequests: number | null;
  mergedPullRequests: number | null;
  issues: number | null;
  reviews: number | null;
  externalPullRequests: number | null;
  externalRepos: string[];
  externalHits: { repo: string; author: string | null }[];
  /** Raw Search items for partial PR status sampling (public mode). */
  pullRequestItems: SearchResponse["items"];
  failures: string[];
};

const MAX_SEARCH_CALLS = 2;

async function searchCount(query: string, auth?: GitHubAuth): Promise<number> {
  const data = await githubJson<SearchResponse>(
    `/search/issues?q=${encodeURIComponent(query)}&per_page=1`,
    auth,
  );
  return data.total_count;
}

async function searchItems(
  query: string,
  auth: GitHubAuth | undefined,
  perPage = 20,
): Promise<SearchResponse> {
  return githubJson<SearchResponse>(
    `/search/issues?q=${encodeURIComponent(query)}&per_page=${perPage}`,
    auth,
  );
}

async function safely<T>(label: string, fn: () => Promise<T>): Promise<{ value: T | null; failure: string | null; rateLimited: boolean }> {
  if (isSearchPaused()) {
    return { value: null, failure: `${label}: search paused after a low rate-limit budget`, rateLimited: true };
  }
  try {
    return { value: await fn(), failure: null, rateLimited: false };
  } catch (error) {
    if (error instanceof GitHubRateLimitError) {
      return { value: null, failure: `${label}: rate limited`, rateLimited: true };
    }
    const message = error instanceof GitHubUpstreamError ? error.message : "request failed";
    return { value: null, failure: `${label}: ${message}`, rateLimited: false };
  }
}

/**
 * Public and fallback collaboration lookup.
 * At most two Search API calls: pull-request total, then external pull requests.
 * Issue, review, and merged counts are left null so a wrap does not spend five searches.
 * A failure in one call does not throw.
 */
export async function fetchSearchCollaboration(
  username: string,
  _year: number,
  fromDate: string,
  toDate: string,
  auth?: GitHubAuth,
): Promise<SearchCollaboration> {
  const range = `created:${fromDate}..${toDate}`;
  const failures: string[] = [];
  const pullRequests = await safely("pull requests", () =>
    searchCount(`author:${username} type:pr ${range}`, auth),
  );
  if (pullRequests.failure) failures.push(pullRequests.failure);

  let external: SearchResponse | null = null;
  if (!pullRequests.rateLimited) {
    const externalResult = await safely("external pull requests", () =>
      searchItems(`author:${username} type:pr -user:${username} ${range}`, auth, 20),
    );
    if (externalResult.failure) failures.push(externalResult.failure);
    external = externalResult.value;
  } else {
    failures.push("external pull requests: skipped because Search was rate limited");
  }

  const externalHits = (external?.items ?? []).map((item) => ({
    repo: item.repository_url.replace("https://api.github.com/repos/", ""),
    author: item.user?.login ?? null,
  }));

  return {
    pullRequests: pullRequests.value,
    mergedPullRequests: null,
    issues: null,
    reviews: null,
    externalPullRequests: external?.total_count ?? null,
    externalRepos: [...new Set(externalHits.map((item) => item.repo))],
    externalHits,
    pullRequestItems: external?.items ?? [],
    failures,
  };
}

export { searchCount, MAX_SEARCH_CALLS };
