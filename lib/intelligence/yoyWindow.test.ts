import { describe, expect, it } from "vitest";
import { analyzeYoy, formatMatchedWindowLabel, formatWindowSpan } from "./yoy";
import type { ContributionDay, RepoSummary } from "@/lib/types";

function day(date: string, count = 1): ContributionDay {
  const level = (Math.min(4, Math.max(0, count)) as 0 | 1 | 2 | 3 | 4);
  return { date, count, level };
}

function fillThrough(year: number, through: string, count: number): ContributionDay[] {
  const days: ContributionDay[] = [];
  let cursor = `${year}-01-01`;
  while (cursor <= through) {
    days.push(day(cursor, count));
    const next = new Date(`${cursor}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    cursor = next.toISOString().slice(0, 10);
  }
  return days;
}

describe("matched YTD YoY window", () => {
  it("never compares an incomplete year against a full Dec 31 prior total", () => {
    const asOf = new Date("2026-12-22T15:00:00Z");
    const current = fillThrough(2026, "2026-12-22", 1);
    const previous = fillThrough(2025, "2025-12-31", 1);
    const report = analyzeYoy({
      year: 2026,
      currentDays: current,
      previousDays: previous,
      previousTotal: 9999,
      repos: [],
      asOf,
    });

    expect(report.available).toBe(true);
    expect(report.comparison).toBe("aligned-window");
    expect(report.window?.currentTo).toBe("2026-12-22");
    expect(report.window?.previousTo).toBe("2025-12-22");
    expect(report.window?.currentTo).not.toBe("2026-12-31");
    expect(report.window?.previousTo).not.toBe("2025-12-31");

    const contributions = report.deltas.find((item) => item.metric === "Contributions");
    // Matched YTD length — not the full prior year (365/366).
    expect(contributions?.previous).toBe(contributions?.current);
    expect(contributions?.previous).toBeLessThan(365);
    expect(contributions?.previous).not.toBe(9999);
    expect(report.window?.note).toContain("2025");
    expect(report.window?.note).toContain("2026");
    expect(report.window?.note).not.toMatch(/Jan 1–Dec 31/);
    expect(report.window?.note).not.toContain("2025-12-31");
  });

  it("never displays Jan 1–Dec 31 when the year is incomplete", () => {
    const asOf = new Date("2026-06-15T12:00:00Z");
    const report = analyzeYoy({
      year: 2026,
      currentDays: fillThrough(2026, "2026-06-15", 2),
      previousDays: fillThrough(2025, "2025-12-31", 3),
      previousTotal: 500,
      repos: [],
      asOf,
    });
    expect(report.window?.currentTo).toBe("2026-06-15");
    expect(report.window?.previousTo).toBe("2025-06-15");
    const label = formatMatchedWindowLabel(
      report.window!.currentFrom,
      report.window!.currentTo,
      2026,
      report.window!.previousFrom,
      report.window!.previousTo,
      2025,
    );
    expect(label).toBe("Jan 1–Jun 15, 2025 vs. Jan 1–Jun 15, 2026");
    expect(label).not.toContain("Dec 31");
    expect(report.window?.note).not.toMatch(/Dec 31/);
  });

  it("clamps leap-day mirrors onto Feb 28 in non-leap prior years", () => {
    // 2024 is leap; mirror into 2023.
    const asOf = new Date("2024-02-29T18:00:00Z");
    const report = analyzeYoy({
      year: 2024,
      currentDays: fillThrough(2024, "2024-02-29", 1),
      previousDays: fillThrough(2023, "2023-12-31", 1),
      previousTotal: null,
      repos: [],
      asOf,
    });
    expect(report.window?.currentTo).toBe("2024-02-29");
    expect(report.window?.previousTo).toBe("2023-02-28");
    expect(formatWindowSpan("2023-01-01", "2023-02-28", 2023)).toBe("Jan 1–Feb 28, 2023");
  });

  it("still slices to the matched window when prior daily coverage is sparse", () => {
    const asOf = new Date("2026-12-22T12:00:00Z");
    const current = fillThrough(2026, "2026-12-22", 1);
    const previous = fillThrough(2025, "2025-06-01", 5);
    const report = analyzeYoy({
      year: 2026,
      currentDays: current,
      previousDays: previous,
      previousTotal: 221,
      repos: [],
      asOf,
    });
    // Incomplete year must remain a matched-window comparison — never full-year Dec 31.
    expect(report.comparison).toBe("aligned-window");
    expect(report.window?.previousTo).toBe("2025-12-22");
    const contributions = report.deltas.find((item) => item.metric === "Contributions");
    expect(contributions?.previous).toBe(sumDays(previous));
    expect(contributions?.previous).not.toBe(221);
    expect(report.window?.note).not.toMatch(/Jan 1–Dec 31/);
  });

  it("counts new original repos inside the matched cutoff only", () => {
    const asOf = new Date("2026-12-21T12:00:00Z");
    const repos: RepoSummary[] = [
      {
        name: "early",
        fullName: "u/early",
        description: null,
        htmlUrl: "https://github.com/u/early",
        language: "TypeScript",
        stars: 1,
        forks: 0,
        private: false,
        fork: false,
        createdAt: "2026-02-01T00:00:00Z",
        pushedAt: "2026-02-02T00:00:00Z",
      },
      {
        name: "late",
        fullName: "u/late",
        description: null,
        htmlUrl: "https://github.com/u/late",
        language: "Rust",
        stars: 1,
        forks: 0,
        private: false,
        fork: false,
        createdAt: "2026-12-30T00:00:00Z",
        pushedAt: "2026-12-30T00:00:00Z",
      },
      {
        name: "prior-early",
        fullName: "u/prior-early",
        description: null,
        htmlUrl: "https://github.com/u/prior-early",
        language: "Go",
        stars: 1,
        forks: 0,
        private: false,
        fork: false,
        createdAt: "2025-03-01T00:00:00Z",
        pushedAt: "2025-03-01T00:00:00Z",
      },
      {
        name: "prior-late",
        fullName: "u/prior-late",
        description: null,
        htmlUrl: "https://github.com/u/prior-late",
        language: "Go",
        stars: 1,
        forks: 0,
        private: false,
        fork: false,
        createdAt: "2025-12-30T00:00:00Z",
        pushedAt: "2025-12-30T00:00:00Z",
      },
    ];
    const report = analyzeYoy({
      year: 2026,
      currentDays: fillThrough(2026, "2026-12-21", 1),
      previousDays: fillThrough(2025, "2025-12-31", 2),
      previousTotal: 9999,
      repos,
      asOf,
    });
    const repoDelta = report.deltas.find((item) => item.metric === "New original repos");
    expect(repoDelta?.current).toBe(1);
    expect(repoDelta?.previous).toBe(1);
  });
});

function sumDays(days: ContributionDay[]): number {
  return days.reduce((total, item) => total + item.count, 0);
}
