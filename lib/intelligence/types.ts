export type Confidence = "high" | "medium" | "low";

export type InsightEvidence = {
  method: string;
  sampleSize: number;
  dataCoverage: number;
  confidence: Confidence;
  observation: string;
  interpretation: string;
};

export type InsightDimension =
  | "rhythm"
  | "evolution"
  | "projects"
  | "collaboration"
  | "yoy"
  | "fingerprint"
  | "achievement";

export type ArchetypeTheme =
  | "pace-shift"
  | "steady-cadence"
  | "burst"
  | "comeback"
  | "personal-rhythm"
  | "flagship"
  | "fragmented"
  | "serial-launch"
  | "revival"
  | "commitment"
  | "constellation"
  | "yoy"
  | "momentum"
  | "maintainer"
  | "quiet";

export type HeroMetric = {
  value: string;
  unit: string;
  label: string;
};

export type StoryEvidence = {
  summary: string;
  method: string;
  sampleSize: number;
  dataCoverage: number;
  pValue: number | null;
  effectSize: number | null;
  effectLabel: string | null;
  before: number | null;
  after: number | null;
  beforeSeries?: number[];
  afterSeries?: number[];
};

export type Insight = InsightEvidence & {
  id: string;
  dimension: InsightDimension;
  title: string;
  headline: string;
  /** What did we discover? Punchy hero line. */
  discovery: string;
  /** Why is it interesting, against this developer's own baseline. */
  whyItMatters: string;
  /** Exact numbers, test, sample, coverage, and method. */
  evidence: StoryEvidence;
  heroMetric: HeroMetric;
  archetypeTheme: ArchetypeTheme;
  novelty: number;
  personalRelevance: number;
  statisticalStrength: number;
  uniqueness: number;
  storytellingPotential: number;
  score: number;
};

export type WeekPoint = {
  start: string;
  count: number;
  index: number;
};

export type RhythmPattern = "steady" | "burst" | "periodic" | "mixed";

export type Anomaly = {
  kind: "week" | "day";
  date: string;
  count: number;
  modifiedZ: number;
};

export type Comeback = {
  quietStart: string;
  quietEnd: string;
  quietDays: number;
  reboundStart: string;
  reboundCount: number;
};

export type PersonalDeviation = {
  kind: "weekday" | "month";
  label: string;
  mean: number;
  baseline: number;
  /** Signed percent vs the developer's own daily mean. +62 means 62% above baseline. */
  liftPercent: number;
  samples: number;
  pValue: number | null;
};

export type RhythmReport = {
  weeks: WeekPoint[];
  gini: number | null;
  cv: number | null;
  topWeekShare: number | null;
  topWeekCount: number;
  pattern: RhythmPattern | null;
  weekendShare: number | null;
  peakWeekday: { weekday: number; name: string; share: number; deviation: number } | null;
  anomalies: Anomaly[];
  peakWeekMultiple: number | null;
  comeback: Comeback | null;
  baselines: PersonalDeviation[];
  baselineAnomaly: PersonalDeviation | null;
  evidence: InsightEvidence | null;
};

export type QuarterPoint = {
  quarter: 1 | 2 | 3 | 4;
  contributions: number;
  reposLaunched: number;
  languages: string[];
};

export type ChangePoint = {
  weekIndex: number;
  date: string;
  beforeMean: number;
  afterMean: number;
  direction: "up" | "down";
  /** Signed percent change of the weekly mean, `(after - before) / before * 100`. Null when the before mean is ~0. */
  percentLift: number | null;
  beforeWeeks: number;
  afterWeeks: number;
  beforeSeries: number[];
  afterSeries: number[];
  mannWhitneyU: number;
  mannWhitneyP: number;
  rankBiserial: number;
  permutationP: number;
};

export type EvolutionReport = {
  quarters: QuarterPoint[];
  changePoint: ChangePoint | null;
  momentum: {
    h1: number;
    h2: number;
    /** Second-half total divided by first-half total. */
    ratio: number;
    h1Days: number;
    h2Days: number;
    h1Daily: number;
    h2Daily: number;
    /** Second-half daily rate divided by first-half daily rate. Fair when the second half is still open. */
    rateRatio: number;
  } | null;
  evidence: InsightEvidence | null;
};

