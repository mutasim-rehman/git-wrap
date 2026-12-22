import type { ArchetypeTheme } from "@/lib/intelligence/types";

export type VisualMotif =
  | "diagonal-slash"
  | "concentric"
  | "burst-rays"
  | "bridge-arcs"
  | "palette-stripes"
  | "steady-bands"
  | "quiet-void"
  | "flagship-axis"
  | "launch-steps";

export type DesktopLayout = "split-left" | "split-right" | "poster-stack" | "band-hero";

export type ArchetypeVisual = {
  id: string;
  accent: string;
  secondary: string;
  desktopLayout: DesktopLayout;
  motif: VisualMotif;
  surface: string;
};

const THEMES: Record<string, ArchetypeVisual> = {
  "serial-launcher": {
    id: "serial-launcher",
    accent: "#d6ff3f",
    secondary: "#ff4a2a",
    desktopLayout: "split-left",
    motif: "launch-steps",
    surface: "bg-paper text-ink",
  },
  "flagship-focuser": {
    id: "flagship-focuser",
    accent: "#2457ff",
    secondary: "#d6ff3f",
    desktopLayout: "split-right",
    motif: "flagship-axis",
    surface: "bg-paper text-ink",
  },
  "burst-sprinter": {
    id: "burst-sprinter",
    accent: "#ff4a2a",
    secondary: "#d6ff3f",
    desktopLayout: "band-hero",
    motif: "burst-rays",
    surface: "bg-paper text-ink",
  },
  "open-source-bridge": {
    id: "open-source-bridge",
    accent: "#2457ff",
    secondary: "#d6ff3f",
    desktopLayout: "split-right",
    motif: "bridge-arcs",
    surface: "bg-paper text-ink",
  },
  "wide-palette": {
    id: "wide-palette",
    accent: "#ff4a2a",
    secondary: "#2457ff",
    desktopLayout: "poster-stack",
    motif: "palette-stripes",
    surface: "bg-paper text-ink",
  },
  "steady-craft": {
    id: "steady-craft",
    accent: "#d6ff3f",
    secondary: "#0c0b09",
    desktopLayout: "split-left",
    motif: "steady-bands",
    surface: "bg-paper text-ink",
  },
  "quiet-year": {
    id: "quiet-year",
    accent: "#9a9286",
    secondary: "#f3eee4",
    desktopLayout: "poster-stack",
    motif: "quiet-void",
    surface: "bg-paper text-ink",
  },
  "revisit-builder": {
    id: "revisit-builder",
    accent: "#ff4a2a",
    secondary: "#2457ff",
    desktopLayout: "split-right",
    motif: "concentric",
    surface: "bg-paper text-ink",
  },
  "periodic-builder": {
    id: "periodic-builder",
    accent: "#2457ff",
    secondary: "#d6ff3f",
    desktopLayout: "band-hero",
    motif: "steady-bands",
    surface: "bg-paper text-ink",
  },
  "late-surge": {
    id: "late-surge",
    accent: "#d6ff3f",
    secondary: "#ff4a2a",
    desktopLayout: "band-hero",
    motif: "burst-rays",
    surface: "bg-paper text-ink",
  },
  "measured-builder": {
    id: "measured-builder",
    accent: "#d6ff3f",
    secondary: "#2457ff",
    desktopLayout: "split-left",
    motif: "diagonal-slash",
    surface: "bg-paper text-ink",
  },
};

export function archetypeVisual(archetypeId: string): ArchetypeVisual {
  return THEMES[archetypeId] ?? THEMES["measured-builder"];
}

export function themeFromInsight(
  theme: ArchetypeTheme | undefined,
  archetypeId: string,
): ArchetypeVisual {
  const base = archetypeVisual(archetypeId);
  if (!theme) return base;
  switch (theme) {
    case "pace-shift":
      return {
        ...base,
        accent: "#d6ff3f",
        secondary: "#ff4a2a",
        motif: "diagonal-slash",
        desktopLayout: "band-hero",
      };
    case "burst":
      return {
        ...base,
        accent: "#ff4a2a",
        secondary: "#d6ff3f",
        motif: "burst-rays",
        desktopLayout: "band-hero",
      };
    case "flagship":
      return {
        ...base,
        accent: "#2457ff",
        secondary: "#d6ff3f",
        motif: "flagship-axis",
        desktopLayout: "split-right",
      };
    case "serial-launch":
      return {
        ...base,
        accent: "#d6ff3f",
        secondary: "#ff4a2a",
        motif: "launch-steps",
        desktopLayout: "split-left",
      };
    case "constellation":
      return {
        ...base,
        accent: "#d6ff3f",
        secondary: "#2457ff",
        motif: "bridge-arcs",
        desktopLayout: "split-right",
      };
    case "steady-cadence":
      return {
        ...base,
        accent: "#d6ff3f",
        secondary: "#f3eee4",
        motif: "steady-bands",
        desktopLayout: "split-left",
      };
    default:
      return base;
  }
}

export const INK = "#0c0b09";
export const BONE = "#f3eee4";
export const PAPER = "#e7dcc8";
export const ACID = "#d6ff3f";
export const VERMILION = "#ff4a2a";
export const COBALT = "#2457ff";
export const MUTED = "#9a9286";
