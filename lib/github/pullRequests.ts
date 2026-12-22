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
 * Token-mode PR status via GraphQL (0 Search calls).
 * Paginates newest-first and stops once nodes fall before the year window.
 */
export async function fetchPullRequestStatus(
  login: string,
  year: number,
  fromDate: string,
  toDate: string,
  auth: GitHubAuth,
  maxPages = 4,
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

  return {
    submitted,
    merged,
    open,
    closed,
    samples,
    source: "graphql",
    complete: sawOlder || pages < maxPages,
  };
}

/** Derive a partial breakdown from Search issue items (public mode sample). */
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
  let merged = 0;
  let open = 0;
  let closed = 0;
  const samples: PullRequestSample[] = [];

  for (const item of items) {
    const isMerged = Boolean(item.pull_request?.merged_at);
    const status: PullRequestSample["status"] = isMerged
      ? "merged"
      : item.state === "open"
        ? "open"
        : "closed";
    if (status === "merged") merged += 1;
    else if (status === "open") open += 1;
    else closed += 1;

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

  return {
    submitted,
    merged: items.length ? merged : null,
    open: items.length ? open : null,
    closed: items.length ? closed : null,
    samples,
    source: "search",
    complete: false,
    note:
      items.length > 0
        ? "Merged / open / closed counts below reflect the Search sample page, not a complete census."
        : "Public mode omits a full PR status census so a wrap stays within two Search calls.",
  };
}
