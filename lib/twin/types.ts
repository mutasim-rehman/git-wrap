/** Public twin-pool profile stored in Google Sheets (Profiles tab). */
export type TwinProfile = {
  username: string;
  year: number;
  displayName: string;
  avatarUrl: string;
  updatedAt: string;
  totalContributions: number;
  activeDays: number;
  longestStreak: number;
  peakWeekContributions: number;
  reposCreated: number;
  activeRepos: number;
  submittedPrs: number;
  archetypeId: string;
  archetypeName: string;
  /** Language name → normalized weight 0..1 (sums ~1 when non-empty). */
  topLanguages: Record<string, number>;
  /** 12 normalized monthly contribution shares (Jan–Dec). */
  monthlyVector: number[];
  /** 7 normalized Sun–Sat contribution shares. */
  weekdayVector: number[];
  /** submitted PRs / total contributions, bounded 0..1. */
  prRatio: number;
};

export type TwinDimensionScores = {
  languageDna: number;
  monthlyRhythm: number;
  weeklyCadence: number;
  builderStyle: number;
  activityScale: number;
};

export type TwinSharedTrait = {
  label: string;
  detail: string;
};

export type TwinMatch = {
  username: string;
  displayName: string;
  avatarUrl: string;
  archetypeName: string;
  matchPercent: number;
  totalContributions: number;
  topLanguages: string[];
  dimensions: TwinDimensionScores;
  sharedTraits: TwinSharedTrait[];
};

export type TwinApiResponse =
  | {
      status: "matched";
      twin: TwinMatch;
      poolSize: number;
      methodology: string;
    }
  | {
      status: "early_pool";
      poolSize: number;
      methodology: string;
    }
  | {
      status: "unconfigured";
      poolSize: 0;
      methodology: string;
    }
  | {
      status: "unavailable";
      poolSize: number;
      methodology: string;
      message?: string;
    };

export const TWIN_SHEET_HEADERS = [
  "username",
  "year",
  "display_name",
  "avatar_url",
  "updated_at",
  "total_contributions",
  "active_days",
  "longest_streak",
  "peak_week_contributions",
  "repos_created",
  "active_repos",
  "submitted_prs",
  "archetype_id",
  "archetype_name",
  "top_languages_json",
  "monthly_vector_json",
  "weekday_vector_json",
  "pr_ratio",
] as const;

export const TWIN_METHODOLOGY =
  "Coding Twin matches you to another real GitWrap developer using cosine similarity on language DNA, monthly rhythm, and weekly cadence, plus archetype / PR-ratio proximity and a modest activity-scale term. Scores are bounded 0–100% and never fabricated.";
