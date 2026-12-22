import type {
  DataMode,
  PullRequestStatusBreakdown,
  WrapData,
} from "@/lib/types";
import { yearRange } from "@/lib/validate";
import { wrapContributionTotal } from "./totals";

/**
 * Immutable report snapshot — every Story slide, Analytics view, and PNG export
 * must read verified metrics from this shape (or WrapData fields that were
 * frozen into it at build time). Never recompute contribution totals ad-hoc.
 */
export type WrapReportSnapshot = {
  /** ISO timestamp when the wrap was generated. */
  generatedAt: string;
  year: number;
  login: string;
  /** Inclusive UTC date window for the report year (YTD when year is current). */
  window: {
    fromDate: string;
    toDate: string;
    fromIso: string;
    toIso: string;
  };
  /** Same-date prior-year window used for YoY comparisons. */
  priorWindow: {
    year: number;
    fromDate: string;
    toDate: string;
  };
  /** Provenance — never invent private detail for public shares. */
  provenance: {
    dataMode: DataMode;
    isAuthenticated: boolean;
    includesPrivateContributions: boolean;
    contributionSource: WrapData["contributions"]["source"];
  };
  /** Canonical verified contribution total (sum of year-filtered days). */
  verifiedContributionTotal: number | null;
  /** Day-series sum for cross-checks (null when days empty). */
  daySeriesSum: number | null;
  pullRequestStatus: PullRequestStatusBreakdown | null;
  /** Public-safe share payload: never includes private repo names. */
  publicShareSafe: boolean;
};

export function buildWrapReportSnapshot(
  data: WrapData,
  now = new Date(data.generatedAt),
): WrapReportSnapshot {
  const range = yearRange(data.year, now);
  const priorYear = data.year - 1;
  const prior = yearRange(priorYear, new Date(`${priorYear}-12-31T23:59:59Z`));
  // Clamp prior YoY window to the same calendar day-of-year as the current toDate.
  const priorToDate = mirrorPriorDate(range.toDate, priorYear);

  const verified = wrapContributionTotal(data);
  const daySum =
    data.contributions.days.length > 0
      ? data.contributions.days.reduce((sum, day) => sum + day.count, 0)
      : null;

  const isAuthenticated = data.dataMode === "oauth" || data.dataMode === "token";

  return {
    generatedAt: data.generatedAt,
    year: data.year,
    login: data.profile.login,
    window: {
      fromDate: range.fromDate,
      toDate: range.toDate,
      fromIso: range.from,
      toIso: range.to,
    },
    priorWindow: {
      year: priorYear,
      fromDate: prior.fromDate,
      toDate: priorToDate,
    },
    provenance: {
      dataMode: data.dataMode,
      isAuthenticated,
      includesPrivateContributions: data.includesPrivate,
      contributionSource: data.contributions.source,
    },
    verifiedContributionTotal: verified,
    daySeriesSum: daySum,
    pullRequestStatus: data.collaboration.pullRequestStatus ?? null,
    publicShareSafe: !data.includesPrivate || data.dataMode === "oauth",
  };
}

/** Map a current-year toDate onto the prior year (same month-day, clamped). */
export function mirrorPriorDate(currentToDate: string, priorYear: number): string {
  const parts = currentToDate.split("-").map(Number);
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  // Clamp Feb 29 → Feb 28 on non-leap years (UTC Date rolls 2023-02-29 → 2023-03-01).
  if (month === 2 && day === 29 && !isLeapYear(priorYear)) {
    return `${priorYear}-02-28`;
  }
  return `${priorYear}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Assert Story / Analytics / Poster all share one contribution total.
 * Throws in tests; returns false in production callers that prefer soft checks.
 */
export function assertSnapshotConsistency(data: WrapData): {
  ok: boolean;
  verified: number | null;
  narrative: number | null;
  stored: number | null;
  reasons: string[];
} {
  const snapshot = buildWrapReportSnapshot(data);
  const reasons: string[] = [];
  const verified = snapshot.verifiedContributionTotal;
  const narrative = data.narrative.verifiedTotal;
  const stored = data.contributions.total;

  if (verified !== narrative) {
    reasons.push(`narrative.verifiedTotal (${narrative}) ≠ snapshot (${verified})`);
  }
  if (verified !== stored) {
    reasons.push(`contributions.total (${stored}) !== snapshot (${verified})`);
  }
  if (
    snapshot.daySeriesSum != null &&
    verified != null &&
    snapshot.daySeriesSum !== verified
  ) {
    reasons.push(`daySeriesSum (${snapshot.daySeriesSum}) !== verified (${verified})`);
  }

  const pr = snapshot.pullRequestStatus;
  if (pr) {
    const parts = [pr.merged, pr.open, pr.closed].filter((n) => n != null) as number[];
    if (pr.complete && pr.submitted != null && parts.length === 3) {
      const sum = parts.reduce((a, b) => a + b, 0);
      if (sum !== pr.submitted) {
        reasons.push(
          `PR status parts (${sum}) !== submitted (${pr.submitted}) when complete`,
        );
      }
    }
  }

  return {
    ok: reasons.length === 0,
    verified,
    narrative,
    stored,
    reasons,
  };
}

/**
 * Strip private repository names from share payloads.
 * Public shares may only include public repo fullNames / external OSS names.
 */
export function publicShareRepos(data: WrapData): {
  universe: { fullName: string; name: string; status: string }[];
  external: string[];
} {
  const allowPrivate = data.includesPrivate && data.dataMode === "oauth";
  const universe = data.narrative.universe
    .filter((item) => {
      if (allowPrivate) return true;
      // Universe items come from repo summaries; exclude anything marked private
      // by matching against shipped lists when available.
      const shipped = [...data.shipped.newRepos, ...data.shipped.topRepos];
      const match = shipped.find((repo) => repo.fullName === item.fullName);
      return !match?.private;
    })
    .map((item) => ({
      fullName: item.fullName,
      name: item.name,
      status: item.status,
    }));

  return {
    universe,
    external: data.narrative.openSource?.highlightNames ?? [],
  };
}
