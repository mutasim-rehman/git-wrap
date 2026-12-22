import { describe, expect, it } from "vitest";
import type { WrapData } from "@/lib/types";
import type { IntelligenceReport } from "@/lib/intelligence/types";
import {
  assertSnapshotConsistency,
  buildWrapReportSnapshot,
  mirrorPriorDate,
  publicShareRepos,
} from "./snapshot";
import { sumContributionDays, verifiedContributionTotal } from "./totals";

function day(date: string, count: number) {
  return {
    date,
    count,
    level: (count === 0 ? 0 : count < 3 ? 1 : count < 8 ? 2 : 3) as 0 | 1 | 2 | 3 | 4,
  };
}

function stubIntel(): IntelligenceReport {
  return {
    rhythm: {
      weeks: [{ start: "2026-01-05", count: 10, index: 0 }],
      gini: 0.2,
      cv: 0.5,
      topWeekShare: 0.2,
      topWeekCount: 10,
      pattern: "steady",
      weekendShare: 0.2,
      peakWeekday: null,
      anomalies: [],
      peakWeekMultiple: null,
      comeback: null,
      baselines: [],
      baselineAnomaly: null,
      evidence: null,
    },
    evolution: {
      quarters: [],
      changePoint: null,
      momentum: null,
      evidence: null,
    },
    projects: {
      classification: "serial-launcher",
      originalCount: 1,
      forkCount: 0,
      entropy: null,
      herfindahl: null,
      concentrationBasis: null,
      oldestMaintained: null,
      reposPushedThisYear: 1,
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
        cadence: 50,
        intensity: 50,
        breadth: 50,
        collaboration: 50,
        longevity: 50,
        exploration: 70,
        focus: 40,
        momentum: 50,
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
  };
}

function minimalWrap(overrides: Partial<WrapData> = {}): WrapData {
  const days = Array.from({ length: 10 }, (_, i) =>
    day(`2026-01-${String(i + 1).padStart(2, "0")}`, i + 1),
  );
  const total = verifiedContributionTotal(days, 9999);
  const base: WrapData = {
    year: 2026,
    generatedAt: "2026-12-22T03:00:00.000Z",
    dataMode: "token",
    includesPrivate: false,
    limitations: [],
    profile: {
      login: "octocat",
      name: "The Octocat",
      bio: null,
      avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
      htmlUrl: "https://github.com/octocat",
      company: null,
      location: null,
      blog: null,
      createdAt: "2011-01-25T18:44:36Z",
      followers: 1,
      following: 1,
      publicRepos: 1,
    },
    tenureLabel: "15 years on GitHub",
    contributions: {
      total,
      source: "graphql",
      commits: null,
      pullRequests: 5,
      issues: null,
      reviews: null,
      restricted: null,
      days,
    },
    rhythm: null,
    languages: [],
    shipped: {
      newRepos: [],
      topRepos: [],
      totalStars: 0,
      originalRepoCount: 0,
    },
    collaboration: {
      pullRequests: 5,
      mergedPullRequests: 2,
      issues: null,
      reviews: null,
      externalPullRequests: 2,
      externalRepos: ["pytorch/pytorch"],
      source: "graphql",
      pullRequestStatus: {
        submitted: 5,
        merged: 2,
        open: 1,
        closed: 2,
        samples: [],
        source: "graphql",
        complete: true,
      },
    },
    archetype: {
      id: "serial-launcher",
      title: "Serial Launcher",
      tagline: "",
      rationale: "",
      signals: [],
    },
    achievements: [],
    emptyYear: false,
    slides: ["opening", "finale"],
    narrative: {
      chapters: [],
      slides: ["opening", "finale"],
      claimedHeadlines: [],
      peakWeek: null,
      universe: [
        {
          fullName: "octocat/public-app",
          name: "public-app",
          description: null,
          language: "TypeScript",
          stars: 1,
          status: "started",
          createdAt: "2026-01-01T00:00:00Z",
          pushedAt: "2026-01-02T00:00:00Z",
        },
      ],
      openSource: {
        externalCount: 1,
        ecosystems: [],
        highlightNames: ["pytorch/pytorch"],
        pullRequestStatus: null,
      },
      interest: null,
      identityNarrative: "",
      posterHighlights: [],
      verifiedTotal: total,
    },
    intelligence: stubIntel(),
  };
  return { ...base, ...overrides, narrative: overrides.narrative ?? base.narrative };
}

describe("WrapReportSnapshot", () => {
  it("mirrors Story, Analytics, and Poster contribution totals", () => {
    const wrap = minimalWrap();
    const snapshot = buildWrapReportSnapshot(wrap);
    const check = assertSnapshotConsistency(wrap);

    expect(check.ok).toBe(true);
    expect(snapshot.verifiedContributionTotal).toBe(sumContributionDays(wrap.contributions.days));
    expect(snapshot.verifiedContributionTotal).toBe(wrap.narrative.verifiedTotal);
    expect(snapshot.verifiedContributionTotal).toBe(wrap.contributions.total);
    expect(snapshot.daySeriesSum).toBe(snapshot.verifiedContributionTotal);
  });

  it("records provenance and UTC window bounds", () => {
    const wrap = minimalWrap();
    const snapshot = buildWrapReportSnapshot(wrap, new Date("2026-12-22T12:00:00Z"));
    expect(snapshot.window.fromDate).toBe("2026-01-01");
    expect(snapshot.window.toDate).toBe("2026-12-22");
    expect(snapshot.priorWindow.year).toBe(2025);
    expect(snapshot.priorWindow.toDate).toBe("2025-12-22");
    expect(snapshot.provenance.isAuthenticated).toBe(true);
    expect(snapshot.provenance.includesPrivateContributions).toBe(false);
  });

  it("mirrors prior-year leap-day safely", () => {
    expect(mirrorPriorDate("2024-02-29", 2023)).toBe("2023-02-28");
    expect(mirrorPriorDate("2026-03-01", 2025)).toBe("2025-03-01");
  });

  it("flags PR status inconsistency when complete census disagrees", () => {
    const wrap = minimalWrap({
      collaboration: {
        ...minimalWrap().collaboration,
        pullRequestStatus: {
          submitted: 10,
          merged: 2,
          open: 1,
          closed: 2,
          samples: [],
          source: "graphql",
          complete: true,
        },
      },
    });
    const check = assertSnapshotConsistency(wrap);
    expect(check.ok).toBe(false);
    expect(check.reasons.some((reason) => reason.includes("PR status"))).toBe(true);
  });

  it("keeps private repos out of public share payloads", () => {
    const base = minimalWrap();
    const wrap = minimalWrap({
      includesPrivate: false,
      shipped: {
        newRepos: [
          {
            name: "secret",
            fullName: "octocat/secret",
            description: null,
            htmlUrl: "https://github.com/octocat/secret",
            language: "Go",
            stars: 0,
            forks: 0,
            createdAt: "2026-01-01T00:00:00Z",
            pushedAt: "2026-01-02T00:00:00Z",
            fork: false,
            private: true,
          },
        ],
        topRepos: [],
        totalStars: 0,
        originalRepoCount: 1,
      },
      narrative: {
        ...base.narrative,
        universe: [
          {
            fullName: "octocat/secret",
            name: "secret",
            description: "private",
            language: "Go",
            stars: 0,
            status: "started",
            createdAt: "2026-01-01T00:00:00Z",
            pushedAt: "2026-01-02T00:00:00Z",
            private: true,
          },
          {
            fullName: "octocat/public-app",
            name: "public-app",
            description: null,
            language: "TypeScript",
            stars: 1,
            status: "started",
            createdAt: "2026-01-01T00:00:00Z",
            pushedAt: "2026-01-02T00:00:00Z",
            private: false,
          },
        ],
      },
    });
    const share = publicShareRepos(wrap);
    expect(share.universe.map((item) => item.fullName)).toEqual(["octocat/public-app"]);
    expect(share.universe.every((item) => item.fullName !== "octocat/secret")).toBe(true);
  });
});
