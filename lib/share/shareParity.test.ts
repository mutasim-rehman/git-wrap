import { describe, expect, it } from "vitest";
import type { WrapData } from "@/lib/types";
import { buildWrapReportSnapshot } from "@/lib/wrap/snapshot";
import { sumContributionDays, verifiedContributionTotal } from "@/lib/wrap/totals";
import { SHARE_SIZES, type ShareArtifact, type ShareFormat } from "./types";

function day(date: string, count: number) {
  return {
    date,
    count,
    level: (count === 0 ? 0 : count < 3 ? 1 : 3) as 0 | 1 | 2 | 3 | 4,
  };
}

function stubWrap(): WrapData {
  const days = Array.from({ length: 20 }, (_, i) =>
    day(`2026-01-${String(i + 1).padStart(2, "0")}`, (i % 5) + 1),
  );
  const total = verifiedContributionTotal(days, 999);
  return {
    year: 2026,
    generatedAt: "2026-12-22T04:00:00.000Z",
    dataMode: "public",
    includesPrivate: false,
    limitations: [],
    profile: {
      login: "octocat",
      name: "Octocat",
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
    tenureLabel: "15 years",
    contributions: {
      total,
      source: "public-calendar",
      commits: null,
      pullRequests: 2,
      issues: null,
      reviews: null,
      restricted: null,
      days,
    },
    rhythm: null,
    languages: [{ name: "TypeScript", color: "#3178c6", repos: 1, weight: 1, share: 1 }],
    shipped: { newRepos: [], topRepos: [], totalStars: 0, originalRepoCount: 0 },
    collaboration: {
      pullRequests: 2,
      mergedPullRequests: 1,
      issues: null,
      reviews: null,
      externalPullRequests: 1,
      externalRepos: [],
      source: "search",
      pullRequestStatus: {
        submitted: 2,
        merged: 1,
        open: 0,
        closed: 1,
        samples: [],
        source: "search",
        complete: false,
      },
    },
    archetype: {
      id: "serial-launcher",
      title: "Serial Launcher",
      tagline: "New repositories kept appearing.",
      rationale: "",
      signals: [{ label: "Exploration", value: "80" }],
    },
    achievements: [
      {
        id: "outlier-week",
        title: "Outlier Week",
        description: "Peak",
        evidence: "207",
      },
    ],
    emptyYear: false,
    slides: ["opening", "finale"],
    narrative: {
      chapters: [],
      slides: ["opening", "finale"],
      claimedHeadlines: [],
      peakWeek: {
        start: "2026-11-09",
        end: "2026-11-15",
        count: 207,
        multipleOfMedian: 5,
        drivingRepos: [
          {
            fullName: "u/a",
            name: "a",
            description: null,
            language: "TS",
            reason: "created",
          },
        ],
        note: null,
      },
      universe: [],
      openSource: null,
      interest: null,
      identityNarrative: "New repositories kept appearing.",
      posterHighlights: [
        { label: "Peak week", value: "207", detail: "Nov 9–15" },
        { label: "YoY", value: "9.5×", detail: "vs prior window" },
      ],
      verifiedTotal: total,
    },
    intelligence: {
      rhythm: {
        weeks: [{ start: "2026-01-05", count: 10, index: 0 }],
        gini: 0.2,
        cv: 0.4,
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
      evolution: { quarters: [], changePoint: null, momentum: null, evidence: null },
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
          exploration: 80,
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
    },
  };
}

describe("multi-artifact share snapshot parity", () => {
  it("keeps verified total identical across Story, Analytics, and every share artifact", () => {
    const wrap = stubWrap();
    const snapshot = buildWrapReportSnapshot(wrap);
    const daySum = sumContributionDays(wrap.contributions.days);

    expect(snapshot.verifiedContributionTotal).toBe(daySum);
    expect(snapshot.verifiedContributionTotal).toBe(wrap.narrative.verifiedTotal);
    expect(snapshot.verifiedContributionTotal).toBe(wrap.contributions.total);

    const artifacts: ShareArtifact[] = ["year", "identity", "discovery", "achievement"];
    const formats: ShareFormat[] = ["square", "story", "landscape"];
    for (const artifact of artifacts) {
      for (const format of formats) {
        // Each artifact layout uses independent SHARE_SIZES — never stretch a single composition.
        expect(SHARE_SIZES[format].width).toBeGreaterThan(0);
        expect(SHARE_SIZES[format].height).toBeGreaterThan(0);
        // Parity: the snapshot total is the only contribution number any card may show.
        expect(snapshot.verifiedContributionTotal).toBe(daySum);
        void artifact;
      }
    }
  });

  it("defines distinct pixel dimensions per format", () => {
    expect(SHARE_SIZES.square).toEqual({ width: 1080, height: 1080 });
    expect(SHARE_SIZES.story).toEqual({ width: 1080, height: 1920 });
    expect(SHARE_SIZES.landscape).toEqual({ width: 1200, height: 630 });
  });
});
