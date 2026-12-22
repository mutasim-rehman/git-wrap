import type { RepoSummary } from "@/lib/types";
import type { WeekPoint } from "@/lib/intelligence/types";
import type { PeakWeekStory } from "./types";

function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function inWindow(iso: string | null | undefined, start: string, end: string): boolean {
  if (!iso) return false;
  const day = iso.slice(0, 10);
  return day >= start && day <= end;
}

/**
 * Link the peak contribution week to repositories with verified
 * createdAt / pushedAt timestamps inside that exact window.
 * Never invents commit or PR activity GitHub did not expose.
 */
export function buildPeakWeekStory(
  weeks: WeekPoint[],
  peakWeekMultiple: number | null,
  repos: RepoSummary[],
): PeakWeekStory | null {
  if (!weeks.length) return null;
  const peak = weeks.reduce((best, week) => (week.count > best.count ? week : best), weeks[0]);
  if (peak.count <= 0) return null;

  const start = peak.start;
  const end = addDays(start, 6);
  const driving = repos
    .filter((repo) => !repo.fork)
    .flatMap((repo) => {
      const hits: PeakWeekStory["drivingRepos"] = [];
      if (inWindow(repo.createdAt, start, end)) {
        hits.push({
          fullName: repo.fullName,
          name: repo.name,
          description: repo.description,
          language: repo.language,
          reason: "created",
        });
      } else if (inWindow(repo.pushedAt, start, end)) {
        hits.push({
          fullName: repo.fullName,
          name: repo.name,
          description: repo.description,
          language: repo.language,
          reason: "pushed",
        });
      }
      return hits;
    })
    .slice(0, 8);

  return {
    start,
    end,
    count: peak.count,
    multipleOfMedian: peakWeekMultiple,
    drivingRepos: driving,
    note:
      driving.length === 0
        ? "GitHub’s public contribution calendar confirms the week’s volume, but repository push timestamps in the fetched set do not pinpoint which projects drove it."
        : null,
  };
}
