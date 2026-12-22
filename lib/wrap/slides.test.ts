import { describe, expect, it } from "vitest";
import type { WrapData } from "@/lib/types";
import { selectSlides } from "./slides";

function base(overrides: Partial<WrapData> = {}): Omit<WrapData, "slides"> {
  return {
    year: 2026,
    generatedAt: "2026-12-21T00:00:00.000Z",
    dataMode: "public",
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
      total: 0,
      source: "public-calendar",
      commits: null,
      pullRequests: 0,
      issues: 0,
      reviews: 0,
      restricted: null,
      days: [{ date: "2026-01-01", count: 0, level: 0 }],
    },
    rhythm: {
      longestStreak: 0,
      currentStreak: 0,
      activeDays: 0,
      totalDays: 1,
      mostProductiveMonth: null,
      peakWeekday: null,
      weekendContributions: 0,
      weekdayContributions: 0,
      busiestDay: null,
      monthsActive: 0,
    },
    languages: [],
    shipped: { newRepos: [], topRepos: [], totalStars: 0, originalRepoCount: 0 },
    collaboration: {
      pullRequests: 0,
      mergedPullRequests: 0,
      issues: 0,
      reviews: 0,
      externalPullRequests: 0,
      externalRepos: [],
      source: "search",
    },
    archetype: {
      id: "quiet-year",
      title: "Quiet Year",
      tagline: "",
      rationale: "",
      signals: [],
    },
    achievements: [],
    emptyYear: true,
    narrative: {
      chapters: [],
      slides: ["opening", "empty", "finale"],
      claimedHeadlines: [],
      peakWeek: null,
      universe: [],
      openSource: null,
      interest: null,
      identityNarrative: "",
      posterHighlights: [],
      verifiedTotal: 0,
    },
    intelligence: undefined as never,
    ...overrides,
  };
}

describe("selectSlides", () => {
  it("uses the empty-year flow instead of blank charts", () => {
    expect(selectSlides(base())).toEqual(["opening", "empty", "finale"]);
  });

  it("skips sections with no verified data", () => {
    const slides = selectSlides(
      base({
        emptyYear: false,
        contributions: {
          total: 12,
          source: "public-calendar",
          commits: null,
          pullRequests: 0,
          issues: 0,
          reviews: 0,
          restricted: null,
          days: [{ date: "2026-01-01", count: 12, level: 2 }],
        },
        rhythm: {
          longestStreak: 1,
          currentStreak: 1,
          activeDays: 1,
          totalDays: 1,
          mostProductiveMonth: { month: 1, name: "January", count: 12 },
          peakWeekday: { weekday: 4, name: "Thursday", count: 12 },
          weekendContributions: 0,
          weekdayContributions: 12,
          busiestDay: { date: "2026-01-01", count: 12 },
          monthsActive: 1,
        },
        achievements: [
          {
            id: "first-light",
            title: "First Light",
            description: "",
            evidence: "12 contributions",
          },
        ],
      }),
    );
    expect(slides).toContain("activity");
    expect(slides).toContain("cadence");
    expect(slides).not.toContain("languages");
    expect(slides).not.toContain("collab");
    expect(slides).toContain("achievements");
    expect(slides.at(-1)).toBe("finale");
  });
});
