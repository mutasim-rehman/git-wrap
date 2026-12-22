import type { ContributionDay, LanguageShare, RepoSummary, SlideId, WrapData } from "@/lib/types";
import { hiddenAchievements } from "./achievements";
import { archetypeFromFingerprint } from "./archetype";
import { analyzeCollaboration, type ExternalHit } from "./collaboration";
import { analyzeEvolution } from "./evolution";
import { buildFingerprint } from "./fingerprint";
import { analyzeProjects, type RepoCommitWeight } from "./projectDna";
import { analyzeRhythm } from "./rhythm";
import { collectInsights, selectStorySlides } from "./selector";
import type { IntelligenceReport } from "./types";
import { analyzeYoy } from "./yoy";

export type IntelligenceInput = {
  year: number;
  login: string;
  asOf: string;
  expectedDays: number;
  days: ContributionDay[];
  total: number;
  repos: RepoSummary[];
  reposTruncated: boolean;
  languages: LanguageShare[];
  collaboration: WrapData["collaboration"];
  externalHits: ExternalHit[];
  commitWeights: RepoCommitWeight[] | null;
  previousDays: ContributionDay[] | null;
  previousTotal: number | null;
};

export function runIntelligence(input: IntelligenceInput): {
  report: IntelligenceReport;
  archetype: ReturnType<typeof archetypeFromFingerprint>;
  achievements: ReturnType<typeof hiddenAchievements>;
  slides: SlideId[];
} {
  const rhythm = analyzeRhythm(input.days, input.expectedDays);
  const evolution = analyzeEvolution(input.days, input.repos, input.year, input.expectedDays);
  const projects = analyzeProjects({
    repos: input.repos,
    year: input.year,
    asOf: input.asOf,
    commitWeights: input.commitWeights,
    truncated: input.reposTruncated,
    attributePushes:
      input.total > 0 || (input.commitWeights ?? []).some((item) => item.commits > 0),
  });
  const collaboration = analyzeCollaboration({
    login: input.login,
    collaboration: input.collaboration,
    externalHits: input.externalHits,
  });
  const yoy = analyzeYoy({
    year: input.year,
    currentDays: input.days,
    previousDays: input.previousDays,
    previousTotal: input.previousTotal,
    repos: input.repos,
    asOf: input.asOf,
  });
  const fingerprint = buildFingerprint({
    days: input.days,
    weeks: rhythm.weeks,
    languages: input.languages,
    repos: input.repos,
    year: input.year,
    rhythm,
    evolution,
    projects,
    collaboration,
    pullRequests: input.collaboration.pullRequests,
    reviews: input.collaboration.reviews,
    total: input.total,
  });

  const draft: IntelligenceReport = {
    rhythm,
    evolution,
    projects,
    collaboration,
    yoy,
    fingerprint,
    insights: [],
    surprising: null,
  };
  const insights = collectInsights(draft, input.total);
  const report: IntelligenceReport = {
    ...draft,
    insights,
    surprising: insights[0] ?? null,
  };

  const achievements = hiddenAchievements({
    year: input.year,
    total: input.total,
    repos: input.repos,
    rhythm,
    evolution,
    collaboration,
  });
  const newRepos = input.repos.filter(
    (repo) => !repo.fork && repo.createdAt.startsWith(String(input.year)),
  ).length;
  const archetype = archetypeFromFingerprint({
    fingerprint,
    rhythm,
    projects,
    total: input.total,
    newRepos,
  });

  const emptyYear = input.total === 0 && newRepos === 0;
  const slides = selectStorySlides({
    emptyYear,
    total: input.total,
    insights,
    hasLanguages: input.languages.length > 0,
    hasGalaxy: projects.galaxy.length >= 3,
    hasConstellation: Boolean(collaboration.constellation),
    hasAchievements: achievements.length > 0,
    hasYoy: yoy.available,
    hasChangePoint: Boolean(evolution.changePoint),
  });

  return { report, archetype, achievements, slides };
}