export type ProjectClass =
  | "flagship"
  | "serial-launcher"
  | "maintainer"
  | "revisit"
  | "mixed";

export type RepoLifeStatus =
  | "active"
  | "maintained"
  | "revived"
  | "abandoned"
  | "short-lived"
  | "committed"
  | "nascent";

export type GalaxyRepo = {
  name: string;
  fullName: string;
  createdAt: string;
  pushedAt: string | null;
  language: string | null;
  stars: number;
  ageYears: number;
  launchedThisYear: boolean;
  /** True only when a prior push proves a dormancy of at least 180 days before a push this year. */
  revived: boolean;
  pushedThisYear: boolean;
  status: RepoLifeStatus;
  dormantDays: number | null;
};

export type RepoLifecycle = {
  /** Kaplan–Meier median days from creation until abandonment. Null when the curve stays above 0.5. */
  medianActiveLifespanDays: number | null;
  censoredRepos: number;
  eventRepos: number;
  revivals: { fullName: string; dormantDays: number }[];
  shortLived: string[];
  nascent: string[];
  /** Sustained launches / eligible launches. Null when nothing has been observable for 30 days. */
  commitmentRatio: number | null;
  eligibleLaunches: number;
  sustainedLaunches: number;
  rightCensoredLaunches: number;
};

export type WorkMix = {
  basis: "commits" | null;
  shannonEntropy: number | null;
  /** exp(H), the effective number of repositories. 1 means all work is in one repo. */
  effectiveRepos: number | null;
  flagshipShare: number | null;
  /** 1 - Herfindahl. 0 is a single repository, higher means the work is fragmented. */
  switchingIndex: number | null;
};

export type ProjectReport = {
  classification: ProjectClass | null;
  originalCount: number;
  forkCount: number;
  entropy: number | null;
  herfindahl: number | null;
  concentrationBasis: "commits" | "stars" | null;
  oldestMaintained: GalaxyRepo | null;
  reposPushedThisYear: number;
  launchBurst: { month: string; count: number } | null;
  galaxy: GalaxyRepo[];
  lifecycle: RepoLifecycle;
  workMix: WorkMix;
  evidence: InsightEvidence | null;
};

export type ConstellationNode = {
  id: string;
  label: string;
  kind: "self" | "repo" | "org";
  weight: number;
};

export type ConstellationEdge = {
  from: string;
  to: string;
};

export type CollaborationReport = {
  externalRepos: string[];
  externalOrgs: { name: string; repos: number }[];
  prShare: number | null;
  reviewShare: number | null;
  constellation: { nodes: ConstellationNode[]; edges: ConstellationEdge[] } | null;
  evidence: InsightEvidence | null;
};

export type YoyDelta = {
  metric: string;
  current: number;
  previous: number;
  delta: number;
  /** Signed percent vs the comparison window. Null when the previous value is 0. */
  percent: number | null;
};

export type YoyComparison = "aligned-window" | "full-year";

export type YoyReport = {
  available: boolean;
  previousYear: number;
  comparison: YoyComparison | null;
  window: {
    currentFrom: string;
    currentTo: string;
    previousFrom: string;
    previousTo: string;
    note: string;
  } | null;
  deltas: YoyDelta[];
  previousWeeks: number[] | null;
  languageShift: { gained: string[]; lost: string[] } | null;
  evidence: InsightEvidence | null;
};

export type FingerprintAxis =
  | "cadence"
  | "intensity"
  | "breadth"
  | "collaboration"
  | "longevity"
  | "exploration"
  | "focus"
  | "momentum";

export type Fingerprint = {
  axes: Record<FingerprintAxis, number>;
  evidence: Record<FingerprintAxis, string>;
};

export type IntelligenceReport = {
  rhythm: RhythmReport;
  evolution: EvolutionReport;
  projects: ProjectReport;
  collaboration: CollaborationReport;
  yoy: YoyReport;
  fingerprint: Fingerprint;
  insights: Insight[];
  surprising: Insight | null;
};
