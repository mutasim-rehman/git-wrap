import { repoOwner } from "@/lib/intelligence/bots";

export type EcosystemId =
  | "python-data-ml"
  | "systems-infra"
  | "web-frontend"
  | "cloud-devops"
  | "databases"
  | "other";

export type EcosystemGroup = {
  id: EcosystemId;
  label: string;
  repos: string[];
};

const OWNER_ECOSYSTEM: Record<string, { id: EcosystemId; label: string }> = {
  pytorch: { id: "python-data-ml", label: "Python Data / ML" },
  pandas: { id: "python-data-ml", label: "Python Data / ML" },
  "pandas-dev": { id: "python-data-ml", label: "Python Data / ML" },
  scipy: { id: "python-data-ml", label: "Python Data / ML" },
  numpy: { id: "python-data-ml", label: "Python Data / ML" },
  "scikit-learn": { id: "python-data-ml", label: "Python Data / ML" },
  huggingface: { id: "python-data-ml", label: "Python Data / ML" },
  "pola-rs": { id: "python-data-ml", label: "Python Data / ML" },
  polars: { id: "python-data-ml", label: "Python Data / ML" },
  holoviz: { id: "python-data-ml", label: "Python Data / ML" },
  matplotlib: { id: "python-data-ml", label: "Python Data / ML" },
  jupyter: { id: "python-data-ml", label: "Python Data / ML" },
  tensorflow: { id: "python-data-ml", label: "Python Data / ML" },
  keras: { id: "python-data-ml", label: "Python Data / ML" },
  apache: { id: "systems-infra", label: "Systems / Infra" },
  nvidia: { id: "systems-infra", label: "Systems / Infra" },
  facebook: { id: "systems-infra", label: "Systems / Infra" },
  google: { id: "systems-infra", label: "Systems / Infra" },
  microsoft: { id: "systems-infra", label: "Systems / Infra" },
  duckdb: { id: "databases", label: "Databases" },
  clickhouse: { id: "databases", label: "Databases" },
  postgres: { id: "databases", label: "Databases" },
  mongodb: { id: "databases", label: "Databases" },
  redis: { id: "databases", label: "Databases" },
  reactjs: { id: "web-frontend", label: "Web / Frontend" },
  vercel: { id: "web-frontend", label: "Web / Frontend" },
  vuejs: { id: "web-frontend", label: "Web / Frontend" },
  sveltejs: { id: "web-frontend", label: "Web / Frontend" },
  angular: { id: "web-frontend", label: "Web / Frontend" },
  kubernetes: { id: "cloud-devops", label: "Cloud / DevOps" },
  docker: { id: "cloud-devops", label: "Cloud / DevOps" },
  hashicorp: { id: "cloud-devops", label: "Cloud / DevOps" },
  grafana: { id: "cloud-devops", label: "Cloud / DevOps" },
  aws: { id: "cloud-devops", label: "Cloud / DevOps" },
};

const REPO_HINTS: { pattern: RegExp; id: EcosystemId; label: string }[] = [
  {
    pattern: /(pytorch|torch|pandas|scipy|numpy|sklearn|polars|holoviews|bokeh|jupyter)/i,
    id: "python-data-ml",
    label: "Python Data / ML",
  },
  {
    pattern: /(cuda|nvidia|llvm|apache|kafka|flink|spark|kubernetes|containerd)/i,
    id: "systems-infra",
    label: "Systems / Infra",
  },
  {
    pattern: /(react|next\.?js|vue|svelte|angular|webpack|vite)/i,
    id: "web-frontend",
    label: "Web / Frontend",
  },
  {
    pattern: /(postgres|duckdb|clickhouse|mongodb|redis|sqlite|mysql)/i,
    id: "databases",
    label: "Databases",
  },
  {
    pattern: /(terraform|ansible|helm|docker|k8s|devops)/i,
    id: "cloud-devops",
    label: "Cloud / DevOps",
  },
];

export function classifyEcosystem(fullName: string): { id: EcosystemId; label: string } {
  const owner = repoOwner(fullName).toLowerCase();
  const mapped = OWNER_ECOSYSTEM[owner];
  if (mapped) return mapped;
  for (const hint of REPO_HINTS) {
    if (hint.pattern.test(fullName)) return { id: hint.id, label: hint.label };
  }
  return { id: "other", label: "Other open source" };
}

export function groupEcosystems(repos: string[]): EcosystemGroup[] {
  const buckets = new Map<EcosystemId, EcosystemGroup>();
  for (const repo of repos) {
    const { id, label } = classifyEcosystem(repo);
    const existing = buckets.get(id);
    if (existing) {
      if (!existing.repos.includes(repo)) existing.repos.push(repo);
    } else {
      buckets.set(id, { id, label, repos: [repo] });
    }
  }
  return [...buckets.values()].sort(
    (a, b) => b.repos.length - a.repos.length || a.label.localeCompare(b.label),
  );
}

/** Recognizable project short names for storytelling (never fabricate activity). */
export function recognizableName(fullName: string): string {
  const short = fullName.includes("/") ? fullName.split("/").pop()! : fullName;
  const known: Record<string, string> = {
    pytorch: "PyTorch",
    pandas: "pandas",
    scipy: "SciPy",
    numpy: "NumPy",
    polars: "Polars",
    duckdb: "DuckDB",
  };
  if (/^apache\//i.test(fullName)) return `Apache ${short}`;
  if (/^nvidia\//i.test(fullName)) return `NVIDIA ${short}`;
  const owner = repoOwner(fullName);
  return known[short.toLowerCase()] ?? known[owner.toLowerCase()] ?? short;
}
