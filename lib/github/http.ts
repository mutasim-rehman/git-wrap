import {
  GitHubRateLimitError,
  GitHubUpstreamError,
  isRateLimited,
  resetFromHeaders,
} from "./errors";

export type GitHubAuth = {
  token?: string;
};

const API = "https://api.github.com";

export function githubHeaders(auth?: GitHubAuth, accept = "application/vnd.github+json"): HeadersInit {
  const headers: Record<string, string> = {
    Accept: accept,
    "User-Agent": "GitWrap/1.0 (+https://github.com/mutasim-rehman/git-wrap)",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (auth?.token) {
    headers.Authorization = `Bearer ${auth.token}`;
  }
  return headers;
}

export async function githubFetch(
  path: string,
  auth?: GitHubAuth,
  init?: RequestInit,
): Promise<Response> {
  const url = path.startsWith("http") ? path : `${API}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        ...githubHeaders(auth),
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    });
  } catch (error) {
    throw new GitHubUpstreamError(
      error instanceof Error ? error.message : "Network error contacting GitHub",
      0,
    );
  }

  if (isRateLimited(response.status, response.headers)) {
    throw new GitHubRateLimitError(
      resetFromHeaders(response.headers),
      Number(response.headers.get("x-ratelimit-remaining") ?? 0),
    );
  }

  return response;
}

export async function githubJson<T>(
  path: string,
  auth?: GitHubAuth,
  init?: RequestInit,
): Promise<T> {
  const response = await githubFetch(path, auth, init);
  if (!response.ok) {
    throw new GitHubUpstreamError(
      `GitHub request failed (${response.status}) for ${path}`,
      response.status,
    );
  }
  return (await response.json()) as T;
}
