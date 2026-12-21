import { describe, expect, it } from "vitest";
import type { ContributionDay, RepoSummary } from "@/lib/types";
import { isBotLogin } from "./bots";
import { analyzeCollaboration } from "./collaboration";
import { analyzeEvolution } from "./evolution";
import { runIntelligence } from "./index";
import { analyzeProjects } from "./projectDna";
import { analyzeRhythm } from "./rhythm";
import { collectInsights, selectStorySlides } from "./selector";
import { gini, modifiedZ } from "./stats";
import { analyzeYoy } from "./yoy";

function daysFrom(counts: number[], start = "2026-01-05"): ContributionDay[] {
  const origin = new Date(`${start}T00:00:00Z`);
  return counts.map((count, index) => {
    const date = new Date(origin);
    date.setUTCDate(origin.getUTCDate() + index);
    return {
      date: date.toISOString().slice(0, 10),
      count,
      level: count === 0 ? 0 : count > 8 ? 4 : 2,
    };
  });
}

function repo(partial: Partial<RepoSummary> & { name: string }): RepoSummary {
  return {
    fullName: `dev/${partial.name}`,
    description: null,
    htmlUrl: "https://github.com/dev/repo",
    language: "TypeScript",
    stars: 1,
    forks: 0,
    createdAt: "2024-01-01T00:00:00Z",
    pushedAt: "2026-06-01T00:00:00Z",
    fork: false,
    private: false,
    ...partial,
  };
}

describe("stats", () => {
  it("gives a higher Gini to a concentrated week series", () => {
    expect(gini([1, 1, 1, 1, 1, 20])!).toBeGreaterThan(gini([4, 4, 5, 4, 4, 5])!);
  });

  it("flags a modified Z-score above 3.5 and returns null when MAD is 0", () => {
    const values = [1, 2, 3, 4, 5, 6, 7, 80];
    expect(modifiedZ(80, values)!).toBeGreaterThan(3.5);
    expect(modifiedZ(4, [4, 4, 4, 4])).toBeNull();
  });
});

describe("bots", () => {
  it("filters known bot logins and [bot] suffixes", () => {
    expect(isBotLogin("dependabot[bot]")).toBe(true);
    expect(isBotLogin("renovate")).toBe(true);
    expect(isBotLogin("github-actions")).toBe(true);
    expect(isBotLogin("octocat")).toBe(false);
  });
});

describe("rhythm", () => {
  it("suppresses pattern stats below the sample gate", () => {
    const report = analyzeRhythm(daysFrom(Array(20).fill(1)), 20);
    expect(report.pattern).toBeNull();
    expect(report.evidence).toBeNull();
  });

  it("labels a concentrated year as a burst and detects a comeback", () => {
    const counts = [
      ...Array(70).fill(0),
      ...Array(14).fill(0),
      ...Array(7).fill(12),
      ...Array(80).fill(1),
      ...Array(14).fill(18),
    ];
    const report = analyzeRhythm(daysFrom(counts), counts.length);
    expect(report.weeks.length).toBeGreaterThanOrEqual(12);
    expect(report.evidence?.method).toContain("Gini");
    expect(report.comeback?.quietDays).toBeGreaterThanOrEqual(14);
  });
});

describe("evolution", () => {
  it("reports a mean shift without inventing a cause", () => {
    const counts = [...Array(84).fill(2), ...Array(84).fill(12)];
    const report = analyzeEvolution(daysFrom(counts), [], 2026, counts.length);
    expect(report.changePoint).not.toBeNull();
    expect(report.changePoint!.afterMean).toBeGreaterThan(report.changePoint!.beforeMean);
    expect(report.evidence?.interpretation).toContain("does not infer a cause");
  });

  it("suppresses momentum when a half year is below the gate", () => {
    const counts = [...Array(100).fill(0), ...Array(40).fill(3)];
    const report = analyzeEvolution(daysFrom(counts), [], 2026, counts.length);
    expect(report.momentum).toBeNull();
  });
});

