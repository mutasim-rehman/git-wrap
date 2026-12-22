export class GitHubRateLimitError extends Error {
  resetAt: Date;
  remaining: number;

  constructor(resetAt: Date, remaining = 0) {
    super("GitHub API rate limit exceeded");
    this.name = "GitHubRateLimitError";
    this.resetAt = resetAt;
    this.remaining = remaining;
  }
}

export class GitHubNotFoundError extends Error {
  constructor(username: string) {
    super(`GitHub user not found: ${username}`);
    this.name = "GitHubNotFoundError";
  }
}

export class GitHubUpstreamError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "GitHubUpstreamError";
    this.status = status;
  }
}

export function resetFromHeaders(headers: Headers): Date {
  const reset = headers.get("x-ratelimit-reset");
  if (reset) {
    const seconds = Number(reset);
    if (Number.isFinite(seconds) && seconds > 0) {
      return new Date(seconds * 1000);
    }
  }
  const retry = headers.get("retry-after");
  if (retry) {
    const seconds = Number(retry);
    if (Number.isFinite(seconds)) {
      return new Date(Date.now() + seconds * 1000);
    }
  }
  return new Date(Date.now() + 60_000);
}

export function isRateLimited(status: number, headers: Headers): boolean {
  if (status !== 403 && status !== 429) return false;
  const remaining = headers.get("x-ratelimit-remaining");
  if (remaining === "0") return true;
  if (status === 429) return true;
  return false;
}
