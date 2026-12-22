import type { ContributionDay, RepoSummary } from "@/lib/types";
import { GitHubNotFoundError, GitHubUpstreamError } from "./errors";
import { githubFetch, type GitHubAuth } from "./http";

const QUERY = `
query GitWrapUser($login: String!, $from: DateTime!, $to: DateTime!, $after: String) {
  user(login: $login) {
    login
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalIssueContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      restrictedContributionsCount
      commitContributionsByRepository(maxRepositories: 25) {
        contributions { totalCount }
        repository { nameWithOwner isFork }
      }
      pullRequestContributionsByRepository(maxRepositories: 25) {
        contributions { totalCount }
        repository { nameWithOwner owner { login } }
      }
      pullRequestReviewContributionsByRepository(maxRepositories: 25) {
        contributions { totalCount }
        repository { nameWithOwner owner { login } }
      }
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
    repositories(
      first: 100
      after: $after
      ownerAffiliations: OWNER
      orderBy: { field: PUSHED_AT, direction: DESC }
    ) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        name
        nameWithOwner
        description
        url
        isFork
        isPrivate
        stargazerCount
        forkCount
        createdAt
        pushedAt
        primaryLanguage { name color }
      }
    }
  }
}
`;

type RepoContribution = {
  contributions: { totalCount: number };
  repository: { nameWithOwner: string; owner?: { login: string } | null };
};

type GraphQlRepo = {
  name: string;
  nameWithOwner: string;
  description: string | null;
  url: string;
  isFork: boolean;
  isPrivate: boolean;
  stargazerCount: number;
  forkCount: number;
  createdAt: string;
  pushedAt: string | null;
  primaryLanguage: { name: string; color: string | null } | null;
};

type GraphQlResponse = {
  data?: {
    user: null | {
      login: string;
      contributionsCollection: {
        totalCommitContributions: number;
        totalIssueContributions: number;
        totalPullRequestContributions: number;
        totalPullRequestReviewContributions: number;
        restrictedContributionsCount: number;
        commitContributionsByRepository: {
          contributions: { totalCount: number };
          repository: { nameWithOwner: string; isFork: boolean };
        }[];
        pullRequestContributionsByRepository: RepoContribution[] | null;
        pullRequestReviewContributionsByRepository: RepoContribution[] | null;
        contributionCalendar: {
          totalContributions: number;
          weeks: {
            contributionDays: {
              date: string;
              contributionCount: number;
              contributionLevel: string;
            }[];
          }[];
        };
      };
      repositories: {
        totalCount: number;
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
        nodes: GraphQlRepo[];
      };
    };
  };
  errors?: { message: string; type?: string }[];
};

const LEVEL_MAP: Record<string, 0 | 1 | 2 | 3 | 4> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

export type GraphQlBundle = {
  commits: number;
  issues: number;
  pullRequests: number;
  reviews: number;
  restricted: number;
  total: number;
  days: ContributionDay[];
  repos: RepoSummary[];
  repoTotal: number;
  commitWeights: { fullName: string; commits: number }[];
  externalHits: { repo: string; author: string | null }[];
};

/** Repositories owned by someone else, from contribution-by-repository groups. */
export function collectExternalRepos(
  login: string,
  groups: (RepoContribution | null | undefined)[] | null | undefined,
): { repo: string; author: string | null }[] {
  const seen = new Set<string>();
  const hits: { repo: string; author: string | null }[] = [];
  for (const item of groups ?? []) {
    const owner = item?.repository?.owner?.login;
    const repo = item?.repository?.nameWithOwner;
    if (!owner || !repo || (item?.contributions?.totalCount ?? 0) <= 0) continue;
    if (owner.toLowerCase() === login.toLowerCase()) continue;
    if (seen.has(repo)) continue;
    seen.add(repo);
    hits.push({ repo, author: null });
  }
  return hits;
}

function mapRepo(node: GraphQlRepo): RepoSummary {
  return {
    name: node.name,
    fullName: node.nameWithOwner,
    description: node.description,
    htmlUrl: node.url,
    language: node.primaryLanguage?.name ?? null,
    stars: node.stargazerCount,
    forks: node.forkCount,
    createdAt: node.createdAt,
    pushedAt: node.pushedAt,
    fork: node.isFork,
    private: node.isPrivate,
  };
}

