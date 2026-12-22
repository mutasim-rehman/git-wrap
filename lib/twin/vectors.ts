import type { ContributionDay, LanguageShare } from "@/lib/types";

/** Normalize a non-negative vector so components sum to 1 (or all zeros). */
export function normalizeShares(values: number[]): number[] {
  const safe = values.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const sum = safe.reduce((a, b) => a + b, 0);
  if (sum <= 0) return safe.map(() => 0);
  return safe.map((v) => v / sum);
}

export function normalizeLanguageWeights(
  languages: LanguageShare[],
): Record<string, number> {
  const out: Record<string, number> = {};
  let sum = 0;
  for (const lang of languages) {
    const w = Number.isFinite(lang.weight) ? Math.max(0, lang.weight) : 0;
    if (w <= 0 || !lang.name) continue;
    out[lang.name] = (out[lang.name] ?? 0) + w;
    sum += w;
  }
  if (sum <= 0) return {};
  for (const key of Object.keys(out)) out[key] = out[key]! / sum;
  return out;
}

export function monthlyShareVector(days: ContributionDay[]): number[] {
  const totals = new Array<number>(12).fill(0);
  for (const day of days) {
    const month = Number(day.date.slice(5, 7)) - 1;
    if (month >= 0 && month < 12) totals[month]! += day.count;
  }
  return normalizeShares(totals);
}

/** Sun–Sat (UTC) normalized contribution shares. */
export function weekdayShareVector(days: ContributionDay[]): number[] {
  const totals = new Array<number>(7).fill(0);
  for (const day of days) {
    const weekday = new Date(`${day.date}T12:00:00Z`).getUTCDay();
    totals[weekday]! += day.count;
  }
  return normalizeShares(totals);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n === 0) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < n; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    dot += x * y;
    na += x * x;
    nb += y * y;
  }
  if (na <= 0 || nb <= 0) return 0;
  return Math.min(1, Math.max(0, dot / (Math.sqrt(na) * Math.sqrt(nb))));
}

/** Cosine similarity over the union of language keys. */
export function languageCosine(
  a: Record<string, number>,
  b: Record<string, number>,
): number {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  if (keys.size === 0) return 0;
  const va: number[] = [];
  const vb: number[] = [];
  for (const key of keys) {
    va.push(a[key] ?? 0);
    vb.push(b[key] ?? 0);
  }
  return cosineSimilarity(va, vb);
}

/** Proximity in [0,1] from absolute difference on a 0..1 scale. */
export function ratioProximity(a: number, b: number): number {
  const x = Math.min(1, Math.max(0, a));
  const y = Math.min(1, Math.max(0, b));
  return 1 - Math.abs(x - y);
}

/**
 * Log-scaled proximity for positive activity counts.
 * Similar magnitudes score high; zeros vs zeros → 1; zero vs nonzero → low.
 */
export function logScaleProximity(a: number, b: number): number {
  const x = Math.max(0, a);
  const y = Math.max(0, b);
  if (x === 0 && y === 0) return 1;
  if (x === 0 || y === 0) return 0;
  const lx = Math.log1p(x);
  const ly = Math.log1p(y);
  const max = Math.max(lx, ly);
  if (max <= 0) return 1;
  return 1 - Math.abs(lx - ly) / max;
}
