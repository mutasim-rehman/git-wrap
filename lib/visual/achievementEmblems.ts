/** Individually designed SVG path sets for each achievement id. */

export type EmblemPaths = {
  viewBox: string;
  /** Circular patch by default; hex for outlier / special awards. */
  shape?: "circle" | "hex";
  paths: { d: string; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number }[];
  rings?: { cx: number; cy: number; r: number; stroke: string; strokeWidth: number; opacity?: number }[];
};

const palette = {
  acid: "#d6ff3f",
  vermilion: "#ff4a2a",
  cobalt: "#2457ff",
  bone: "#f3eee4",
  ink: "#0c0b09",
  gold: "#e8c547",
};

export function achievementEmblem(id: string): EmblemPaths {
  switch (id) {
    case "phoenix-comeback":
      return {
        viewBox: "0 0 96 96",
        rings: [{ cx: 48, cy: 48, r: 42, stroke: palette.vermilion, strokeWidth: 3, opacity: 0.5 }],
        paths: [
          { d: "M48 18c8 10 18 16 22 28-10-4-18-2-22 6-4-8-12-10-22-6 4-12 14-18 22-28z", fill: palette.vermilion },
          { d: "M48 46c6 4 10 12 10 20H38c0-8 4-16 10-20z", fill: palette.gold, opacity: 0.9 },
          { d: "M40 72h16l-3 8H43z", fill: palette.bone, opacity: 0.8 },
        ],
      };
    case "outlier-week":
      return {
        viewBox: "0 0 96 96",
        shape: "hex",
        paths: [
          { d: "M22 68 L38 46 L48 56 L60 28 L76 68 Z", fill: palette.ink, stroke: palette.acid, strokeWidth: 2.2 },
          { d: "M60 28 L60 16 L72 26 Z", fill: palette.acid },
          { d: "M30 72 h36", stroke: palette.gold, strokeWidth: 2, fill: "none" },
        ],
      };
    case "time-traveler":
      return {
        viewBox: "0 0 96 96",
        rings: [
          { cx: 48, cy: 48, r: 38, stroke: palette.cobalt, strokeWidth: 3 },
          { cx: 48, cy: 48, r: 28, stroke: palette.bone, strokeWidth: 1.5, opacity: 0.5 },
        ],
        paths: [
          { d: "M48 22v26l16 10", fill: "none", stroke: palette.acid, strokeWidth: 3 },
          { d: "M48 14a4 4 0 1 1 0 8a4 4 0 1 1 0-8z", fill: palette.acid },
        ],
      };
    case "weekend-architect":
      return {
        viewBox: "0 0 96 96",
        rings: [{ cx: 48, cy: 48, r: 40, stroke: palette.cobalt, strokeWidth: 2 }],
        paths: [
          { d: "M24 58h48v16H24z", fill: palette.cobalt, opacity: 0.85 },
          { d: "M30 58V40l18-14 18 14v18", fill: "none", stroke: palette.acid, strokeWidth: 3 },
          { d: "M44 66h8v8h-8z", fill: palette.acid },
        ],
      };
    case "polyglot-shift":
      return {
        viewBox: "0 0 96 96",
        rings: [{ cx: 48, cy: 48, r: 41, stroke: palette.acid, strokeWidth: 2 }],
        paths: [
          { d: "M28 32h18v18H28z", fill: palette.vermilion },
          { d: "M50 32h18v18H50z", fill: palette.cobalt },
          { d: "M28 54h18v18H28z", fill: palette.acid },
          { d: "M50 54h18v18H50z", fill: palette.gold },
        ],
      };
    case "open-source-bridge":
      return {
        viewBox: "0 0 96 96",
        rings: [{ cx: 48, cy: 48, r: 40, stroke: palette.acid, strokeWidth: 2.5 }],
        paths: [
          { d: "M18 48c10-18 50-18 60 0", fill: "none", stroke: palette.cobalt, strokeWidth: 4 },
          { d: "M18 52c10 16 50 16 60 0", fill: "none", stroke: palette.acid, strokeWidth: 3 },
          { d: "M30 48a6 6 0 1 1 0.1 0", fill: palette.bone },
          { d: "M66 48a6 6 0 1 1 0.1 0", fill: palette.bone },
        ],
      };
    default:
      return {
        viewBox: "0 0 96 96",
        rings: [{ cx: 48, cy: 48, r: 40, stroke: palette.bone, strokeWidth: 2, opacity: 0.5 }],
        paths: [{ d: "M48 22l10 20 22 2-16 14 5 22-21-12-21 12 5-22-16-14 22-2z", fill: palette.acid }],
      };
  }
}
