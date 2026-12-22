export type ContributionDay = {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
};

export type DataMode = "public" | "token" | "oauth";

export type MetricSource =
  | "graphql"
  | "public-calendar"
  | "search"
  | "rest"
  | "unavailable";

export type GitHubProfile = {
  login: string;
  name: string | null;
  bio: string | null;
  avatarUrl: string;
  htmlUrl: string;
  company: string | null;
  location: string | null;
  blog: string | null;
  createdAt: string;
  followers: number;
  following: number;
  publicRepos: number;
};

export type RepoSummary = {
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  language: string | null;
  stars: number;
  forks: number;
  createdAt: string;
  pushedAt: string | null;
  /**
   * Previous push before `pushedAt`, when a caller has it.
   * Absent on live GitHub repo summaries; revival is not inferred without it.
   */
  previousPushAt?: string | null;
  fork: boolean;
  private: boolean;
};

export type LanguageShare = {
  name: string;
  color: string | null;
  repos: number;
  weight: number;
  share: number;
};

export type RhythmStats = {
  longestStreak: number;
  currentStreak: number;
  activeDays: number;
  totalDays: number;
  mostProductiveMonth: { month: number; name: string; count: number } | null;
  peakWeekday: { weekday: number; name: string; count: number } | null;
  weekendContributions: number;
  weekdayContributions: number;
  busiestDay: { date: string; count: number } | null;
  monthsActive: number;
};

export type Archetype = {
  id: string;
  title: string;
  tagline: string;
  rationale: string;
  signals: { label: string; value: string }[];
};

export type Achievement = {
  id: string;
  title: string;
  description: string;
  evidence: string;
};

export type SlideId =
  | "opening"
  | "activity"
  | "rhythm"
  | "cadence"
  | "languages"
  | "shipped"
  | "collab"
  | "archetype"
  | "achievements"
  | "waveform"
  | "evolution"
  | "galaxy"
  | "constellation"
  | "fingerprint"
  | "insight"
  | "peak-week"
  | "universe"
  | "opensource"
  | "identity"
  | "coding-twin"
  | "interest"
  | "empty"
  | "finale";

export type PullRequestStatus = "submitted" | "merged" | "open" | "closed";

export type PullRequestSample = {
  title: string;
  repo: string;
  url: string;
  status: "merged" | "open" | "closed";
  createdAt: string;
  mergedAt: string | null;
};

export type PullRequestStatusBreakdown = {
  /** Authored / submitted PRs in the year window. */
  submitted: number | null;
  merged: number | null;
  open: number | null;
  closed: number | null;
  samples: PullRequestSample[];
  source: MetricSource;
  /** False when counts are sampled (public Search page) rather than a full census. */
  complete: boolean;
  note?: string;
};

export type WrapData = {
  year: number;
  generatedAt: string;
  dataMode: DataMode;
  includesPrivate: boolean;
  limitations: string[];
  profile: GitHubProfile;
  tenureLabel: string;
  contributions: {
    /** Verified year total — always equals sum(days) when days are present. */
    total: number | null;
    source: MetricSource;
    commits: number | null;
    pullRequests: number | null;
    issues: number | null;
    reviews: number | null;
    restricted: number | null;
    days: ContributionDay[];
  };
  rhythm: RhythmStats | null;
  languages: LanguageShare[];
  shipped: {
    newRepos: RepoSummary[];
    topRepos: RepoSummary[];
    totalStars: number;
    originalRepoCount: number;
  };
  collaboration: {
    pullRequests: number | null;
    mergedPullRequests: number | null;
    issues: number | null;
    reviews: number | null;
    externalPullRequests: number | null;
    externalRepos: string[];
    source: MetricSource;
    pullRequestStatus?: PullRequestStatusBreakdown | null;
  };
  archetype: Archetype;
  achievements: Achievement[];
  emptyYear: boolean;
  slides: SlideId[];
  narrative: import("@/lib/narrative/types").NarrativePlan;
  intelligence: import("@/lib/intelligence/types").IntelligenceReport;
  diagnostics?: WrapDiagnostics;
};

export type WrapDiagnostics = {
  durationMs: number;
  apiCalls: number;
  searchCalls: number;
  cache: "hit" | "miss" | "revalidating";
};

export type WrapErrorCode =
  | "invalid_username"
  | "not_found"
  | "rate_limited"
  | "network"
  | "upstream";

export type WrapError = {
  code: WrapErrorCode;
  message: string;
  resetAt?: string;
};
