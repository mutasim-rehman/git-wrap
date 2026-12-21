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

export type Insight = InsightEvidence & {
  id: string;
  dimension: InsightDimension;
  title: string;
  headline: string;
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
};

export type EvolutionReport = {
  quarters: QuarterPoint[];
  changePoint: ChangePoint | null;
  momentum: { h1: number; h2: number; ratio: number } | null;
  evidence: InsightEvidence | null;
};

export type ProjectClass =
  | "flagship"
  | "serial-launcher"
  | "maintainer"
  | "revisit"
  | "mixed";

export type GalaxyRepo = {
  name: string;
  fullName: string;
  createdAt: string;
  pushedAt: string | null;
  language: string | null;
  stars: number;
  ageYears: number;
  launchedThisYear: boolean;
  revived: boolean;
  pushedThisYear: boolean;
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
};

export type YoyReport = {
  available: boolean;
  previousYear: number;
  deltas: YoyDelta[];
  previousWeeks: number[] | null;
  languageShift: { gained: string[]; lost: string[] } | null;
  evidence: InsightEvidence | null;
};

export type FingerprintAxis =
  | "consistency"
  | "intensity"
  | "diversity"
  | "collaboration"
  | "persistence"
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
