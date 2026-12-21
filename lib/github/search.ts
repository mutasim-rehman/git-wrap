import { githubJson, type GitHubAuth } from "./http";

type SearchResponse = {
  total_count: number;
  items: {
    repository_url: string;
    title: string;
    user?: { login: string } | null;
    pull_request?: { merged_at: string | null };
  }[];
};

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
  perPage = 10,
): Promise<SearchResponse> {
  return githubJson<SearchResponse>(
    `/search/issues?q=${encodeURIComponent(query)}&per_page=${perPage}`,
    auth,
  );
}

export type SearchCollaboration = {
  pullRequests: number;
  mergedPullRequests: number;
  issues: number;
  reviews: number;
  externalPullRequests: number;
  externalRepos: string[];
  externalHits: { repo: string; author: string | null }[];
};

export async function fetchSearchCollaboration(
  username: string,
  year: number,
  fromDate: string,
  toDate: string,
  auth?: GitHubAuth,
): Promise<SearchCollaboration> {
  const range = `created:${fromDate}..${toDate}`;
  const [pullRequests, mergedPullRequests, issues, reviews, external] =
    await Promise.all([
      searchCount(`author:${username} type:pr ${range}`, auth),
      searchCount(`author:${username} type:pr is:merged ${range}`, auth),
      searchCount(`author:${username} type:issue ${range}`, auth),
      searchCount(`reviewed-by:${username} type:pr ${range}`, auth),
      searchItems(
        `author:${username} type:pr -user:${username} ${range}`,
        auth,
        40,
      ),
    ]);

  const externalHits = external.items.map((item) => ({
    repo: item.repository_url.replace("https://api.github.com/repos/", ""),
    author: item.user?.login ?? null,
  }));
  const externalRepos = [...new Set(externalHits.map((item) => item.repo))];

  return {
    pullRequests,
    mergedPullRequests,
    issues,
    reviews,
    externalPullRequests: external.total_count,
    externalRepos,
    externalHits,
  };
}

export { searchCount };
