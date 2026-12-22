import type { WrapData } from "@/lib/types";
import { isBotLogin, repoOwner } from "./bots";
import type { CollaborationReport, ConstellationEdge, ConstellationNode } from "./types";

export type ExternalHit = {
  repo: string;
  author?: string | null;
};

export function analyzeCollaboration(input: {
  login: string;
  collaboration: WrapData["collaboration"];
  externalHits: ExternalHit[];
}): CollaborationReport {
  const hits = input.externalHits.filter((hit) => {
    const owner = repoOwner(hit.repo);
    if (isBotLogin(owner) || isBotLogin(hit.author)) return false;
    return owner.toLowerCase() !== input.login.toLowerCase();
  });

  const repoCounts = new Map<string, number>();
  for (const hit of hits) {
    repoCounts.set(hit.repo, (repoCounts.get(hit.repo) ?? 0) + 1);
  }
  const externalRepos = [...repoCounts.keys()];
  const orgCounts = new Map<string, number>();
  for (const repo of externalRepos) {
    const owner = repoOwner(repo);
    orgCounts.set(owner, (orgCounts.get(owner) ?? 0) + 1);
  }
  const externalOrgs = [...orgCounts.entries()]
    .map(([name, repos]) => ({ name, repos }))
    .sort((a, b) => b.repos - a.repos || a.name.localeCompare(b.name));

  const prs = input.collaboration.pullRequests;
  const issues = input.collaboration.issues;
  const reviews = input.collaboration.reviews;
  const prShare =
    prs != null && issues != null && prs + issues >= 5 ? prs / (prs + issues) : null;
  const reviewShare =
    reviews != null && prs != null && reviews + prs >= 5 ? reviews / (reviews + prs) : null;

  let constellation: CollaborationReport["constellation"] = null;
  if (externalRepos.length >= 3) {
    const nodes: ConstellationNode[] = [
      { id: input.login, label: input.login, kind: "self", weight: externalRepos.length },
    ];
    const edges: ConstellationEdge[] = [];
    for (const org of externalOrgs) {
      nodes.push({ id: `org:${org.name}`, label: org.name, kind: "org", weight: org.repos });
      edges.push({ from: input.login, to: `org:${org.name}` });
    }
    for (const repo of externalRepos.slice(0, 12)) {
      const owner = repoOwner(repo);
      nodes.push({
        id: `repo:${repo}`,
        label: repo,
        kind: "repo",
        weight: repoCounts.get(repo) ?? 1,
      });
      edges.push({ from: `org:${owner}`, to: `repo:${repo}` });
    }
    constellation = { nodes, edges };
  }

  const sample = (prs ?? 0) + (issues ?? 0) + (reviews ?? 0);
  const evidence =
    sample >= 5 || externalRepos.length >= 1
      ? {
          method:
            "External repositories come from pull requests authored this year whose owner is not the wrapped user. Owners and authors matching bot logins are removed. The constellation is built only when at least 3 distinct external repositories remain.",
          sampleSize: hits.length,
          dataCoverage: input.collaboration.source === "unavailable" ? 0 : 1,
          confidence: (hits.length >= 3 ? "high" : "medium") as "high" | "medium",
          observation: `${externalRepos.length} external repositories and ${externalOrgs.length} owners remained after bot filtering.`,
          interpretation: constellation
            ? "The constellation shows verified external repositories, not a complete social graph."
            : "There were not enough verified external repositories to draw a constellation.",
        }
      : null;

  return {
    externalRepos,
    externalOrgs,
    prShare,
    reviewShare,
    constellation,
    evidence,
  };
}
