import { describe, expect, it } from "vitest";
import type { ContributionDay, RepoSummary } from "@/lib/types";
import { hiddenAchievements } from "./achievements";
import { archetypeFromFingerprint } from "./archetype";
import { analyzeCollaboration } from "./collaboration";
import { analyzeEvolution } from "./evolution";
import { buildFingerprint } from "./fingerprint";
import { runIntelligence } from "./index";
import { analyzeProjects } from "./projectDna";
import { analyzeRhythm } from "./rhythm";
import { kaplanMeierMedian, mannWhitney } from "./stats";
import { analyzeYoy } from "./yoy";
import type { Fingerprint, ProjectReport, RhythmReport } from "./types";

function addDays(start: string, count: number): string {
  const date = new Date(`${start}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

function daysFromCounts(counts: number[], start = "2026-01-05"): ContributionDay[] {
  return counts.map((count, index) => ({
    date: addDays(start, index),
    count,
    level: count === 0 ? 0 : count > 8 ? 4 : 2,
  }));
}

function daysFromWeeks(totals: number[], start = "2026-01-05"): ContributionDay[] {
  const counts: number[] = [];
  for (const total of totals) {
    const week = new Array<number>(7).fill(0);
    for (let index = 0; index < total; index += 1) week[index % 7] += 1;
    counts.push(...week);
  }
  return daysFromCounts(counts, start);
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

function fillYear(year: number, count: number): ContributionDay[] {
  const days: ContributionDay[] = [];
  const cursor = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year + 1, 0, 1));
  while (cursor < end) {
    const date = cursor.toISOString().slice(0, 10);
    days.push({ date, count, level: count > 0 ? 1 : 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

const collabNone = {
  pullRequests: 0,
  mergedPullRequests: 0,
  issues: 0,
  reviews: 0,
  externalPullRequests: 0,
  externalRepos: [] as string[],
  source: "search" as const,
};

function intelligence(days: ContributionDay[], extras: Partial<Parameters<typeof runIntelligence>[0]> = {}) {
  const total = days.reduce((sum, day) => sum + day.count, 0);
  return runIntelligence({
    year: 2026,
    login: "dev",
    asOf: "2026-12-21T23:59:59Z",
    expectedDays: days.length,
    days,
    total,
    repos: [],
    reposTruncated: false,
    languages: [],
    collaboration: collabNone,
    externalHits: [],
    commitWeights: null,
    previousDays: null,
    previousTotal: null,
    ...extras,
  });
}

describe("mann-whitney and survival", () => {
  it("gives a rank-biserial of 1 when every after value outranks every before value", () => {
    const result = mannWhitney([1, 2, 3, 4, 5], [6, 7, 8, 9, 10]);
    expect(result).not.toBeNull();
    expect(result!.rankBiserial).toBe(1);
    expect(result!.p).toBeLessThan(0.05);
  });

  it("does not treat right-censored young repositories as early deaths", () => {
    const abandoned = Array.from({ length: 8 }, () => ({ time: 100, event: true }));
    const nascent = Array.from({ length: 8 }, () => ({ time: 30, event: false }));
    expect(kaplanMeierMedian(abandoned)).toBe(100);
    expect(kaplanMeierMedian(nascent)).toBeNull();
    const mixed = kaplanMeierMedian([...abandoned, ...nascent]);
    expect(mixed === null || mixed >= 100).toBe(true);
  });
});

describe("synthetic ground truth", () => {
  it("recovers a sharp +151% pace shift and ignores a flat year and a single spike", () => {
    const before = [25, 25, 25, 26, 26, 25, 26, 25, 26, 25];
    const after = [64, 64, 64, 64, 63, 64, 64, 63, 64, 64];
    const shift = analyzeEvolution(daysFromWeeks([...before, ...after]), [], 2026, 140);
    expect(shift.changePoint).not.toBeNull();
    expect(shift.changePoint!.beforeMean).toBe(25.4);
    expect(shift.changePoint!.afterMean).toBe(63.8);
    expect(shift.changePoint!.percentLift).toBeGreaterThan(150);
    expect(shift.changePoint!.percentLift).toBeLessThan(152);
    expect(shift.changePoint!.date).toBe("2026-03-16");
    expect(shift.changePoint!.beforeWeeks).toBeGreaterThanOrEqual(6);
    expect(shift.changePoint!.afterWeeks).toBeGreaterThanOrEqual(6);
    expect(shift.changePoint!.mannWhitneyP).toBeLessThanOrEqual(0.05);
    expect(shift.changePoint!.permutationP).toBeLessThanOrEqual(0.05);
    expect(Math.abs(shift.changePoint!.rankBiserial)).toBeGreaterThanOrEqual(0.35);
    const story = intelligence(daysFromWeeks([...before, ...after]));
    expect(story.report.insights.some((insight) => insight.id === "change-point")).toBe(true);
    const hero = story.report.insights.find((insight) => insight.id === "change-point");
    expect(hero?.discovery).toContain("+151%");
    expect(hero?.discovery).toContain("Mar 16");
    expect(hero?.whyItMatters).toContain("25.4");
    expect(hero?.heroMetric.value).toBe("+151%");
    expect(hero?.archetypeTheme).toBe("pace-shift");
    expect(hero?.evidence.pValue).not.toBeNull();
    expect(hero?.evidence.beforeSeries?.length).toBeGreaterThanOrEqual(6);

    expect(analyzeEvolution(daysFromWeeks(Array(40).fill(14)), [], 2026, 280).changePoint).toBeNull();
    const spike = Array(40).fill(10);
    spike[20] = 100;
    expect(analyzeEvolution(daysFromWeeks(spike), [], 2026, 280).changePoint).toBeNull();
  });

  it("labels a steady craftsman and a burst sprinter without inventing a pace shift", () => {
    const steady = intelligence(daysFromWeeks(Array(40).fill(14)));
    expect(steady.report.rhythm.pattern).toBe("steady");
    expect(steady.report.evolution.changePoint).toBeNull();
    expect(steady.archetype.id).toBe("steady-craft");

    const totals = Array(46).fill(0);
    for (const index of [2, 10, 18, 26, 34, 42]) totals[index] = 40;
    const burst = intelligence(daysFromWeeks(totals));
    expect(burst.report.rhythm.pattern).toBe("burst");
    expect(burst.archetype.id).toBe("burst-sprinter");
    expect(burst.report.evolution.changePoint).toBeNull();
    expect(burst.report.insights.some((insight) => insight.archetypeTheme === "burst")).toBe(true);
  });

  it("records a 30-day pause and a phoenix comeback when the pace returns to baseline", () => {
    const counts = [...Array(80).fill(2), ...Array(30).fill(0), ...Array(7).fill(12), ...Array(50).fill(2)];
    const days = daysFromCounts(counts);
    const rhythm = analyzeRhythm(days, days.length);
    expect(rhythm.comeback).not.toBeNull();
    expect(rhythm.comeback!.quietDays).toBeGreaterThanOrEqual(30);
    const earned = hiddenAchievements({
      year: 2026,
      total: counts.reduce((sum, count) => sum + count, 0),
      repos: [],
      rhythm,
      evolution: analyzeEvolution(days, [], 2026, days.length),
      collaboration: analyzeCollaboration({
        login: "dev",
        collaboration: collabNone,
        externalHits: [],
      }),
    });
    expect(earned.some((item) => item.id === "phoenix-comeback")).toBe(true);
    const result = intelligence(days);
    expect(result.report.insights.some((insight) => insight.id === "comeback")).toBe(true);
    expect(result.report.insights.find((insight) => insight.id === "comeback")?.discovery).toContain("quiet days");
  });

  it("classifies a flagship focuser from commit weights, not stars", () => {
    const repos = [
      repo({ name: "core", language: "Go", stars: 2 }),
      repo({ name: "notes", language: "Go", stars: 900 }),
      repo({ name: "scratch", language: "Go", stars: 800 }),
    ];
    const result = intelligence(daysFromWeeks(Array(30).fill(10)), {
      repos,
      commitWeights: [
        { fullName: "dev/core", commits: 80 },
        { fullName: "dev/notes", commits: 5 },
        { fullName: "dev/scratch", commits: 5 },
        { fullName: "dev/extra", commits: 5 },
      ],
    });
    expect(result.report.projects.classification).toBe("flagship");
    expect(result.report.projects.workMix.flagshipShare).toBeGreaterThanOrEqual(0.8);
    expect(result.report.projects.workMix.effectiveRepos).toBeLessThan(2.5);
    expect(result.archetype.id).toBe("flagship-focuser");
    const insight = result.report.insights.find((item) => item.id === "project-dna");
    expect(insight?.discovery).toContain("% of counted commits");
    expect(insight?.archetypeTheme).toBe("flagship");
    expect(insight?.heroMetric.unit).toBe("of commits");
  });

  it("does not call a November launch short-lived and still sees a true January abandonment", () => {
    const repos = [
      repo({ name: "jan", createdAt: "2026-01-15T00:00:00Z", pushedAt: "2026-01-16T00:00:00Z", language: "Rust" }),
      repo({ name: "nov-a", createdAt: "2026-11-01T00:00:00Z", pushedAt: "2026-11-01T00:00:00Z", language: "Go" }),
      repo({ name: "nov-b", createdAt: "2026-11-02T00:00:00Z", pushedAt: "2026-11-02T00:00:00Z", language: "Python" }),
      repo({ name: "nov-c", createdAt: "2026-11-03T00:00:00Z", pushedAt: "2026-11-03T00:00:00Z", language: "Ruby" }),
      repo({ name: "nov-d", createdAt: "2026-11-04T00:00:00Z", pushedAt: "2026-11-04T00:00:00Z", language: "Zig" }),
      repo({ name: "dec", createdAt: "2026-12-10T00:00:00Z", pushedAt: "2026-12-10T00:00:00Z", language: "C" }),
    ];
    const projects = analyzeProjects({
      repos,
      year: 2026,
      asOf: "2026-12-21T23:59:59Z",
      truncated: false,
    });
    expect(projects.classification).toBe("serial-launcher");
    expect(projects.lifecycle.shortLived).toEqual(["dev/jan"]);
    expect(projects.lifecycle.shortLived).not.toContain("dev/nov-a");
    expect(projects.lifecycle.rightCensoredLaunches).toBe(1);
    expect(projects.lifecycle.nascent.length).toBeGreaterThanOrEqual(4);
    expect(projects.galaxy.find((item) => item.name === "nov-a")?.status).not.toBe("short-lived");
    const result = intelligence(daysFromWeeks(Array(20).fill(8)), { repos });
    const insight = result.report.insights.find((item) => item.id === "project-dna");
    expect(insight?.archetypeTheme === "serial-launch" || insight?.archetypeTheme === "commitment").toBe(true);
    expect(insight?.whyItMatters.toLowerCase()).toContain("right-censor");
  });

  it("does not call a zero-contribution account a maintainer from unattributed pushes", () => {
    const repos = [
      repo({ name: "old-a", createdAt: "2018-01-01T00:00:00Z", pushedAt: "2026-04-01T00:00:00Z" }),
      repo({ name: "old-b", createdAt: "2019-01-01T00:00:00Z", pushedAt: "2026-05-01T00:00:00Z" }),
      repo({ name: "old-c", createdAt: "2020-01-01T00:00:00Z", pushedAt: "2026-06-01T00:00:00Z" }),
    ];
    const projects = analyzeProjects({
      repos,
      year: 2026,
      asOf: "2026-12-21T00:00:00Z",
      truncated: false,
      attributePushes: false,
    });
    expect(projects.classification).toBe("mixed");
    const result = intelligence(daysFromCounts([]), { repos, total: 0 });
    expect(result.archetype.id).toBe("quiet-year");
    expect(result.report.insights.some((insight) => insight.archetypeTheme === "maintainer")).toBe(false);
  });

  it("keeps a 12-contribution year free of false pace shifts", () => {
    const result = intelligence(daysFromCounts(Array(12).fill(1)));
    expect(result.report.evolution.changePoint).toBeNull();
    expect(result.report.rhythm.comeback).toBeNull();
    expect(result.report.insights.some((insight) => insight.id === "change-point")).toBe(false);
    expect(result.slides).not.toContain("waveform");
    expect(result.slides.length).toBeLessThanOrEqual(6);
  });

  it("drops bot-heavy collaboration noise", () => {
    const report = analyzeCollaboration({
      login: "dev",
      collaboration: {
        ...collabNone,
        pullRequests: 12,
        externalPullRequests: 12,
      },
      externalHits: [
        { repo: "dependabot/dependabot", author: "dependabot[bot]" },
        { repo: "renovatebot/renovate", author: "renovate[bot]" },
        { repo: "acme/actions", author: "github-actions[bot]" },
        { repo: "real/one", author: "dev" },
      ],
    });
    expect(report.externalRepos).toEqual(["real/one"]);
    expect(report.constellation).toBeNull();
    const earned = hiddenAchievements({
      year: 2026,
      total: 80,
      repos: [],
      rhythm: analyzeRhythm(daysFromWeeks(Array(20).fill(4)), 140),
      evolution: analyzeEvolution(daysFromWeeks(Array(20).fill(4)), [], 2026, 140),
      collaboration: report,
    });
    expect(earned.some((item) => item.id === "open-source-bridge")).toBe(false);
  });

  it("compares 2026 year-to-date with the same window of 2025", () => {
    const asOf = new Date("2026-12-21T12:00:00Z");
    const current = fillYear(2026, 1).filter((day) => day.date <= "2026-12-21");
    const previous = fillYear(2025, 2);
    const report = analyzeYoy({
      year: 2026,
      currentDays: current,
      previousDays: previous,
      previousTotal: 9999,
      repos: [
        repo({ name: "now", createdAt: "2026-12-30T00:00:00Z" }),
        repo({ name: "early", createdAt: "2026-02-01T00:00:00Z" }),
        repo({ name: "prior-late", createdAt: "2025-12-30T00:00:00Z" }),
        repo({ name: "prior-early", createdAt: "2025-03-01T00:00:00Z" }),
      ],
      asOf,
    });
    expect(report.comparison).toBe("aligned-window");
    expect(report.window?.previousTo).toBe("2025-12-21");
    expect(report.window?.previousTo).not.toBe("2025-12-31");
    const contributions = report.deltas.find((item) => item.metric === "Contributions");
    expect(contributions?.current).toBe(current.length);
    expect(contributions?.previous).toBe(current.length * 2);
    expect(contributions?.previous).not.toBe(9999);
    const repos = report.deltas.find((item) => item.metric === "New original repos");
    expect(repos?.current).toBe(1);
    expect(repos?.previous).toBe(1);
    expect(report.evidence?.method).toContain("Matched window");
    expect(report.window?.note).not.toMatch(/Jan 1–Dec 31/);
  });

  it("keeps an incomplete year on the matched window even when prior days end early", () => {
    const asOf = new Date("2026-12-21T12:00:00Z");
    const current = fillYear(2026, 1).filter((day) => day.date <= "2026-12-21");
    const previous = fillYear(2025, 3).filter((day) => day.date <= "2025-06-01");
    const report = analyzeYoy({
      year: 2026,
      currentDays: current,
      previousDays: previous,
      previousTotal: 100,
      repos: [],
      asOf,
    });
    expect(report.comparison).toBe("aligned-window");
    expect(report.window?.previousTo).toBe("2025-12-21");
    expect(report.window?.note).not.toMatch(/Jan 1–Dec 31/);
    expect(report.window?.note).not.toContain("not apples-to-apples");
  });

  it("flags a weekday that beats the developer's own baseline", () => {
    const counts: number[] = [];
    for (let index = 0; index < 140; index += 1) {
      const date = addDays("2026-01-05", index);
      const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
      counts.push(weekday === 2 ? 12 : 1);
    }
    const rhythm = analyzeRhythm(daysFromCounts(counts), counts.length);
    expect(rhythm.baselineAnomaly?.label).toBe("Tuesday");
    expect(rhythm.baselineAnomaly!.liftPercent).toBeGreaterThan(50);
    expect(rhythm.baselineAnomaly!.pValue).toBeLessThanOrEqual(0.05);
    const result = intelligence(daysFromCounts(counts));
    const insight = result.report.insights.find((item) => item.id === "personal-baseline");
    expect(insight?.discovery).toContain("Tuesday");
    expect(insight?.whyItMatters).toContain("baseline");
    expect(insight?.archetypeTheme).toBe("personal-rhythm");
  });
});

describe("fingerprint axes", () => {
  it("keeps breadth and focus from being inverses, and longevity from copying cadence", () => {
    const repos = [
      repo({ name: "a", language: "Go", createdAt: "2020-01-01T00:00:00Z" }),
      repo({ name: "b", language: "Rust", createdAt: "2020-01-01T00:00:00Z" }),
      repo({ name: "c", language: "Python", createdAt: "2020-01-01T00:00:00Z" }),
      repo({ name: "d", language: "Ruby", createdAt: "2020-01-01T00:00:00Z" }),
    ];
    const projects = analyzeProjects({
      repos,
      year: 2026,
      asOf: "2026-12-21T00:00:00Z",
      commitWeights: [
        { fullName: "dev/a", commits: 90 },
        { fullName: "dev/b", commits: 2 },
        { fullName: "dev/c", commits: 2 },
        { fullName: "dev/d", commits: 2 },
      ],
      truncated: false,
    });
    const focused = fingerprintFrom(projects, {
      weeks: Array.from({ length: 20 }, () => ({ count: 1 })),
      days: Array.from({ length: 40 }, () => ({ count: 1 })),
    });
    expect(focused.axes.breadth).toBeGreaterThanOrEqual(90);
    expect(focused.axes.focus).toBeGreaterThanOrEqual(80);
    expect(focused.axes.focus).not.toBe(100 - focused.axes.breadth);

    const young = analyzeProjects({
      repos: [repo({ name: "new", createdAt: "2026-02-01T00:00:00Z", pushedAt: "2026-06-01T00:00:00Z" })],
      year: 2026,
      asOf: "2026-12-21T00:00:00Z",
      truncated: false,
    });
    const cadence = fingerprintFrom(young, {
      weeks: Array.from({ length: 20 }, () => ({ count: 1 })),
      days: Array.from({ length: 20 }, () => ({ count: 1 })),
    });
    expect(cadence.axes.cadence).toBe(100);
    expect(cadence.axes.longevity).toBeLessThan(30);

    const old = analyzeProjects({
      repos: [repo({ name: "old", createdAt: "2014-01-01T00:00:00Z", pushedAt: "2026-03-01T00:00:00Z" })],
      year: 2026,
      asOf: "2026-12-21T00:00:00Z",
      truncated: false,
    });
    const longevity = fingerprintFrom(old, {
      weeks: [
        ...Array.from({ length: 2 }, () => ({ count: 3 })),
        ...Array.from({ length: 18 }, () => ({ count: 0 })),
      ],
      days: [{ count: 4 }, { count: 5 }],
    });
    expect(longevity.axes.longevity).toBe(100);
    expect(longevity.axes.cadence).toBeLessThan(20);

    const starsOnly = analyzeProjects({
      repos: [
        repo({ name: "famous", stars: 500 }),
        repo({ name: "quiet", stars: 1 }),
        repo({ name: "other", stars: 1 }),
      ],
      year: 2026,
      asOf: "2026-12-21T00:00:00Z",
      truncated: false,
    });
    const neutral = fingerprintFrom(starsOnly, {
      weeks: Array.from({ length: 10 }, () => ({ count: 1 })),
      days: Array.from({ length: 10 }, () => ({ count: 1 })),
    });
    expect(starsOnly.concentrationBasis).toBe("stars");
    expect(neutral.axes.focus).toBe(50);
    expect(neutral.evidence.focus).toContain("midpoint");
  });
});

function fingerprintFrom(
  projects: ProjectReport,
  input: { weeks: { count: number }[]; days: { count: number }[] },
): Fingerprint {
  return buildFingerprint({
    days: input.days,
    weeks: input.weeks,
    languages: [],
    repos: [],
    year: 2026,
    rhythm: { pattern: null } as RhythmReport,
    evolution: { quarters: [], changePoint: null, momentum: null, evidence: null },
    projects,
    collaboration: {
      externalRepos: [],
      externalOrgs: [],
      prShare: null,
      reviewShare: null,
      constellation: null,
      evidence: null,
    },
    pullRequests: 0,
    reviews: 0,
    total: 10,
  });
}

describe("archetype module", () => {
  it("returns Quiet Year before reading a fingerprint story", () => {
    const archetype = archetypeFromFingerprint({
      fingerprint: {
        axes: {
          cadence: 0,
          intensity: 0,
          breadth: 0,
          collaboration: 0,
          longevity: 0,
          exploration: 0,
          focus: 50,
          momentum: 50,
        },
        evidence: {
          cadence: "",
          intensity: "",
          breadth: "",
          collaboration: "",
          longevity: "",
          exploration: "",
          focus: "",
          momentum: "",
        },
      },
      rhythm: { pattern: null } as RhythmReport,
      projects: { classification: null } as ProjectReport,
      total: 0,
      newRepos: 0,
    });
    expect(archetype.id).toBe("quiet-year");
    expect(archetype.title).toBe("Quiet Year");
  });
});
