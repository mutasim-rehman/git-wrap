import type { PullRequestSample, PullRequestStatusBreakdown } from "@/lib/types";
import { GitHubUpstreamError } from "./errors";
import { githubFetch, type GitHubAuth } from "./http";

const PR_QUERY = `
query GitWrapPullRequests($login: String!, $after: String) {
  user(login: $login) {
    pullRequests(first: 100, after: $after, orderBy: { field: CREATED_AT, direction: DESC }) {
      pageInfo { hasNextPage endCursor }
      nodes {
        title
        createdAt
        mergedAt
        closedAt
        url
        state
        repository { nameWithOwner owner { login } }
      }
    }
  }
}
`;

type PrNode = {
  title: string;
  createdAt: string;
  mergedAt: string | null;
  closedAt: string | null;
  url: string;
  state: "OPEN" | "CLOSED" | "MERGED";
  repository: { nameWithOwner: string; owner: { login: string } } | null;
};

type PrResponse = {
  data?: {
    user: null | {
      pullRequests: {
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
        nodes: (PrNode | null)[];
      };
    };
  };
  errors?: { message: string }[];
};

function classifyState(node: PrNode): "open" | "merged" | "closed" {
  if (node.state === "MERGED" || node.mergedAt) return "merged";
  if (node.state === "OPEN") return "open";
  return "closed";
}

/**
 * Invariant: never present a complete `submitted` total beside sampled
 * merged/open/closed counts as if they were comparable censuses.
 */
export function assertPrStatusInvariant(
  breakdown: PullRequestStatusBreakdown,
): string[] {
  const errors: string[] = [];
  const states = [breakdown.merged, breakdown.open, breakdown.closed];
  const anyState = states.some((value) => value != null);
  const allStates = states.every((value) => value != null);

  if (breakdown.complete) {
    if (breakdown.submitted == null || !allStates) {
      errors.push("complete=true requires submitted + merged + open + closed");
    } else if (breakdown.merged! + breakdown.open! + breakdown.closed! !== breakdown.submitted) {
      errors.push(
        `complete census must satisfy merged+open+closed === submitted (got ${breakdown.merged}+${breakdown.open}+${breakdown.closed} vs ${breakdown.submitted})`,
      );
    }
  } else if (breakdown.submitted != null && anyState && !allStates) {
    errors.push(
      "partial state counts cannot sit beside a submitted total — omit states or mark a full lower-bound set",
    );
  } else if (
    breakdown.submitted != null &&
    allStates &&
    breakdown.source === "search" &&
    !breakdown.note
  ) {
    errors.push(
      "search-sourced state counts beside submitted require an explicit incompleteness note",
    );
  }

  // Hard ban: complete submitted with incomplete/sampled states pretending to match.
  if (
    breakdown.submitted != null &&
    anyState &&
    !breakdown.complete &&
    breakdown.source === "search"
  ) {
    // Allowed only when states are all null (omit) — already covered above —
    // or when note clearly marks lower-bound AND we still prefer omit in public mode.
    if (allStates && (!breakdown.note || !/lower bound|sample|incomplete|omit/i.test(breakdown.note))) {
      errors.push(
        "sampled merged/open/closed must not appear beside a complete submitted total without a clear lower-bound/incomplete note",
      );
    }
  }

  return errors;
}

/**
 * Token-mode PR status via GraphQL (0 Search calls).
 * Paginates newest-first and stops once nodes fall before the year window.
 */
