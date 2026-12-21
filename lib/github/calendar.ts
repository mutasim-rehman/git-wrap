import type { ContributionDay } from "@/lib/types";
import { noteApiCall } from "./budget";
import { GitHubNotFoundError, GitHubUpstreamError } from "./errors";
import { assertGitHubUrl } from "./http";

export type CalendarResult = {
  total: number;
  days: ContributionDay[];
  source: "public-calendar";
};

function clampLevel(value: number): 0 | 1 | 2 | 3 | 4 {
  if (value <= 0) return 0;
  if (value >= 4) return 4;
  return value as 1 | 2 | 3;
}

function parseCount(text: string): number {
  const trimmed = text.trim();
  if (/^no contributions/i.test(trimmed)) return 0;
  const match = trimmed.match(/^([\d,]+)\s+contributions?/i);
  if (!match) return 0;
  return Number(match[1].replace(/,/g, ""));
}

export function parseContributionHtml(html: string, year: number): CalendarResult {
  const heading = html.match(
    /id="js-contribution-activity-description"[\s\S]*?([\d,]+)\s+contributions?/i,
  );
  const headingTotal = heading ? Number(heading[1].replace(/,/g, "")) : null;

  const tooltipCounts = new Map<string, number>();
  const tooltipRe =
    /<tool-tip\b[^>]*\sfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/gi;
  let tip: RegExpExecArray | null;
  while ((tip = tooltipRe.exec(html))) {
    tooltipCounts.set(tip[1], parseCount(tip[2]));
  }

  const days: ContributionDay[] = [];
  const cellRe = /<td\b([^>]*\bContributionCalendar-day\b[^>]*)>/gi;
  let cell: RegExpExecArray | null;
  while ((cell = cellRe.exec(html))) {
    const attrs = cell[1];
    const date = attrs.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
    const levelRaw = attrs.match(/\bdata-level="([0-4])"/)?.[1];
    const id = attrs.match(/\bid="([^"]+)"/)?.[1];
    if (!date || levelRaw == null) continue;
    if (!date.startsWith(String(year))) continue;
    const level = clampLevel(Number(levelRaw));
    const count =
      id && tooltipCounts.has(id)
        ? tooltipCounts.get(id)!
        : level === 0
          ? 0
          : -1;
    days.push({
      date,
      count: count < 0 ? 0 : count,
      level,
    });
  }

  days.sort((a, b) => a.date.localeCompare(b.date));

  const summed = days.reduce((sum, day) => sum + day.count, 0);
  const missingCounts = days.some(
    (day) => day.level > 0 && day.count === 0 && !html.includes(`data-date="${day.date}"`),
  );

  const total =
    headingTotal != null
      ? headingTotal
      : missingCounts
        ? summed
        : summed;

  return { total, days, source: "public-calendar" };
}

export async function fetchPublicCalendar(
  username: string,
  year: number,
  fromDate: string,
  toDate: string,
): Promise<CalendarResult> {
  const url = assertGitHubUrl(
    `https://github.com/users/${encodeURIComponent(username)}/contributions?from=${fromDate}&to=${toDate}`,
  ).toString();
  noteApiCall("calendar");
  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        Accept: "text/html",
        "User-Agent": "GitWrap/1.0 (+https://github.com/mutasim-rehman/git-wrap)",
      },
      cache: "no-store",
    });
  } catch (error) {
    throw new GitHubUpstreamError(
      error instanceof Error ? error.message : "Network error fetching contribution calendar",
      0,
    );
  }

  if (response.status === 404) {
    throw new GitHubNotFoundError(username);
  }
  if (!response.ok) {
    throw new GitHubUpstreamError(
      `Contribution calendar request failed (${response.status})`,
      response.status,
    );
  }

  const html = await response.text();
  return parseContributionHtml(html, year);
}
