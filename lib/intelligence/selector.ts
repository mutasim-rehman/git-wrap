import type { SlideId } from "@/lib/types";
import type { Insight, InsightDimension, IntelligenceReport } from "./types";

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

function candidate(
  partial: Omit<Insight, "score" | "statisticalStrength"> & { statisticalStrength?: number },
): Insight | null {
  if (partial.confidence === "low" && partial.dataCoverage < 0.8) return null;
  if (partial.sampleSize < 3 || partial.dataCoverage < 0.5) return null;
  const statisticalStrength =
    partial.statisticalStrength ??
    (partial.confidence === "high" ? 0.9 : partial.confidence === "medium" ? 0.65 : 0.35);
  const insight = { ...partial, statisticalStrength, score: 0 };
  insight.score = scoreInsight(insight);
  if (insight.score < 0.45) return null;
  return insight;
}

export function collectInsights(report: IntelligenceReport, total: number): Insight[] {
  const found: Insight[] = [];
  const push = (insight: Insight | null) => {
    if (insight) found.push(insight);
  };

  const rhythm = report.rhythm;
  if (rhythm.evidence && rhythm.pattern && rhythm.topWeekShare != null) {
    push(
      candidate({
        id: "rhythm-pattern",
        dimension: "rhythm",
        title: "Weekly rhythm",
        headline:
          rhythm.pattern === "burst"
            ? `${Math.round(rhythm.topWeekShare * 100)}% of the year landed in just 6 peak weeks.`
            : rhythm.pattern === "steady"
              ? "Weekly contribution counts stayed relatively even."
              : rhythm.pattern === "periodic"
                ? "The year moved in active stretches separated by quieter weeks."
                : "The weekly pattern did not collapse into one rhythm.",
        ...rhythm.evidence,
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
        headline: `Your peak week was ${rhythm.peakWeekMultiple}× your median active week.`,
        ...rhythm.evidence,
        novelty: 0.8,
        personalRelevance: 0.75,
        uniqueness: 0.55,
        storytellingPotential: 0.8,
      }),
    );
  }

  if (rhythm.comeback && rhythm.evidence) {
    push(
      candidate({
        id: "comeback",
        dimension: "rhythm",
        title: "Comeback",
        headline: `After ${rhythm.comeback.quietDays} quiet days, the next week recorded ${rhythm.comeback.reboundCount} contributions.`,
        ...rhythm.evidence,
        novelty: 0.9,
        personalRelevance: 0.85,
        uniqueness: 0.8,
        storytellingPotential: 0.9,
      }),
    );
  }

  const evolution = report.evolution;
  if (evolution.changePoint && evolution.evidence) {
    const point = evolution.changePoint;
    push(
      candidate({
        id: "change-point",
        dimension: "evolution",
        title: "Pace shift",
        headline: `Weekly average moved from ${point.beforeMean} to ${point.afterMean} at the week of ${point.date}.`,
        ...evolution.evidence,
        novelty: 0.92,
        personalRelevance: 0.88,
        uniqueness: 0.85,
        storytellingPotential: 0.95,
      }),
    );
  }

  if (evolution.momentum && evolution.evidence) {
    push(
      candidate({
        id: "momentum",
        dimension: "evolution",
        title: "Half-year momentum",
        headline: `Second-half contributions were ${evolution.momentum.ratio}× the first half.`,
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
    push(
      candidate({
        id: "project-dna",
        dimension: "projects",
        title: "Project DNA",
        headline: projects.evidence.interpretation,
        ...projects.evidence,
        novelty: 0.72,
        personalRelevance: 0.8,
        uniqueness: 0.7,
        storytellingPotential: 0.75,
      }),
    );
  }

  const collab = report.collaboration;
  if (collab.constellation && collab.evidence) {
    push(
      candidate({
        id: "constellation",
        dimension: "collaboration",
        title: "External repositories",
        headline: `${collab.externalRepos.length} external repositories remained after bot filtering.`,
        ...collab.evidence,
        novelty: 0.78,
        personalRelevance: 0.8,
        uniqueness: 0.75,
        storytellingPotential: 0.8,
      }),
    );
  }

  if (report.yoy.available && report.yoy.evidence) {
    const contributions = report.yoy.deltas.find((delta) => delta.metric === "Contributions");
    if (contributions && Math.abs(contributions.delta) >= 10) {
      const direction = contributions.delta > 0 ? "up" : "down";
      push(
        candidate({
          id: "yoy",
          dimension: "yoy",
          title: "Year over year",
          headline: `Contributions were ${direction} ${Math.abs(contributions.delta)} from ${report.yoy.previousYear}.`,
          ...report.yoy.evidence,
          novelty: 0.74,
          personalRelevance: 0.82,
          uniqueness: 0.65,
          storytellingPotential: 0.78,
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
