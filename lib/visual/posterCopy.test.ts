import { describe, expect, it } from "vitest";
import { posterTakeaway } from "./posterCopy";
import type { WrapData } from "@/lib/types";

function base(overrides: Partial<WrapData> = {}): WrapData {
  return {
    year: 2026,
    generatedAt: "2026-12-21T00:00:00.000Z",
    dataMode: "public",
    includesPrivate: false,
    limitations: [],
    profile: {
      login: "demo",
      name: "Demo",
      bio: null,
      avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
      htmlUrl: "https://github.com/demo",
      company: null,
      location: null,
      blog: null,
      createdAt: "2011-01-01T00:00:00Z",
      followers: 1,
      following: 1,
      publicRepos: 1,
    },
    tenureLabel: "15 years on GitHub",
    contributions: {
      total: 100,
      source: "public-calendar",
      commits: null,
      pullRequests: null,
      issues: null,
      reviews: null,
      restricted: null,
      days: [],
    },
    rhythm: null,
    languages: [],
    shipped: { newRepos: [], topRepos: [], totalStars: 0, originalRepoCount: 0 },
    collaboration: {
      pullRequests: null,
      mergedPullRequests: null,
      issues: null,
      reviews: null,
      externalPullRequests: null,
      externalRepos: [],
      source: "unavailable",
      pullRequestStatus: null,
    },
    archetype: {
      id: "serial-launcher",
      title: "Serial Launcher",
      tagline: "New repositories kept appearing.",
      rationale: "Exploration sits high.",
      signals: [],
    },
    achievements: [],
    emptyYear: false,
    slides: ["finale"],
    narrative: {
      chapters: [],
      slides: ["finale"],
      claimedHeadlines: [],
      peakWeek: null,
      universe: [],
      openSource: null,
      interest: null,
      identityNarrative: "",
      posterHighlights: [],
      verifiedTotal: 100,
    },
    intelligence: {
      rhythm: {
        weeks: [],
        gini: null,
        cv: null,
        topWeekShare: null,
        topWeekCount: 0,
        pattern: null,
        weekendShare: null,
        peakWeekday: null,
        anomalies: [],
        peakWeekMultiple: null,
        comeback: null,
        baselines: [],
        baselineAnomaly: null,
        evidence: null,
      },
      evolution: { quarters: [], changePoint: null, momentum: null, evidence: null },
      projects: {
        classification: null,
        originalCount: 0,
        forkCount: 0,
        entropy: null,
        herfindahl: null,
        concentrationBasis: null,
        oldestMaintained: null,
        reposPushedThisYear: 0,
        launchBurst: null,
        galaxy: [],
        lifecycle: {
          medianActiveLifespanDays: null,
          censoredRepos: 0,
          eventRepos: 0,
          revivals: [],
          shortLived: [],
          nascent: [],
          commitmentRatio: null,
          eligibleLaunches: 0,
          sustainedLaunches: 0,
          rightCensoredLaunches: 0,
        },
        workMix: {
          basis: null,
          shannonEntropy: null,
          effectiveRepos: null,
          flagshipShare: null,
          switchingIndex: null,
        },
        evidence: null,
      },
      collaboration: {
        externalRepos: [],
        externalOrgs: [],
        prShare: null,
        reviewShare: null,
        constellation: null,
        evidence: null,
      },
      yoy: {
        available: false,
        previousYear: 2025,
        comparison: null,
        window: null,
        deltas: [],
        previousWeeks: null,
        languageShift: null,
        evidence: null,
      },
      fingerprint: {
        axes: {
          cadence: 90,
          intensity: 50,
          breadth: 70,
          collaboration: 40,
          longevity: 20,
          exploration: 80,
          focus: 50,
          momentum: 60,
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
      insights: [],
      surprising: {
        id: "change-point",
        dimension: "evolution",
        title: "Pace shift",
        headline: "+446% weekly pace shift starting Feb 23",
        discovery: "+446% weekly pace shift starting Feb 23",
        whyItMatters:
          "Before that week the average was 8.3 contributions. After it, 45.1. The shift is measured against your own earlier weeks, and it cleared a rank test plus a permutation check so a single noisy spike is not enough.",
        evidence: {
          summary: "before/after",
          method: "gates",
          sampleSize: 40,
          dataCoverage: 1,
          pValue: 0.01,
          effectSize: 0.8,
          effectLabel: "rank-biserial",
          before: 8.3,
          after: 45.1,
        },
        heroMetric: { value: "+446%", unit: "weekly pace", label: "Pace shift" },
        archetypeTheme: "pace-shift",
        novelty: 1,
        personalRelevance: 1,
        statisticalStrength: 1,
        uniqueness: 1,
        storytellingPotential: 1,
        score: 1,
        method: "gates",
        sampleSize: 40,
        dataCoverage: 1,
        confidence: "high",
        observation: "shift",
        interpretation: "observed",
      },
    },
    ...overrides,
  };
}

describe("posterTakeaway", () => {
  it("formats a complete before/after pace sentence without ellipsis", () => {
    const text = posterTakeaway(base());
    expect(text).toContain("Before Feb 23: 8.3/week");
    expect(text).toContain("After: 45.1/week");
    expect(text).not.toContain("…");
    expect(text).not.toMatch(/\.\.\./);
    expect(text.endsWith(".")).toBe(true);
  });

  it("never mid-cuts a long whyItMatters when numbers are missing", () => {
    const wrap = base();
    wrap.intelligence.surprising = {
      ...wrap.intelligence.surprising!,
      evidence: {
        ...wrap.intelligence.surprising!.evidence,
        before: null,
        after: null,
      },
    };
    const text = posterTakeaway(wrap);
    expect(text).not.toContain("…");
    expect(text).toMatch(/[.!]$/);
  });
});
