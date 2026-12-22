import type { Archetype } from "@/lib/types";
import { dominantAxes } from "./fingerprint";
import type { Fingerprint, ProjectReport, RhythmReport } from "./types";

const AXIS_LABEL: Record<string, string> = {
  cadence: "Cadence",
  intensity: "Intensity",
  breadth: "Breadth",
  collaboration: "Collaboration",
  longevity: "Longevity",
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

  // Near-zero years stay dignified Quiet Year — never invent pace/YoY narratives.
  if (input.total === 0 && input.newRepos === 0) {
    return {
      id: "quiet-year",
      title: "Quiet Year",
      tagline: "The calendar stayed still.",
      rationale: "No public contributions or new original repositories were found for this year.",
      signals: [{ label: "Public contributions", value: "0" }],
    };
  }
  if (input.total > 0 && input.total <= 3) {
    return {
      id: "quiet-year",
      title: "Quiet Year",
      tagline: "A few careful marks on the calendar.",
      rationale: `${input.total} verified public contribution${input.total === 1 ? "" : "s"} — still a year that counts, without inventing volume that was not there.`,
      signals: [{ label: "Public contributions", value: String(input.total) }],
    };
  }

  if (rhythm.pattern === "burst" && (rhythm.topWeekShare ?? 0) >= 0.5) {
    return {
      id: "burst-sprinter",
      title: "Burst Sprinter",
      tagline: "A few weeks carried the year.",
      rationale:
        rhythm.evidence?.observation ??
        "Most verified work concentrated into a handful of peak weeks rather than a steady cadence.",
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
      rationale:
        "Commit weight cleared the flagship gate — the year orbited a single repository instead of scattering across many.",
      signals,
    };
  }

  if (axes.collaboration >= 60 && axes.collaboration >= axes.cadence) {
    return {
      id: "open-source-bridge",
      title: "Open Source Bridge",
      tagline: "The work crossed into other people's repositories.",
      rationale:
        "External repositories, pull requests, and reviews outweigh a solitary personal cadence — the year bridged outward.",
      signals,
    };
  }

  if (projects.classification === "serial-launcher" || axes.exploration >= 70) {
    return {
      id: "serial-launcher",
      title: "Serial Launcher",
      tagline: "New repositories kept appearing.",
      rationale:
        "Exploration sits high: original repositories and new primary languages kept landing, so the year reads as a launch sequence.",
      signals,
    };
  }

  if (projects.classification === "revisit") {
    return {
      id: "revisit-builder",
      title: "Revisit Builder",
      tagline: "Older repositories came back into the year.",
      rationale:
        "Verified dormancy gaps of 180+ days precede pushes this year — older work returned, not merely continued.",
      signals,
    };
  }

  if (rhythm.pattern === "steady" && axes.cadence >= 60) {
    return {
      id: "steady-craft",
      title: "Steady Craft",
      tagline: "The weeks stayed close to one another.",
      rationale:
        "Weekly volume stayed relatively even across the observed calendar — a craft year, not a spike year.",
      signals,
    };
  }

  if (rhythm.pattern === "periodic") {
    return {
      id: "periodic-builder",
      title: "Periodic Builder",
      tagline: "The year moved in stretches, then pauses.",
      rationale: "Active stretches and quieter gaps alternate — a pulse, not a flat line or a single burst.",
      signals,
    };
  }

  if (axes.momentum >= 70) {
    return {
      id: "late-surge",
      title: "Late Surge",
      tagline: "The second half ran ahead of the first.",
      rationale:
        "Second-half daily pace outran the first half, so the year's weight landed late rather than early.",
      signals,
    };
  }

  if (axes.breadth >= 70) {
    return {
      id: "wide-palette",
      title: "Wide Palette",
      tagline: "The repository languages were spread out.",
      rationale:
        "Language entropy is high — original repositories did not collapse into a single primary language.",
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
