import type { GitHubProfile, RepoSummary } from "@/lib/types";
import { GitHubNotFoundError, GitHubUpstreamError } from "./errors";
import { githubFetch, githubJson, type GitHubAuth } from "./http";

type RestUser = {
  login: string;
  name: string | null;
  bio: string | null;
  avatar_url: string;
  html_url: string;
  company: string | null;
  location: string | null;
  blog: string | null;
  created_at: string;
  followers: number;
  following: number;
  public_repos: number;
};

type RestRepo = {
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  created_at: string;
  pushed_at: string | null;
  fork: boolean;
  private: boolean;
};

export async function fetchProfile(
  username: string,
  auth?: GitHubAuth,
): Promise<GitHubProfile> {
  const response = await githubFetch(`/users/${encodeURIComponent(username)}`, auth);
  if (response.status === 404) {
    throw new GitHubNotFoundError(username);
  }
  if (!response.ok) {
    throw new GitHubUpstreamError(
      `Failed to load GitHub profile (${response.status})`,
      response.status,
    );
  }
  const user = (await response.json()) as RestUser;
  return {
    login: user.login,
    name: user.name,
    bio: user.bio,
    avatarUrl: user.avatar_url,
    htmlUrl: user.html_url,
    company: user.company,
    location: user.location,
    blog: user.blog,
    createdAt: user.created_at,
    followers: user.followers,
    following: user.following,
    publicRepos: user.public_repos,
  };
}

export async function fetchRepos(
  username: string,
  auth: GitHubAuth | undefined,
  maxPages: number,
): Promise<{ repos: RepoSummary[]; truncated: boolean }> {
  const repos: RepoSummary[] = [];
  for (let page = 1; page <= maxPages; page += 1) {
    const batch = await githubJson<RestRepo[]>(
      `/users/${encodeURIComponent(username)}/repos?per_page=100&page=${page}&sort=updated`,
      auth,
    );
    repos.push(
      ...batch.map((repo) => ({
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description,
        htmlUrl: repo.html_url,
        language: repo.language,
        stars: repo.stargazers_count,
        forks: repo.forks_count,
        createdAt: repo.created_at,
        pushedAt: repo.pushed_at,
        fork: repo.fork,
        private: repo.private,
      })),
    );
    if (batch.length < 100) {
      return { repos, truncated: false };
    }
  }
  return { repos, truncated: true };
}

export async function fetchAuthenticatedLogin(auth: GitHubAuth): Promise<string | null> {
  try {
    const user = await githubJson<{ login: string }>("/user", auth);
    return user.login;
  } catch {
    return null;
  }
}
