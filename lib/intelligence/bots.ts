const BOT_LOGINS = new Set([
  "dependabot",
  "dependabot-preview",
  "renovate",
  "renovate-bot",
  "github-actions",
  "github-actions[bot]",
  "greenkeeper",
  "snyk-bot",
  "codecov",
  "codecov-io",
  "imgbot",
  "allcontributors",
  "semantic-release-bot",
  "mergify",
  "restyled-io",
  "depfu",
  "pyup-bot",
  "whitesource-bolt-for-github",
]);

export function isBotLogin(login: string | null | undefined): boolean {
  if (!login) return false;
  const value = login.trim().toLowerCase();
  if (!value) return false;
  if (value.endsWith("[bot]") || value.endsWith("-bot") || value.endsWith("_bot")) {
    return true;
  }
  return BOT_LOGINS.has(value);
}

export function repoOwner(fullName: string): string {
  return fullName.split("/")[0] ?? fullName;
}