export async function fetchPullRequestStatus(
  login: string,
  year: number,
  fromDate: string,
  toDate: string,
  auth: GitHubAuth,
  maxPages = 8,
): Promise<PullRequestStatusBreakdown> {
  const samples: PullRequestSample[] = [];
  let submitted = 0;
  let merged = 0;
  let open = 0;
  let closed = 0;
  let after: string | null = null;
  let pages = 0;
  let sawOlder = false;

  while (pages < maxPages && !sawOlder) {
    const response = await githubFetch("/graphql", auth, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: PR_QUERY,
        variables: { login, after },
      }),
    });
    if (!response.ok) {
      throw new GitHubUpstreamError(`GitHub GraphQL PR fetch failed (${response.status})`, response.status);
    }
    const json = (await response.json()) as PrResponse;
    const connection = json.data?.user?.pullRequests;
    if (!connection) break;

    for (const node of connection.nodes) {
      if (!node?.createdAt) continue;
      const created = node.createdAt.slice(0, 10);
      if (created > toDate) continue;
      if (created < fromDate) {
        sawOlder = true;
        break;
      }
      if (!created.startsWith(String(year))) continue;

      submitted += 1;
      const status = classifyState(node);
      if (status === "merged") merged += 1;
      else if (status === "open") open += 1;
      else closed += 1;

      if (samples.length < 12 && node.repository?.nameWithOwner) {
        samples.push({
          title: node.title,
          repo: node.repository.nameWithOwner,
          url: node.url,
          status,
          createdAt: created,
          mergedAt: node.mergedAt?.slice(0, 10) ?? null,
        });
      }
    }

    pages += 1;
    if (!connection.pageInfo.hasNextPage || !connection.pageInfo.endCursor) break;
    after = connection.pageInfo.endCursor;
  }

  const exhausted = sawOlder || pages < maxPages;
  const complete = exhausted;
  const breakdown: PullRequestStatusBreakdown = {
    submitted,
    merged,
    open,
    closed,
    samples,
    source: "graphql",
    complete,
    note: complete
      ? undefined
      : "GraphQL census stopped at the page budget before reaching the window start — treat counts as a lower bound, not a finished total.",
  };
  const invariant = assertPrStatusInvariant(breakdown);
  if (invariant.length) {
    // Soften incomplete GraphQL into explicit lower-bound rather than mixing.
    return {
      ...breakdown,
      complete: false,
      note:
        breakdown.note ??
        "Pull request status is a lower bound from a partial GraphQL census.",
    };
  }
  return breakdown;
}

/**
 * Public Search mode: keep the complete `submitted` total_count, but NEVER
 * derive merged/open/closed from a single sample page of (often external) items.
 * Samples may still surface titles for storytelling without numeric state chips.
 */
export function breakdownFromSearchItems(
  submitted: number | null,
  items: {
    title?: string;
    html_url?: string;
    state?: string;
    created_at?: string;
    repository_url?: string;
    pull_request?: { merged_at: string | null };
  }[],
): PullRequestStatusBreakdown {
  const samples: PullRequestSample[] = [];

  for (const item of items) {
    const isMerged = Boolean(item.pull_request?.merged_at);
    const status: PullRequestSample["status"] = isMerged
      ? "merged"
      : item.state === "open"
        ? "open"
        : "closed";
    const repo = item.repository_url?.replace("https://api.github.com/repos/", "") ?? "unknown";
    if (samples.length < 12 && item.title) {
      samples.push({
        title: item.title,
        repo,
        url: item.html_url ?? `https://github.com/${repo}`,
        status,
        createdAt: item.created_at?.slice(0, 10) ?? "",
        mergedAt: item.pull_request?.merged_at?.slice(0, 10) ?? null,
      });
    }
  }

  const breakdown: PullRequestStatusBreakdown = {
    submitted,
    merged: null,
    open: null,
    closed: null,
    samples,
    source: "search",
    complete: false,
    note:
      submitted != null
        ? "Submitted total comes from Search total_count. Merged / open / closed are omitted in public mode so sampled page counts are never shown beside a complete total."
        : "Public mode could not load a PR total. Merged / open / closed are omitted.",
  };

  const errors = assertPrStatusInvariant(breakdown);
  if (errors.length) {
    throw new Error(`PR status invariant violated: ${errors.join("; ")}`);
  }
  return breakdown;
}
