import type { SlideId } from "@/lib/types";
import type {
  ArchetypeTheme,
  HeroMetric,
  Insight,
  InsightDimension,
  IntelligenceReport,
  StoryEvidence,
} from "./types";

export function scoreInsight(insight: Omit<Insight, "score">): number {
  return (
    insight.novelty * 0.22 +
    insight.personalRelevance * 0.18 +
    insight.statisticalStrength * 0.22 +
    insight.dataCoverage * 0.14 +
    insight.uniqueness * 0.12 +
    insight.storytellingPotential * 0.12
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shortDate(iso: string): string {
  const month = Number(iso.slice(5, 7));
  const day = Number(iso.slice(8, 10));
  if (!month || !day) return iso.slice(0, 10);
  return `${MONTHS[month - 1]} ${day}`;
}

function signedPercent(value: number | null | undefined): string | null {
  if (value == null || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  return `${rounded > 0 ? "+" : ""}${rounded}%`;
}

function story(input: {
  summary: string;
  method: string;
  sampleSize: number;
  dataCoverage: number;
  pValue?: number | null;
  effectSize?: number | null;
  effectLabel?: string | null;
  before?: number | null;
  after?: number | null;
  beforeSeries?: number[];
  afterSeries?: number[];
}): StoryEvidence {
  return {
    summary: input.summary,
    method: input.method,
    sampleSize: input.sampleSize,
    dataCoverage: input.dataCoverage,
    pValue: input.pValue ?? null,
    effectSize: input.effectSize ?? null,
    effectLabel: input.effectLabel ?? null,
    before: input.before ?? null,
    after: input.after ?? null,
    beforeSeries: input.beforeSeries,
    afterSeries: input.afterSeries,
  };
}

function candidate(
  partial: Omit<Insight, "score" | "statisticalStrength" | "headline"> & {
    statisticalStrength?: number;
    headline?: string;
  },
): Insight | null {
  if (partial.confidence === "low" && partial.dataCoverage < 0.8) return null;
  if (partial.sampleSize < 3 || partial.dataCoverage < 0.5) return null;
  const statisticalStrength =
    partial.statisticalStrength ??
    (partial.confidence === "high" ? 0.9 : partial.confidence === "medium" ? 0.65 : 0.35);
  const insight: Insight = {
    ...partial,
    headline: partial.headline ?? partial.discovery,
    statisticalStrength,
    score: 0,
  };
  insight.score = scoreInsight(insight);
  if (insight.score < 0.45) return null;
  return insight;
}

function hero(value: string, unit: string, label: string): HeroMetric {
  return { value, unit, label };
}

export function collectInsights(report: IntelligenceReport, total: number): Insight[] {
  const found: Insight[] = [];
  const push = (insight: Insight | null) => {
    if (insight) found.push(insight);
  };

  const rhythm = report.rhythm;
  if (rhythm.evidence && rhythm.pattern && rhythm.topWeekShare != null) {
    const burst = rhythm.pattern === "burst";
    const discovery = burst
      ? `${Math.round(rhythm.topWeekShare * 100)}% of the year landed in just 6 peak weeks.`
      : rhythm.pattern === "steady"
        ? "Weekly contribution counts stayed close to your own median week."
        : rhythm.pattern === "periodic"
          ? "The year moved in active stretches separated by quieter weeks."
          : "The weekly pattern did not collapse into one rhythm.";
    push(
      candidate({
        id: "rhythm-pattern",
        dimension: "rhythm",
        title: "Weekly rhythm",
        discovery,
        whyItMatters:
          rhythm.pattern === "steady"
            ? "The weeks resemble each other, so a single busy week is not what carried the year."
            : rhythm.pattern === "burst"
              ? "Most of the verified work is concentrated, which is a different year from a steady cadence with the same total."
              : "The shape of the weeks is part of the story, not only the yearly total.",
        evidence: story({
          summary: rhythm.evidence.observation,
          method: rhythm.evidence.method,
          sampleSize: rhythm.evidence.sampleSize,
          dataCoverage: rhythm.evidence.dataCoverage,
        }),
        heroMetric: hero(
          burst ? `${Math.round(rhythm.topWeekShare * 100)}%` : rhythm.pattern,
          burst ? "of the year" : "rhythm",
          "Weekly rhythm",
        ),
        archetypeTheme: burst ? "burst" : rhythm.pattern === "steady" ? "steady-cadence" : "personal-rhythm",
        ...rhythm.evidence,
        observation: rhythm.evidence.observation,
        interpretation: rhythm.evidence.interpretation,
        novelty: rhythm.pattern === "mixed" ? 0.4 : 0.75,
        personalRelevance: 0.8,
        dataCoverage: rhythm.evidence.dataCoverage,
        uniqueness: 0.7,
        storytellingPotential: 0.85,
      }),
    );
  }

  if (rhythm.peakWeekMultiple != null && rhythm.peakWeekMultiple >= 2.5 && rhythm.evidence) {
    push(
      candidate({
        id: "peak-week",
        dimension: "rhythm",
        title: "Peak week",
        discovery: `Your peak week was ${rhythm.peakWeekMultiple}× your own median active week.`,
        whyItMatters:
          "The comparison is against your median active week, so the spike is unusual for you rather than just a large number.",
        evidence: story({
          summary: rhythm.evidence.observation,
          method: rhythm.evidence.method,
          sampleSize: rhythm.evidence.sampleSize,
          dataCoverage: rhythm.evidence.dataCoverage,
          before: null,
          after: rhythm.peakWeekMultiple,
        }),
        heroMetric: hero(`${rhythm.peakWeekMultiple}×`, "median active week", "Peak week"),
        archetypeTheme: "burst",
        ...rhythm.evidence,
        novelty: 0.8,
        personalRelevance: 0.75,
        uniqueness: 0.55,
        storytellingPotential: 0.8,
      }),
    );
  }

  if (rhythm.comeback && rhythm.evidence && (rhythm.topWeekShare ?? 0) < 0.5) {
    const comeback = rhythm.comeback;
    push(
      candidate({
        id: "comeback",
        dimension: "rhythm",
        title: "Comeback",
        discovery: `${comeback.quietDays} quiet days, then ${comeback.reboundCount} contributions in the next week.`,
        whyItMatters: `The quiet stretch ran from ${shortDate(comeback.quietStart)} to ${shortDate(comeback.quietEnd)}, and the rebound cleared your own median active week.`,
        evidence: story({
          summary: `${comeback.quietDays} days at zero contributions, followed by ${comeback.reboundCount} from ${comeback.reboundStart}.`,
          method: rhythm.evidence.method,
          sampleSize: rhythm.evidence.sampleSize,
          dataCoverage: rhythm.evidence.dataCoverage,
          before: 0,
          after: comeback.reboundCount,
        }),
        heroMetric: hero(String(comeback.quietDays), "quiet days", "Comeback"),
        archetypeTheme: "comeback",
        ...rhythm.evidence,
        novelty: 0.9,
        personalRelevance: 0.85,
        uniqueness: 0.8,
        storytellingPotential: 0.9,
      }),
    );
  }

  if (
    rhythm.baselineAnomaly &&
    rhythm.evidence &&
    Math.abs(rhythm.baselineAnomaly.liftPercent) >= 50 &&
    !((rhythm.topWeekShare ?? 0) >= 0.5 && rhythm.baselineAnomaly.liftPercent < 0)
  ) {
    const anomaly = rhythm.baselineAnomaly;
    const signed = signedPercent(anomaly.liftPercent) ?? "0%";
    push(
      candidate({
        id: "personal-baseline",
        dimension: "rhythm",
        title: "Personal baseline",
        discovery: `${anomaly.label} runs ${signed} versus your own daily baseline.`,
        whyItMatters: `Your daily baseline is ${anomaly.baseline} contributions. ${anomaly.label} averages ${anomaly.mean} across ${anomaly.samples} days, which is a deviation from your year rather than a generic weekday claim.`,
        evidence: story({
          summary: `${anomaly.label} mean ${anomaly.mean} versus personal baseline ${anomaly.baseline} (${signed}), Mann–Whitney p ${anomaly.pValue?.toFixed(3) ?? "n/a"}, n=${anomaly.samples}.`,
          method:
            "Each weekday and month is compared with the rest of this developer's days using a Mann–Whitney U test. The lift is (group mean − overall daily mean) / overall daily mean. A deviation is reported only when |lift| is at least 40% and p ≤ 0.05.",
          sampleSize: anomaly.samples,
          dataCoverage: rhythm.evidence.dataCoverage,
          pValue: anomaly.pValue,
          effectSize: anomaly.liftPercent / 100,
          effectLabel: "lift vs personal daily mean",
          before: anomaly.baseline,
          after: anomaly.mean,
        }),
        heroMetric: hero(signed, `on ${anomaly.label}`, "Personal rhythm"),
        archetypeTheme: "personal-rhythm",
        ...rhythm.evidence,
        observation: `${anomaly.label} averages ${anomaly.mean} against a personal daily baseline of ${anomaly.baseline}.`,
        interpretation: `This ${anomaly.kind} stands apart from the rest of the year on a rank test, not because of a generic calendar stereotype.`,
        novelty: 0.84,
        personalRelevance: 0.9,
        statisticalStrength: anomaly.pValue != null && anomaly.pValue <= 0.01 ? 0.9 : 0.7,
        uniqueness: 0.8,
        storytellingPotential: 0.86,
      }),
    );
  }

  const evolution = report.evolution;
  if (evolution.changePoint && evolution.evidence) {
    const point = evolution.changePoint;
    const signed = signedPercent(point.percentLift);
    const discovery = signed
      ? `${signed} weekly pace shift starting ${shortDate(point.date)}`
      : `Weekly pace moved from ${point.beforeMean} to ${point.afterMean} starting ${shortDate(point.date)}`;
    push(
      candidate({
        id: "change-point",
        dimension: "evolution",
        title: "Pace shift",
        discovery,
        whyItMatters: `Before that week the average was ${point.beforeMean} contributions. After it, ${point.afterMean}. The shift is measured against your own earlier weeks, and it cleared a rank test plus a permutation check so a single noisy spike is not enough.`,
        evidence: story({
          summary: `${point.beforeWeeks} weeks at ${point.beforeMean}/week, then ${point.afterWeeks} weeks at ${point.afterMean}/week. Rank-biserial ${point.rankBiserial}, Mann–Whitney p ${point.mannWhitneyP.toFixed(4)}, permutation p ${point.permutationP.toFixed(4)}.`,
          method: evolution.evidence.method,
          sampleSize: point.beforeWeeks + point.afterWeeks,
          dataCoverage: evolution.evidence.dataCoverage,
          pValue: point.permutationP,
          effectSize: point.rankBiserial,
          effectLabel: "rank-biserial",
          before: point.beforeMean,
          after: point.afterMean,
          beforeSeries: point.beforeSeries,
          afterSeries: point.afterSeries,
        }),
        heroMetric: hero(signed ?? String(point.afterMean), signed ? "weekly pace" : "contributions / week", "Pace shift"),
        archetypeTheme: "pace-shift",
        ...evolution.evidence,
        observation: discovery,
        interpretation: `Weekly mean ${point.beforeMean} → ${point.afterMean}. GitWrap does not infer a cause.`,
        novelty: 0.95,
        personalRelevance: 0.92,
        statisticalStrength: Math.max(0.7, Math.min(0.99, 1 - point.permutationP)),
        dataCoverage: evolution.evidence.dataCoverage,
        uniqueness: 0.9,
        storytellingPotential: 0.98,
      }),
    );
  }

  if (evolution.momentum && evolution.evidence) {
    const momentum = evolution.momentum;
    push(
      candidate({
        id: "momentum",
        dimension: "evolution",
        title: "Half-year momentum",
        discovery: `Second-half daily pace was ${momentum.rateRatio}× the first half.`,
        whyItMatters: `The ratio uses contributions per observed day (${momentum.h2Daily} vs ${momentum.h1Daily}) so a shorter second half is not punished for having fewer calendar days. Totals were ${momentum.h2} and ${momentum.h1}.`,
        evidence: story({
          summary: `H1 ${momentum.h1} contributions over ${momentum.h1Days} days (${momentum.h1Daily}/day). H2 ${momentum.h2} over ${momentum.h2Days} days (${momentum.h2Daily}/day). Daily rate ratio ${momentum.rateRatio}. Total ratio ${momentum.ratio}.`,
          method: evolution.evidence.method,
          sampleSize: momentum.h1Days + momentum.h2Days,
          dataCoverage: evolution.evidence.dataCoverage,
          before: momentum.h1Daily,
          after: momentum.h2Daily,
          effectSize: momentum.rateRatio,
          effectLabel: "daily rate ratio",
        }),
        heroMetric: hero(`${momentum.rateRatio}×`, "second-half daily pace", "Momentum"),
        archetypeTheme: "momentum",
        ...evolution.evidence,
        novelty: 0.7,
        personalRelevance: 0.7,
        uniqueness: 0.6,
        storytellingPotential: 0.7,
      }),
    );
  }

  const projects = report.projects;
  if (projects.evidence && projects.classification && projects.classification !== "mixed") {
    const life = projects.lifecycle;
    const mix = projects.workMix;
    let discovery = projects.evidence.interpretation;
    let why = projects.evidence.observation;
    let theme: ArchetypeTheme = "maintainer";
    let heroMetric = hero(projects.classification, "project pattern", "Project DNA");
    if (life.revivals.length >= 2) {
      const longest = Math.max(...life.revivals.map((item) => item.dormantDays));
      discovery = `${life.revivals.length} repositories returned after ${longest}+ quiet days.`;
      why = "A revival counts only when a previous push timestamp shows a gap of at least 180 days. An old repository that was simply pushed again is not called a comeback.";
      theme = "revival";
      heroMetric = hero(String(life.revivals.length), "verified revivals", "Revivals");
    } else if (mix.flagshipShare != null && mix.flagshipShare >= 0.55) {
      discovery = `${Math.round(mix.flagshipShare * 100)}% of counted commits landed in one repository.`;
      why = `The effective number of repositories is exp(H) = ${mix.effectiveRepos?.toFixed(2)}. That is concentration of work, not a star-count ranking.`;
      theme = "flagship";
      heroMetric = hero(`${Math.round(mix.flagshipShare * 100)}%`, "of commits", "Flagship share");
    } else if (mix.effectiveRepos != null && mix.effectiveRepos >= 4 && (mix.switchingIndex ?? 0) >= 0.6) {
      discovery = `Work was spread across about ${mix.effectiveRepos.toFixed(1)} effective repositories.`;
      why = "Effective repositories are exp(Shannon entropy) of commit weights. A high number means the year was fragmented across projects rather than anchored to one.";
      theme = "fragmented";
      heroMetric = hero(mix.effectiveRepos.toFixed(1), "effective repositories", "Context switching");
    } else if (life.commitmentRatio != null && life.eligibleLaunches >= 3) {
      discovery = `${Math.round(life.commitmentRatio * 100)}% of eligible new repositories stayed active past 30 days.`;
      why = `${life.rightCensoredLaunches} launches were right-censored because they were created less than 30 days before the cutoff and were excluded. ${life.shortLived.length} repositories were short-lived only after at least 90 days of observation, so a late-year launch is not called abandoned.`;
      theme = projects.classification === "serial-launcher" ? "serial-launch" : "commitment";
      heroMetric = hero(`${Math.round(life.commitmentRatio * 100)}%`, "still active after 30 days", "Commitment");
    } else if (projects.classification === "serial-launcher") {
      discovery = `${life.eligibleLaunches + life.rightCensoredLaunches} original repositories were created this year.`;
      why = `${life.rightCensoredLaunches} of them are right-censored: they have not been observable long enough to call them short-lived.`;
      theme = "serial-launch";
      heroMetric = hero(String(life.eligibleLaunches + life.rightCensoredLaunches), "new repositories", "Launches");
    }

    push(
      candidate({
        id: "project-dna",
        dimension: "projects",
        title: "Project DNA",
        discovery,
        whyItMatters: why,
        evidence: story({
          summary: projects.evidence.observation,
          method: projects.evidence.method,
          sampleSize: projects.evidence.sampleSize,
          dataCoverage: projects.evidence.dataCoverage,
          before: life.eligibleLaunches,
          after: life.sustainedLaunches,
          effectSize: mix.flagshipShare,
          effectLabel: mix.flagshipShare == null ? null : "flagship commit share",
        }),
        heroMetric,
        archetypeTheme: theme,
        ...projects.evidence,
        observation: projects.evidence.observation,
        interpretation: why,
        novelty: 0.78,
        personalRelevance: 0.84,
        uniqueness: 0.74,
        storytellingPotential: 0.8,
      }),
    );
  }

  const collab = report.collaboration;
  if (collab.constellation && collab.evidence) {
    const owners = collab.externalOrgs
      .slice(0, 3)
      .map((org) => org.name)
      .join(", ");
    push(
      candidate({
        id: "constellation",
        dimension: "collaboration",
        title: "External repositories",
        discovery: `${collab.externalRepos.length} external repositories remained after bot filtering.`,
        whyItMatters: owners
          ? `The verified owners include ${owners}. Bot accounts are removed, so this is not a decoration of automated noise.`
          : "Bot accounts are removed before a repository is counted as collaboration.",
        evidence: story({
          summary: collab.evidence.observation,
          method: collab.evidence.method,
          sampleSize: collab.evidence.sampleSize,
          dataCoverage: collab.evidence.dataCoverage,
          after: collab.externalRepos.length,
        }),
        heroMetric: hero(String(collab.externalRepos.length), "external repositories", "Collaboration"),
        archetypeTheme: "constellation",
        ...collab.evidence,
        novelty: 0.78,
        personalRelevance: 0.8,
        uniqueness: 0.75,
        storytellingPotential: 0.8,
      }),
    );
  }

  if (report.yoy.available && report.yoy.evidence && report.yoy.comparison === "aligned-window") {
    const contributions = report.yoy.deltas.find((item) => item.metric === "Contributions");
    if (contributions && Math.abs(contributions.delta) >= 10) {
      const signed = signedPercent(contributions.percent);
      const window = report.yoy.window;
      push(
        candidate({
          id: "yoy",
          dimension: "yoy",
          title: "Year over year",
          discovery: signed
            ? `${signed} contributions versus the same ${shortDate(window?.currentFrom ?? "")}–${shortDate(window?.currentTo ?? "")} window of ${report.yoy.previousYear}`
            : `Contributions moved by ${contributions.delta} versus the matched ${report.yoy.previousYear} window.`,
          whyItMatters: `The prior year is cut to ${window?.previousFrom} through ${window?.previousTo}, the same month-and-day span as this year. A full prior year is not compared with a year still in progress.`,
          evidence: story({
            summary: `${contributions.previous} contributions in the ${report.yoy.previousYear} window, ${contributions.current} in the ${window?.currentFrom}–${window?.currentTo} window. ${window?.note ?? ""}`,
            method: report.yoy.evidence.method,
            sampleSize: report.yoy.evidence.sampleSize,
            dataCoverage: report.yoy.evidence.dataCoverage,
            before: contributions.previous,
            after: contributions.current,
            effectSize: contributions.percent,
            effectLabel: "percent change vs matched window",
          }),
          heroMetric: hero(signed ?? String(contributions.delta), "vs matched prior window", "Year over year"),
          archetypeTheme: "yoy",
          ...report.yoy.evidence,
          novelty: 0.8,
          personalRelevance: 0.86,
          uniqueness: 0.7,
          storytellingPotential: 0.84,
        }),
      );
    }
  }

  found.sort((a, b) => b.score - a.score);

  const seen = new Set<InsightDimension>();
  const unique: Insight[] = [];
  for (const insight of found) {
    if (seen.has(insight.dimension) && insight.dimension !== "rhythm") continue;
    if (insight.dimension === "rhythm" && unique.filter((item) => item.dimension === "rhythm").length >= 2) {
      continue;
    }
    seen.add(insight.dimension);
    unique.push(insight);
  }

  if (total < 40) {
    return unique.filter((insight) => insight.confidence !== "low").slice(0, 2);
  }
  return unique;
}

export function selectStorySlides(input: {
  emptyYear: boolean;
  total: number | null;
  insights: Insight[];
  hasLanguages: boolean;
  hasGalaxy: boolean;
  hasConstellation: boolean;
  hasAchievements: boolean;
  hasYoy: boolean;
  hasChangePoint: boolean;
}): SlideId[] {
  if (input.emptyYear) return ["opening", "empty", "finale"];

  const total = input.total ?? 0;
  const slides: SlideId[] = ["opening"];
  if (input.total != null) slides.push("activity");

  const low = total > 0 && total < 40;
  if (low) {
    if (input.insights[0]) slides.push("insight");
    slides.push("fingerprint", "finale");
    return slides;
  }

  if (total >= 40) slides.push("waveform");
  if (input.hasChangePoint || input.hasYoy) slides.push("evolution");
  if (input.hasLanguages) slides.push("languages");
  if (input.hasGalaxy) slides.push("galaxy");
  if (input.hasConstellation) slides.push("constellation");
  slides.push("fingerprint");
  if (input.hasAchievements) slides.push("achievements");
  if (input.insights.length) slides.push("insight");

  const capped = slides.slice(0, 10);
  if (!capped.includes("fingerprint")) capped.push("fingerprint");
  capped.push("finale");
  return capped;
}
