import type { Archetype } from "@/lib/types";
import { dominantAxes } from "./fingerprint";
import type { Fingerprint, ProjectReport, RhythmReport } from "./types";

const AXIS_LABEL: Record<string, string> = {
  consistency: "Consistency",
  intensity: "Intensity",
  diversity: "Diversity",
  collaboration: "Collaboration",
  persistence: "Persistence",
  exploration: "Exploration",
  focus: "Focus",
  momentum: "Momentum",
};

export function archetypeFromFingerprint(input: {
  fingerprint: Fingerprint;
  rhythm: RhythmReport;
  projects: ProjectReport;
  total: number;
  newRepos: number;
}): Archetype {
  const { fingerprint, rhythm, projects } = input;
  const axes = fingerprint.axes;
  const top = dominantAxes(fingerprint);

  const signals = top.map((axis) => ({
    label: AXIS_LABEL[axis],
    value: String(axes[axis]),
  }));

  if (input.total === 0 && input.newRepos === 0) {
    return {
      id: "quiet-year",
      title: "Quiet Year",
      tagline: "The calendar stayed still.",
      rationale: "No public contributions or new original repositories were found for this year.",
      signals: [{ label: "Public contributions", value: "0" }],
    };
  }

  if (rhythm.pattern === "burst" && (rhythm.topWeekShare ?? 0) >= 0.5) {
    return {
      id: "burst-sprinter",
      title: "Burst Sprinter",
      tagline: "A few weeks carried the year.",
      rationale: rhythm.evidence?.observation ?? "Weekly contributions were highly concentrated.",
      signals: [
        { label: "Top 6 weeks", value: `${Math.round((rhythm.topWeekShare ?? 0) * 100)}%` },
        ...signals,
      ],
    };
  }

  if (projects.classification === "flagship" && axes.focus >= 55) {
    return {
      id: "flagship-focuser",
      title: "Flagship Focuser",
      tagline: "One repository held the center of the year.",
      rationale: projects.evidence?.observation ?? "Commit concentration cleared the flagship threshold.",
      signals,
    };
  }

  if (axes.collaboration >= 60 && axes.collaboration >= axes.consistency) {
    return {
      id: "open-source-bridge",
      title: "Open Source Bridge",
      tagline: "The work crossed into other people's repositories.",
      rationale: fingerprint.evidence.collaboration,
      signals,
    };
  }

  if (projects.classification === "serial-launcher" || axes.exploration >= 70) {
    return {
      id: "serial-launcher",
      title: "Serial Launcher",
      tagline: "New repositories kept appearing.",
      rationale: fingerprint.evidence.exploration,
      signals,
    };
  }

  if (projects.classification === "revisit") {
    return {
      id: "revisit-builder",
      title: "Revisit Builder",
      tagline: "Older repositories came back into the year.",
      rationale: projects.evidence?.observation ?? "Repositories at least two years old were pushed again.",
      signals,
    };
  }

  if (rhythm.pattern === "steady" && axes.consistency >= 60) {
    return {
      id: "steady-craft",
      title: "Steady Craft",
      tagline: "The weeks stayed close to one another.",
      rationale: rhythm.evidence?.observation ?? "Weekly volume was relatively even.",
      signals,
    };
  }

  if (rhythm.pattern === "periodic") {
    return {
      id: "periodic-builder",
      title: "Periodic Builder",
      tagline: "The year moved in stretches, then pauses.",
      rationale: rhythm.evidence?.interpretation ?? "Active and quiet stretches alternated.",
      signals,
    };
  }

  if (axes.momentum >= 70) {
    return {
      id: "late-surge",
      title: "Late Surge",
      tagline: "The second half ran ahead of the first.",
      rationale: fingerprint.evidence.momentum,
      signals,
    };
  }

  if (axes.diversity >= 70) {
    return {
      id: "wide-palette",
      title: "Wide Palette",
      tagline: "The repository languages were spread out.",
      rationale: fingerprint.evidence.diversity,
      signals,
    };
  }

  return {
    id: "measured-builder",
    title: "Measured Builder",
    tagline: "No single axis dominated the fingerprint.",
    rationale: `Strongest axes: ${top.map((axis) => AXIS_LABEL[axis]).join(" and ")}.`,
    signals,
  };
}
