import { describe, expect, it } from "vitest";
import type { Achievement, RepoSummary, WrapData } from "@/lib/types";
import type { IntelligenceReport } from "@/lib/intelligence/types";
import { assertNoRepeatedHeadlines, planNarrative } from "./planner";
import { breakdownFromSearchItems } from "@/lib/github/pullRequests";
import { sumContributionDays, verifiedContributionTotal, wrapContributionTotal } from "@/lib/wrap/totals";

function day(date: string, count: number) {
  return { date, count, level: (count === 0 ? 0 : count < 3 ? 1 : 3) as 0 | 1 | 2 | 3 | 4 };
}

function repo(partial: Partial<RepoSummary> & { name: string }): RepoSummary {
  return {
    fullName: partial.fullName ?? `user/${partial.name}`,
    description: partial.description ?? null,
    htmlUrl: `https://github.com/user/${partial.name}`,
    language: partial.language ?? "TypeScript",
    stars: partial.stars ?? 0,
    forks: partial.forks ?? 0,
    createdAt: partial.createdAt ?? "2026-03-01T00:00:00Z",
    pushedAt: partial.pushedAt ?? "2026-06-01T00:00:00Z",
    fork: partial.fork ?? false,
    private: partial.private ?? false,
    name: partial.name,
  };
}

function baseIntel(overrides: Partial<IntelligenceReport> = {}): IntelligenceReport {
  const weeks = Array.from({ length: 20 }, (_, index) => {
    const start = new Date(Date.UTC(2026, 0, 5 + index * 7)).toISOString().slice(0, 10);
    return {
      start,
      count: index === 10 ? 207 : index > 12 ? 40 : 8,
      index,
    };
  });

  return {
    rhythm: {
      weeks,
      gini: 0.5,
      cv: 1.2,
      topWeekShare: 0.3,
      topWeekCount: 207,
      pattern: "burst",
      weekendShare: 0.2,
      peakWeekday: null,
      anomalies: [],
      peakWeekMultiple: 5.2,
      comeback: null,
      baselines: [],
      baselineAnomaly: null,
      evidence: {
        method: "test",
        sampleSize: 20,
        dataCoverage: 1,
        confidence: "high",
        observation: "peak",
        interpretation: "peak",
      },
    },
    evolution: {
      quarters: [
        { quarter: 1, contributions: 100, reposLaunched: 2, languages: ["TS"] },
        { quarter: 2, contributions: 200, reposLaunched: 4, languages: ["TS", "Py"] },
        { quarter: 3, contributions: 400, reposLaunched: 6, languages: ["TS"] },
        { quarter: 4, contributions: 300, reposLaunched: 3, languages: ["TS"] },
      ],
      changePoint: {
        weekIndex: 8,
        date: "2026-02-23",
        beforeMean: 8.3,
        afterMean: 45.1,
        direction: "up",
        percentLift: 446,
        beforeWeeks: 8,
        afterWeeks: 12,
        beforeSeries: [8, 8, 8],
        afterSeries: [40, 45, 50],
        mannWhitneyU: 1,
        mannWhitneyP: 0.001,
        rankBiserial: 0.9,
        permutationP: 0.001,
      },
      momentum: null,
      evidence: {
        method: "test",
        sampleSize: 20,
        dataCoverage: 1,
        confidence: "high",
        observation: "shift",
        interpretation: "shift",
      },
    },
    projects: {
      classification: "serial-launcher",
      originalCount: 24,
      forkCount: 0,
      entropy: 2,
      herfindahl: 0.2,
      concentrationBasis: "commits",
      oldestMaintained: null,
      reposPushedThisYear: 18,
      launchBurst: null,
      galaxy: [],
      lifecycle: {
        medianActiveLifespanDays: null,
        censoredRepos: 0,
        eventRepos: 0,
        revivals: [{ fullName: "user/old-app", dormantDays: 200 }],
        shortLived: [],
        nascent: [],
        commitmentRatio: 0.7,
        eligibleLaunches: 10,
        sustainedLaunches: 7,
        rightCensoredLaunches: 2,
      },
      workMix: {
        basis: "commits",
        shannonEntropy: 2,
        effectiveRepos: 5,
        flagshipShare: 0.3,
        switchingIndex: 0.7,
      },
      evidence: {
        method: "test",
        sampleSize: 10,
        dataCoverage: 1,
        confidence: "high",
        observation: "serial",
        interpretation: "serial",
      },
    },
    collaboration: {
      externalRepos: [
        "pytorch/pytorch",
        "pandas-dev/pandas",
        "scipy/scipy",
        "apache/arrow",
        "NVIDIA/cuda",
      ],
      externalOrgs: [
        { name: "pytorch", repos: 1 },
        { name: "pandas-dev", repos: 1 },
        { name: "scipy", repos: 1 },
        { name: "apache", repos: 1 },
        { name: "NVIDIA", repos: 1 },
      ],
      prShare: 0.6,
      reviewShare: null,
      constellation: { nodes: [], edges: [] },
      evidence: {
        method: "test",
        sampleSize: 5,
        dataCoverage: 1,
        confidence: "high",
        observation: "external",
        interpretation: "external",
      },
    },
    yoy: {
      available: true,
      previousYear: 2025,
      comparison: "aligned-window",
      window: {
        currentFrom: "2026-01-01",
        currentTo: "2026-12-21",
        previousFrom: "2025-01-01",
        previousTo: "2025-12-21",
        note: "matched",
      },
      deltas: [
        { metric: "Contributions", current: 950, previous: 100, delta: 850, percent: 850 },
      ],
      previousWeeks: null,
      languageShift: { gained: ["Rust", "Go"], lost: [] },
      evidence: {
        method: "test",
        sampleSize: 2,
        dataCoverage: 1,
        confidence: "high",
        observation: "yoy",
        interpretation: "yoy",
      },
    },
    fingerprint: {
      axes: {
        cadence: 70,
        intensity: 80,
        breadth: 60,
        collaboration: 75,
        longevity: 40,
        exploration: 85,
        focus: 35,
        momentum: 90,
      },
      evidence: {
        cadence: "e",
        intensity: "e",
        breadth: "e",
        collaboration: "e",
        longevity: "e",
        exploration: "e",
        focus: "e",
        momentum: "e",
      },
    },
    insights: [],
    surprising: null,
    ...overrides,
  };
}