describe("projects and collaboration", () => {
  it("classifies a revisit builder and ignores forks", () => {
    const repos = [
      repo({
        name: "old-a",
        createdAt: "2020-01-01T00:00:00Z",
        pushedAt: "2026-03-01T00:00:00Z",
        previousPushAt: "2024-01-01T00:00:00Z",
      }),
      repo({
        name: "old-b",
        createdAt: "2021-01-01T00:00:00Z",
        pushedAt: "2026-04-01T00:00:00Z",
        previousPushAt: "2024-06-01T00:00:00Z",
      }),
      repo({
        name: "old-c",
        createdAt: "2019-01-01T00:00:00Z",
        pushedAt: "2026-05-01T00:00:00Z",
        previousPushAt: "2023-01-01T00:00:00Z",
      }),
      repo({ name: "forked", fork: true, createdAt: "2026-01-01T00:00:00Z" }),
    ];
    const report = analyzeProjects({
      repos,
      year: 2026,
      asOf: "2026-12-21T00:00:00Z",
      truncated: false,
    });
    expect(report.classification).toBe("revisit");
    expect(report.originalCount).toBe(3);
    expect(report.concentrationBasis).toBe("stars");
  });

  it("drops bots and suppresses a constellation under 3 repos", () => {
    const report = analyzeCollaboration({
      login: "dev",
      collaboration: {
        pullRequests: 4,
        mergedPullRequests: 2,
        issues: 1,
        reviews: 1,
        externalPullRequests: 4,
        externalRepos: [],
        source: "search",
      },
      externalHits: [
        { repo: "dependabot/foo", author: "dependabot[bot]" },
        { repo: "acme/one", author: "dev" },
        { repo: "acme/two", author: "dev" },
      ],
    });
    expect(report.externalRepos).toEqual(["acme/one", "acme/two"]);
    expect(report.constellation).toBeNull();
  });

  it("builds a constellation at 3 external repositories", () => {
    const report = analyzeCollaboration({
      login: "dev",
      collaboration: {
        pullRequests: 6,
        mergedPullRequests: 3,
        issues: 0,
        reviews: 2,
        externalPullRequests: 3,
        externalRepos: [],
        source: "search",
      },
      externalHits: [
        { repo: "acme/one" },
        { repo: "beta/two" },
        { repo: "gamma/three" },
      ],
    });
    expect(report.constellation?.nodes.length).toBeGreaterThanOrEqual(4);
  });
});

describe("yoy and selection", () => {
  it("suppresses YoY when the prior calendar is missing", () => {
    const report = analyzeYoy({
      year: 2026,
      currentDays: daysFrom([1, 2, 3]),
      previousDays: null,
      previousTotal: null,
      repos: [],
    });
    expect(report.available).toBe(false);
  });

  it("keeps a low-activity story short and skips empty chapters", () => {
    const slides = selectStorySlides({
      emptyYear: false,
      total: 12,
      insights: [],
      hasLanguages: false,
      hasGalaxy: false,
      hasConstellation: false,
      hasAchievements: false,
      hasYoy: false,
      hasChangePoint: false,
    });
    expect(slides.length).toBeLessThanOrEqual(6);
    expect(slides).not.toContain("waveform");
    expect(slides.at(-1)).toBe("finale");
  });

  it("ranks a change-point above a weak mixed rhythm", () => {
    const counts = [...Array(90).fill(1), ...Array(90).fill(9)];
    const days = daysFrom(counts);
    const result = runIntelligence({
      year: 2026,
      login: "dev",
      asOf: "2026-12-21T00:00:00Z",
      expectedDays: days.length,
      days,
      total: days.reduce((sum, day) => sum + day.count, 0),
      repos: [
        repo({ name: "a", language: "Go" }),
        repo({ name: "b", language: "Rust" }),
        repo({ name: "c", language: "Python" }),
      ],
      reposTruncated: false,
      languages: [],
      collaboration: {
        pullRequests: 0,
        mergedPullRequests: 0,
        issues: 0,
        reviews: 0,
        externalPullRequests: 0,
        externalRepos: [],
        source: "search",
      },
      externalHits: [],
      commitWeights: null,
      previousDays: null,
      previousTotal: null,
    });
    expect(result.report.insights[0]?.id).toBe("change-point");
    expect(result.slides).toContain("waveform");
    expect(result.slides.length).toBeLessThanOrEqual(11);
    const weak = collectInsights(
      {
        ...result.report,
        evolution: { ...result.report.evolution, changePoint: null, momentum: null },
      },
      10,
    );
    expect(weak.length).toBeLessThanOrEqual(2);
  });
});
