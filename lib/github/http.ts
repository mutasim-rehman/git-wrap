import { noteFromUrl, pauseSearchUntil } from "./budget";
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
const ALLOWED_HOSTS = new Set(["api.github.com", "github.com"]);

/** Rejects any URL that is not HTTPS on api.github.com or github.com. */
export function assertGitHubUrl(input: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new GitHubUpstreamError("Refusing a malformed GitHub URL", 400);
  }
  if (parsed.protocol !== "https:") {
    throw new GitHubUpstreamError("Refusing a non-HTTPS GitHub URL", 400);
  }
  if (!ALLOWED_HOSTS.has(parsed.hostname)) {
    throw new GitHubUpstreamError("Refusing a request outside GitHub", 400);
  }
  if (parsed.username || parsed.password) {
    throw new GitHubUpstreamError("Refusing GitHub credentials in a URL", 400);
  }
  return parsed;
}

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

async function fetchOnce(url: string, auth: GitHubAuth | undefined, init?: RequestInit): Promise<Response> {
  noteFromUrl(url);
  try {
    return await fetch(url, {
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
}

export async function githubFetch(
  path: string,
  auth?: GitHubAuth,
  init?: RequestInit,
): Promise<Response> {
  const url = assertGitHubUrl(path.startsWith("http") ? path : `${API}${path}`).toString();
  let response = await fetchOnce(url, auth, init);
  if (response.status === 502 || response.status === 503 || response.status === 504) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    response = await fetchOnce(url, auth, init);
  }

  const remaining = Number(response.headers.get("x-ratelimit-remaining"));
  if (url.includes("/search/") && Number.isFinite(remaining) && remaining <= 1) {
    pauseSearchUntil(resetFromHeaders(response.headers));
  }

  if (isRateLimited(response.status, response.headers)) {
    const resetAt = resetFromHeaders(response.headers);
    if (url.includes("/search/")) pauseSearchUntil(resetAt);
    throw new GitHubRateLimitError(resetAt, Number.isFinite(remaining) ? remaining : 0);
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