describe("contribution totals", () => {
  it("uses the sum of year-filtered days as the verified total", () => {
    const days = [day("2026-01-01", 10), day("2026-01-02", 5), day("2026-01-03", 2)];
    expect(sumContributionDays(days)).toBe(17);
    expect(verifiedContributionTotal(days, 999)).toBe(17);
    expect(verifiedContributionTotal([], 42)).toBe(42);
  });

  it("keeps story, analytics, and poster totals consistent", () => {
    const days = Array.from({ length: 10 }, (_, i) => day(`2026-01-${String(i + 1).padStart(2, "0")}`, i + 1));
    const total = verifiedContributionTotal(days, 9999);
    const wrap = {
      contributions: { total, days, source: "graphql" as const, commits: null, pullRequests: null, issues: null, reviews: null, restricted: null },
    };
    expect(wrapContributionTotal(wrap)).toBe(total);
    expect(wrapContributionTotal(wrap)).toBe(sumContributionDays(days));
  });
});

describe("PR status breakdown", () => {
  it("keeps Search submitted totals without inventing sampled state counts", () => {
    const breakdown = breakdownFromSearchItems(12, [
      {
        title: "Fix A",
        state: "closed",
        repository_url: "https://api.github.com/repos/pytorch/pytorch",
        pull_request: { merged_at: "2026-03-01T00:00:00Z" },
      },
      {
        title: "Fix B",
        state: "open",
        repository_url: "https://api.github.com/repos/pandas-dev/pandas",
        pull_request: { merged_at: null },
      },
      {
        title: "Fix C",
        state: "closed",
        repository_url: "https://api.github.com/repos/scipy/scipy",
        pull_request: { merged_at: null },
      },
    ]);
    expect(breakdown.submitted).toBe(12);
    expect(breakdown.merged).toBeNull();
    expect(breakdown.open).toBeNull();
    expect(breakdown.closed).toBeNull();
    expect(breakdown.complete).toBe(false);
    expect(breakdown.samples).toHaveLength(3);
    expect(breakdown.note).toMatch(/omitted/i);
  });
});

