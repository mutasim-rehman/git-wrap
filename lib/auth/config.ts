export function oauthConfigured(): boolean {
  return Boolean(
    process.env.GITHUB_CLIENT_ID &&
      process.env.GITHUB_CLIENT_SECRET &&
      (process.env.AUTH_SECRET || process.env.SESSION_SECRET),
  );
}

export function sessionSecret(): string | null {
  return process.env.AUTH_SECRET || process.env.SESSION_SECRET || null;
}

export function serverGitHubToken(): string | undefined {
  return process.env.GITHUB_TOKEN || process.env.GH_TOKEN || undefined;
}
