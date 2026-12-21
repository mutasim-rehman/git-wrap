import { githubJson, type GitHubAuth } from "./http";

type SearchResponse = {
  total_count: number;
  items: {
    repository_url: string;
    title: string;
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
        10,
      ),
    ]);

  const externalRepos = [
    ...new Set(
      external.items.map((item) =>
        item.repository_url.replace("https://api.github.com/repos/", ""),
      ),
    ),
  ];

  return {
    pullRequests,
    mergedPullRequests,
    issues,
    reviews,
    externalPullRequests: external.total_count,
    externalRepos,
  };
}

export { searchCount };
