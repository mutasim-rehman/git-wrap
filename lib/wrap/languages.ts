import type { LanguageShare, RepoSummary } from "@/lib/types";

const FALLBACK_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  Go: "#00ADD8",
  Rust: "#dea584",
  Java: "#b07219",
  Ruby: "#701516",
  C: "#555555",
  "C++": "#f34b7d",
  "C#": "#178600",
  PHP: "#4F5D95",
  Swift: "#F05138",
  Kotlin: "#A97BFF",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Shell: "#89e051",
  Vue: "#41b883",
  Dart: "#00B4AB",
};

export function languageColor(name: string, color?: string | null): string {
  return color || FALLBACK_COLORS[name] || "#C8F542";
}

export function computeLanguages(repos: RepoSummary[]): LanguageShare[] {
  const original = repos.filter((repo) => !repo.fork);
  const counts = new Map<string, { repos: number; weight: number }>();

  for (const repo of original) {
    if (!repo.language) continue;
    const current = counts.get(repo.language) ?? { repos: 0, weight: 0 };
    current.repos += 1;
    current.weight += 1 + Math.log10(repo.stars + 1) + (repo.pushedAt ? 0.25 : 0);
    counts.set(repo.language, current);
  }

  const totalWeight = [...counts.values()].reduce((sum, item) => sum + item.weight, 0);
  if (!totalWeight) return [];

  return [...counts.entries()]
    .map(([name, item]) => ({
      name,
      color: languageColor(name),
      repos: item.repos,
      weight: item.weight,
      share: item.weight / totalWeight,
    }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 8);
}