describe("narrative planner", () => {
  it("never repeats a primary headline key across chapters", () => {
    const days = Array.from({ length: 120 }, (_, i) => {
      const date = new Date(Date.UTC(2026, 0, 1 + i));
      return day(date.toISOString().slice(0, 10), i % 17 === 0 ? 30 : 5);
    });
    const repos = [
      repo({ name: "alpha", createdAt: "2026-01-10T00:00:00Z", pushedAt: "2026-03-15T00:00:00Z" }),
      repo({ name: "beta", createdAt: "2026-02-01T00:00:00Z" }),
      repo({ name: "gamma", createdAt: "2026-03-01T00:00:00Z" }),
      repo({ name: "delta", createdAt: "2025-01-01T00:00:00Z", pushedAt: "2026-04-01T00:00:00Z" }),
      repo({
        name: "peak-drive",
        createdAt: "2026-03-12T00:00:00Z",
        pushedAt: "2026-03-14T00:00:00Z",
      }),
    ];
    const achievements: Achievement[] = [
      {
        id: "open-source-bridge",
        title: "Open-Source Bridge",
        description: "External repos",
        evidence: "5 repos",
      },
    ];
    const intelligence = baseIntel();
    // Align peak week start with a repo push window for linkage.
    const peak = intelligence.rhythm.weeks.reduce((best, week) =>
      week.count > best.count ? week : best,
    );
    repos.push(
      repo({
        name: "overdrive",
        createdAt: `${peak.start}T12:00:00Z`,
        pushedAt: `${peak.start}T18:00:00Z`,
      }),
    );

    const plan = planNarrative({
      year: 2026,
      login: "mutasim-rehman",
      tenureLabel: "1 year on GitHub",
      emptyYear: false,
      contributions: {
        total: sumContributionDays(days),
        source: "graphql",
        commits: 800,
        pullRequests: 40,
        issues: 10,
        reviews: 5,
        restricted: 0,
        days,
      },
      shipped: {
        newRepos: repos.filter((item) => item.createdAt.startsWith("2026")).slice(0, 8),
        topRepos: repos.slice(0, 5),
        totalStars: 10,
        originalRepoCount: repos.length,
      },
      languages: [
        { name: "TypeScript", color: null, repos: 4, weight: 4, share: 0.5 },
        { name: "Python", color: null, repos: 4, weight: 4, share: 0.5 },
      ],
      repos,
      achievements,
      collaboration: {
        pullRequests: 40,
        mergedPullRequests: 12,
        issues: 10,
        reviews: 5,
        externalPullRequests: 11,
        externalRepos: intelligence.collaboration.externalRepos,
        source: "graphql",
        pullRequestStatus: {
          submitted: 40,
          merged: 12,
          open: 5,
          closed: 23,
          samples: [],
          source: "graphql",
          complete: true,
        },
      },
      intelligence,
      archetype: {
        id: "serial-launcher",
        title: "Serial Launcher",
        tagline: "Many launches",
        rationale: "Many repositories launched this year.",
        signals: [{ label: "Launches", value: "24" }],
      },
    });

    expect(assertNoRepeatedHeadlines(plan)).toEqual([]);
    // YoY wins the evolution chapter; pace-shift must not also headline.
    expect(plan.claimedHeadlines.filter((key) => key === "pace-shift")).toHaveLength(0);
    expect(plan.claimedHeadlines).toContain("yoy-growth");
    expect(plan.claimedHeadlines).toContain("peak-week");
    expect(plan.claimedHeadlines).toContain("external-oss");
    expect(plan.claimedHeadlines).toContain("coding-twin");
    expect(plan.slides).toContain("coding-twin");
    expect(plan.slides.indexOf("coding-twin")).toBeGreaterThan(plan.slides.indexOf("identity"));
    expect(plan.slides).toContain("finale");
    expect(plan.slides[0]).toBe("opening");
    expect(plan.verifiedTotal).toBe(sumContributionDays(days));
    expect(plan.peakWeek?.count).toBe(207);
    expect(plan.openSource?.ecosystems.some((eco) => eco.id === "python-data-ml")).toBe(true);

    // Poster highlights should not mechanically repeat one key three times.
    const labels = plan.posterHighlights.map((item) => item.label);
    expect(new Set(labels).size).toBe(labels.length);

    // Story chapter titles must not use banned generic labels.
    for (const chapter of plan.chapters) {
      expect(chapter.headline.toLowerCase()).not.toMatch(/what stood out|contribution landscape|total activity/);
    }
  });

  it("links peak week dates to repositories created or pushed in that window", () => {
    const intelligence = baseIntel();
    const peak = intelligence.rhythm.weeks.reduce((best, week) =>
      week.count > best.count ? week : best,
    );
    const plan = planNarrative({
      year: 2026,
      login: "dev",
      tenureLabel: "2 years on GitHub",
      emptyYear: false,
      contributions: {
        total: 500,
        source: "graphql",
        commits: 400,
        pullRequests: 10,
        issues: 0,
        reviews: 0,
        restricted: 0,
        days: [day("2026-01-01", 500)],
      },
      shipped: {
        newRepos: [],
        topRepos: [],
        totalStars: 0,
        originalRepoCount: 1,
      },
      languages: [],
      repos: [
        repo({
          name: "burst-repo",
          createdAt: `${peak.start}T10:00:00Z`,
          pushedAt: `${peak.start}T12:00:00Z`,
        }),
      ],
      achievements: [],
      collaboration: {
        pullRequests: 10,
        mergedPullRequests: null,
        issues: null,
        reviews: null,
        externalPullRequests: null,
        externalRepos: [],
        source: "graphql",
        pullRequestStatus: null,
      },
      intelligence,
      archetype: {
        id: "burst-sprinter",
        title: "Burst Sprinter",
        tagline: "Bursts",
        rationale: "Bursts",
        signals: [],
      },
    });

    expect(plan.peakWeek?.drivingRepos.some((item) => item.name === "burst-repo")).toBe(true);
  });
});

describe("wrap contribution consistency helper", () => {
  it("matches narrative verifiedTotal to wrapContributionTotal", () => {
    const days = [day("2026-06-01", 100), day("2026-06-02", 107)];
    const contributions: WrapData["contributions"] = {
      total: verifiedContributionTotal(days, 999),
      source: "graphql",
      commits: 200,
      pullRequests: 5,
      issues: 1,
      reviews: 1,
      restricted: 0,
      days,
    };
    expect(contributions.total).toBe(207);
    expect(wrapContributionTotal({ contributions })).toBe(207);
  });
});
