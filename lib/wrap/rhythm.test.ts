import { describe, expect, it } from "vitest";
import { computeRhythm } from "./rhythm";

describe("computeRhythm", () => {
  it("computes streaks, active days, and peak weekday from real daily counts", () => {
    const days = [
      { date: "2026-01-01", count: 1, level: 1 as const },
      { date: "2026-01-02", count: 2, level: 1 as const },
      { date: "2026-01-03", count: 0, level: 0 as const },
      { date: "2026-01-04", count: 4, level: 2 as const },
      { date: "2026-01-05", count: 3, level: 2 as const },
    ];
    const rhythm = computeRhythm(days);
    expect(rhythm?.longestStreak).toBe(2);
    expect(rhythm?.currentStreak).toBe(2);
    expect(rhythm?.activeDays).toBe(4);
    expect(rhythm?.busiestDay).toEqual({ date: "2026-01-04", count: 4 });
    expect(rhythm?.peakWeekday?.name).toBe("Sunday");
  });
});
