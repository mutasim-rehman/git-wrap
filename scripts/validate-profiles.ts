import { cacheClear } from "@/lib/cache";
import { GitHubRateLimitError } from "@/lib/github/errors";
import { buildWrap } from "@/lib/wrap/build";

const PROFILES = [
  "mutasim-rehman",
  "sindresorhus",
  "torvalds",
  "octocat",
  "gaearon",
  "tj",
  "antirez",
  "mitchellh",
  "yyx990803",
  "kentcdodds",
  "leerob",
  "shadcn",
  "rauchg",
  "ThePrimeagen",
  "geohot",
  "karpathy",
  "dhh",
  "fchollet",
  "mojombo",
  "defunkt",
];

type Row = {
  login: string;
  archetype?: string;
  insight?: string;
  theme?: string;
  contributions?: number | null;
  ms?: number;
  apiCalls?: number;
  searchCalls?: number;
  error?: string;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main(): Promise<void> {
  const token = process.env.GITHUB_TOKEN;
  const gapMs = token ? 400 : 12_000;
  cacheClear();
  const rows: Row[] = [];

  for (const login of PROFILES) {
    const started = performance.now();
    try {
      const wrap = await buildWrap({
        username: login,
        year: 2026,
        serverToken: token,
      });
      rows.push({
        login,
        archetype: wrap.archetype.id,
        insight: wrap.intelligence.surprising?.discovery ?? "(none)",
        theme: wrap.intelligence.surprising?.archetypeTheme,
        contributions: wrap.contributions.total,
        ms: Math.round(performance.now() - started),
        apiCalls: wrap.diagnostics?.apiCalls ?? 0,
        searchCalls: wrap.diagnostics?.searchCalls ?? 0,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "failed";
      rows.push({ login, error: message, ms: Math.round(performance.now() - started) });
      if (error instanceof GitHubRateLimitError) {
        const wait = error.resetAt.getTime() - Date.now();
        if (wait > 0 && wait < 90_000) await sleep(wait + 1000);
      }
    }
    await sleep(gapMs);
  }

  const archetypes = new Map<string, number>();
  for (const row of rows) {
    if (!row.archetype) continue;
    archetypes.set(row.archetype, (archetypes.get(row.archetype) ?? 0) + 1);
  }
  const insights = rows.map((row) => row.insight).filter(Boolean);
  const uniqueInsights = new Set(insights).size;
  const searchOver = rows.filter((row) => (row.searchCalls ?? 0) > 2);

  console.log(JSON.stringify({
    ranAt: new Date().toISOString(),
    mode: token ? "token" : "public",
    rows,
    archetypeDistribution: Object.fromEntries(archetypes),
    distinctInsights: uniqueInsights,
    profilesWithInsights: insights.length,
    searchCallsOverBudget: searchOver.map((row) => row.login),
  }, null, 2));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "validation failed");
  process.exitCode = 1;
});
