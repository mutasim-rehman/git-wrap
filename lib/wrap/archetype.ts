import type { Archetype, LanguageShare, RhythmStats, WrapData } from "@/lib/types";
import { formatNumber } from "@/lib/format";

type Signals = {
  total: number;
  weekendShare: number;
  languageCount: number;
  topLanguageShare: number;
  topLanguage: string | null;
  newRepos: number;
  externalPrs: number;
  reviews: number;
  longestStreak: number;
  mergedPrs: number;
};

function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function deriveArchetype(input: {
  contributionsTotal: number | null;
  rhythm: RhythmStats | null;
  languages: LanguageShare[];
  newRepoCount: number;
  externalPullRequests: number | null;
  reviews: number | null;
  mergedPullRequests: number | null;
}): Archetype {
  const weekend =
    (input.rhythm?.weekendContributions ?? 0) +
    (input.rhythm?.weekdayContributions ?? 0);
  const signals: Signals = {
    total: input.contributionsTotal ?? 0,
    weekendShare: weekend
      ? (input.rhythm?.weekendContributions ?? 0) / weekend
      : 0,
    languageCount: input.languages.length,
    topLanguageShare: input.languages[0]?.share ?? 0,
    topLanguage: input.languages[0]?.name ?? null,
    newRepos: input.newRepoCount,
    externalPrs: input.externalPullRequests ?? 0,
    reviews: input.reviews ?? 0,
    longestStreak: input.rhythm?.longestStreak ?? 0,
    mergedPrs: input.mergedPullRequests ?? 0,
  };

  const candidates: { score: number; archetype: Archetype }[] = [];

  if (signals.weekendShare >= 0.34 && signals.total >= 20) {
    candidates.push({
      score: signals.weekendShare * 100,
      archetype: {
        id: "weekend-shipper",
        title: "Weekend Shipper",
        tagline: "The calendar fills when the office lights go out.",
        rationale:
          "A large share of this year's public contribution counts landed on Saturday and Sunday.",
        signals: [
          { label: "Weekend share", value: pct(signals.weekendShare) },
          {
            label: "Weekend contributions",
            value: formatNumber(input.rhythm?.weekendContributions ?? 0),
          },
        ],
      },
    });
  }

  if (signals.weekendShare <= 0.18 && signals.total >= 40) {
    candidates.push({
      score: (1 - signals.weekendShare) * 70,
      archetype: {
        id: "weekday-builder",
        title: "Weekday Builder",
        tagline: "Monday through Friday is the main stage.",
        rationale:
          "Most verified contribution counts clustered on weekdays rather than weekends.",
        signals: [
          { label: "Weekday share", value: pct(1 - signals.weekendShare) },
          {
            label: "Peak day",
            value: input.rhythm?.peakWeekday?.name ?? "—",
          },
        ],
      },
    });
  }

  if (signals.languageCount >= 5) {
    candidates.push({
      score: 55 + signals.languageCount,
      archetype: {
        id: "polyglot",
        title: "Polyglot",
        tagline: "One language was never going to be enough.",
        rationale:
          "Original repositories this year span a wide set of primary languages.",
        signals: [
          { label: "Languages", value: String(signals.languageCount) },
          { label: "Lead language", value: signals.topLanguage ?? "—" },
        ],
      },
    });
  }

  if (signals.topLanguage && signals.topLanguageShare >= 0.7 && signals.languageCount <= 3) {
    candidates.push({
      score: signals.topLanguageShare * 80,
      archetype: {
        id: "deep-specialist",
        title: "Deep Specialist",
        tagline: `${signals.topLanguage} is the native tongue.`,
        rationale:
          "Most original repositories with a detected language share the same primary language.",
        signals: [
          { label: "Primary language", value: signals.topLanguage },
          { label: "Share of weighted repos", value: pct(signals.topLanguageShare) },
        ],
      },
    });
  }

  if (signals.newRepos >= 5) {
    candidates.push({
      score: 50 + signals.newRepos,
      archetype: {
        id: "repo-launcher",
        title: "Repo Launcher",
        tagline: "New repositories kept appearing on the launch pad.",
        rationale:
          "A high number of original repositories were created during this year.",
        signals: [
          { label: "New original repos", value: String(signals.newRepos) },
        ],
      },
    });
  }

  if (signals.externalPrs >= 3) {
    candidates.push({
      score: 48 + signals.externalPrs,
      archetype: {
        id: "oss-collaborator",
        title: "Open Source Collaborator",
        tagline: "The work traveled beyond personal repositories.",
        rationale:
          "Pull requests were opened on repositories owned by other people or organizations.",
        signals: [
          { label: "External PRs", value: formatNumber(signals.externalPrs) },
          { label: "Merged PRs", value: formatNumber(signals.mergedPrs) },
        ],
      },
    });
  }

  if (signals.reviews >= 8) {
    candidates.push({
      score: 46 + signals.reviews,
      archetype: {
        id: "review-captain",
        title: "Review Captain",
        tagline: "Other people's diffs got a careful read.",
        rationale:
          "Search results show a meaningful number of pull requests reviewed this year.",
        signals: [{ label: "PRs reviewed", value: formatNumber(signals.reviews) }],
      },
    });
  }

  if (signals.longestStreak >= 21) {
    candidates.push({
      score: 40 + signals.longestStreak / 2,
      archetype: {
        id: "streak-keeper",
        title: "Streak Keeper",
        tagline: "The chain held for weeks at a time.",
        rationale:
          "The contribution calendar shows a long consecutive run of active days.",
        signals: [
          { label: "Longest streak", value: `${signals.longestStreak} days` },
        ],
      },
    });
  }

  if (signals.total >= 1500) {
    candidates.push({
      score: 35 + Math.min(signals.total / 100, 40),
      archetype: {
        id: "high-voltage",
        title: "High Voltage",
        tagline: "The year ran hot.",
        rationale: "Verified contribution totals sit well above a casual year.",
        signals: [
          { label: "Contributions", value: formatNumber(signals.total) },
        ],
      },
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  if (candidates[0]) return candidates[0].archetype;

  if (signals.total === 0 && signals.newRepos === 0) {
    return {
      id: "quiet-year",
      title: "Quiet Year",
      tagline: "The graph stayed still. The next commit can still count.",
      rationale:
        "No public contributions or new original repositories were found for this year.",
      signals: [{ label: "Public contributions", value: "0" }],
    };
  }

  return {
    id: "steady-craft",
    title: "Steady Craft",
    tagline: "Consistent work, without a single loud signature.",
    rationale:
      "The year's verified signals are balanced rather than dominated by one pattern.",
    signals: [
      { label: "Contributions", value: formatNumber(signals.total) },
      { label: "Active days", value: String(input.rhythm?.activeDays ?? 0) },
    ],
  };
}

export function archetypeFromWrap(data: Pick<
  WrapData,
  | "contributions"
  | "rhythm"
  | "languages"
  | "shipped"
  | "collaboration"
>): Archetype {
  return deriveArchetype({
    contributionsTotal: data.contributions.total,
    rhythm: data.rhythm,
    languages: data.languages,
    newRepoCount: data.shipped.newRepos.length,
    externalPullRequests: data.collaboration.externalPullRequests,
    reviews: data.collaboration.reviews,
    mergedPullRequests: data.collaboration.mergedPullRequests,
  });
}