async function runQuery(
  auth: GitHubAuth,
  variables: Record<string, unknown>,
): Promise<GraphQlResponse> {
  const response = await githubFetch("/graphql", auth, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: QUERY, variables }),
  });
  if (!response.ok) {
    throw new GitHubUpstreamError(
      `GitHub GraphQL failed (${response.status})`,
      response.status,
    );
  }
  return (await response.json()) as GraphQlResponse;
}

export async function fetchGraphQlBundle(
  username: string,
  from: string,
  to: string,
  auth: GitHubAuth,
  maxPages = 5,
): Promise<GraphQlBundle> {
  const first = await runQuery(auth, {
    login: username,
    from,
    to,
    after: null,
  });

  if (first.errors?.some((error) => /could not resolve/i.test(error.message))) {
    throw new GitHubNotFoundError(username);
  }
  if (!first.data?.user) {
    if (first.errors?.length) {
      throw new GitHubUpstreamError(first.errors[0].message, 502);
    }
    throw new GitHubNotFoundError(username);
  }

  const user = first.data.user;
  const collection = user.contributionsCollection;
  const days: ContributionDay[] = [];
  for (const week of collection.contributionCalendar.weeks) {
    for (const day of week.contributionDays) {
      days.push({
        date: day.date,
        count: day.contributionCount,
        level: LEVEL_MAP[day.contributionLevel] ?? 0,
      });
    }
  }
  days.sort((a, b) => a.date.localeCompare(b.date));

  const repos = user.repositories.nodes.filter(Boolean).map(mapRepo);
  let cursor = user.repositories.pageInfo.endCursor;
  let hasNext = user.repositories.pageInfo.hasNextPage;
  let pages = 1;

  while (hasNext && pages < maxPages && cursor) {
    const page = await runQuery(auth, {
      login: username,
      from,
      to,
      after: cursor,
    });
    const nextRepos = page.data?.user?.repositories;
    if (!nextRepos) break;
    repos.push(...nextRepos.nodes.filter(Boolean).map(mapRepo));
    hasNext = nextRepos.pageInfo.hasNextPage;
    cursor = nextRepos.pageInfo.endCursor;
    pages += 1;
  }

  return {
    commits: collection.totalCommitContributions,
    issues: collection.totalIssueContributions,
    pullRequests: collection.totalPullRequestContributions,
    reviews: collection.totalPullRequestReviewContributions,
    restricted: collection.restrictedContributionsCount,
    total: collection.contributionCalendar.totalContributions,
    days,
    repos,
    repoTotal: user.repositories.totalCount,
    commitWeights: (collection.commitContributionsByRepository ?? [])
      .filter((item) => item.repository && !item.repository.isFork)
      .map((item) => ({
        fullName: item.repository.nameWithOwner,
        commits: item.contributions.totalCount,
      })),
    externalHits: [
      ...collectExternalRepos(user.login, collection.pullRequestContributionsByRepository),
      ...collectExternalRepos(user.login, collection.pullRequestReviewContributionsByRepository),
    ].filter((hit, index, all) => all.findIndex((item) => item.repo === hit.repo) === index),
  };
}

const PRIOR_QUERY = `
query GitWrapPrior($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

export async function fetchPriorYearCalendar(
  username: string,
  from: string,
  to: string,
  year: number,
  auth: GitHubAuth,
): Promise<{ total: number; days: ContributionDay[] } | null> {
  const response = await githubFetch("/graphql", auth, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: PRIOR_QUERY,
      variables: { login: username, from, to },
    }),
  });
  if (!response.ok) return null;
  const json = (await response.json()) as {
    data?: {
      user: null | {
        contributionsCollection: {
          contributionCalendar: {
            totalContributions: number;
            weeks: {
              contributionDays: {
                date: string;
                contributionCount: number;
                contributionLevel: string;
              }[];
            }[];
          };
        };
      };
    };
  };
  const calendar = json.data?.user?.contributionsCollection.contributionCalendar;
  if (!calendar) return null;
  const days: ContributionDay[] = [];
  for (const week of calendar.weeks) {
    for (const day of week.contributionDays) {
      if (!day.date.startsWith(String(year))) continue;
      days.push({
        date: day.date,
        count: day.contributionCount,
        level: LEVEL_MAP[day.contributionLevel] ?? 0,
      });
    }
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  const daySum = days.reduce((sum, day) => sum + day.count, 0);
  return { total: days.length ? daySum : calendar.totalContributions, days };
}
