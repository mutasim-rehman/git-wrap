import type { SlideId } from "@/lib/types";
import type { EcosystemGroup } from "./ecosystems";

/** Primary insight keys that may headline at most one chapter. */
export type HeadlineKey =
  | "pace-shift"
  | "yoy-growth"
  | "peak-week"
  | "new-repos"
  | "external-oss"
  | "comeback"
  | "language-shift"
  | "revivals"
  | "achievements"
  | "identity"
  | "coding-twin"
  | "opening";

export type ChapterSurface =
  | "acid"
  | "ink-acid"
  | "vermilion"
  | "bone"
  | "ink-lime-burst"
  | "acid-full"
  | "ink-cobalt"
  | "ink"
  | "paper";

export type NarrativeChapter = {
  id: SlideId;
  /** Personalized headline — never generic labels like "What stood out". */
  headline: string;
  /** One supporting sentence grounded in verified facts. */
  support: string;
  /** Hero metric for the chapter, when applicable. */
  hero?: { value: string; unit: string };
  surface: ChapterSurface;
  /** Which primary insight this chapter claims (anti-repetition). */
  headlineKey: HeadlineKey;
  /** Evidence snippets shown in story (plain English, no stats jargon). */
  beats: string[];
};

export type PeakWeekStory = {
  start: string;
  end: string;
  count: number;
  multipleOfMedian: number | null;
  /** Repos created or pushed in the peak window (verified timestamps only). */
  drivingRepos: {
    fullName: string;
    name: string;
    description: string | null;
    language: string | null;
    reason: "created" | "pushed";
  }[];
  note: string | null;
};

export type ProjectUniverseItem = {
  fullName: string;
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  status: "started" | "maintained" | "revisited" | "explored";
  createdAt: string;
  pushedAt: string | null;
  /** When true, excluded from public share artwork / share links. */
  private?: boolean;
};

export type OpenSourceStory = {
  externalCount: number;
  ecosystems: EcosystemGroup[];
  highlightNames: string[];
  pullRequestStatus: import("@/lib/types").PullRequestStatusBreakdown | null;
};

export type InterestStory = {
  gained: string[];
  lost: string[];
  revisited: string[];
  headline: string;
  support: string;
} | null;

export type PosterHighlight = {
  label: string;
  value: string;
  detail: string;
};

export type NarrativePlan = {
  chapters: NarrativeChapter[];
  slides: SlideId[];
  /** Keys already used as a chapter headline — for tests / diagnostics. */
  claimedHeadlines: HeadlineKey[];
  peakWeek: PeakWeekStory | null;
  universe: ProjectUniverseItem[];
  openSource: OpenSourceStory | null;
  interest: InterestStory;
  identityNarrative: string;
  posterHighlights: PosterHighlight[];
  /** Single verified contribution total mirrored everywhere. */
  verifiedTotal: number | null;
};
