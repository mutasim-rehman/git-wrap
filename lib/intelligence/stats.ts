export function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function mean(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function stdev(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const variance =
    values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/** Population Gini on non-negative values. 0 is even, 1 is fully concentrated. */
export function gini(values: number[]): number | null {
  const xs = values.filter((value) => value >= 0);
  const total = xs.reduce((sum, value) => sum + value, 0);
  if (xs.length < 2 || total <= 0) return null;
  const sorted = [...xs].sort((a, b) => a - b);
  let weighted = 0;
  sorted.forEach((value, index) => {
    weighted += (index + 1) * value;
  });
  return (2 * weighted) / (sorted.length * total) - (sorted.length + 1) / sorted.length;
}

export function coefficientOfVariation(values: number[]): number | null {
  const avg = mean(values);
  if (values.length < 2 || avg <= 0) return null;
  return stdev(values) / avg;
}

export function shannonEntropy(weights: number[]): number | null {
  const positive = weights.filter((weight) => weight > 0);
  const total = positive.reduce((sum, weight) => sum + weight, 0);
  if (positive.length < 2 || total <= 0) return null;
  return -positive.reduce((sum, weight) => {
    const p = weight / total;
    return sum + p * Math.log(p);
  }, 0);
}

/** Entropy divided by log(k), so 1 means perfectly even across the observed categories. */
export function normalizedEntropy(weights: number[]): number | null {
  const entropy = shannonEntropy(weights);
  const k = weights.filter((weight) => weight > 0).length;
  if (entropy == null || k < 2) return null;
  return entropy / Math.log(k);
}

export function herfindahl(weights: number[]): number | null {
  const positive = weights.filter((weight) => weight > 0);
  const total = positive.reduce((sum, weight) => sum + weight, 0);
  if (!positive.length || total <= 0) return null;
  return positive.reduce((sum, weight) => sum + (weight / total) ** 2, 0);
}

export function mad(values: number[]): number {
  const center = median(values);
  return median(values.map((value) => Math.abs(value - center)));
}

/** Iglewicz–Hoaglin modified Z-score. Null when MAD is 0. */
export function modifiedZ(value: number, values: number[]): number | null {
  const spread = mad(values);
  if (spread === 0) return null;
  return (0.6745 * (value - median(values))) / spread;
}

export function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, value));
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Deterministic PRNG in [0, 1). Mulberry32. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ranks(values: number[]): number[] {
  const order = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
  const result = new Array<number>(values.length);
  let index = 0;
  while (index < order.length) {
    let end = index;
    while (end + 1 < order.length && order[end + 1].value === order[index].value) end += 1;
    const average = (index + 1 + (end + 1)) / 2;
    for (let cursor = index; cursor <= end; cursor += 1) result[order[cursor].index] = average;
    index = end + 1;
  }
  return result;
}

function pearson(xs: number[], ys: number[]): number | null {
  const n = xs.length;
  const mx = mean(xs);
  const my = mean(ys);
  let numerator = 0;
  let dx = 0;
  let dy = 0;
  for (let index = 0; index < n; index += 1) {
    const a = xs[index] - mx;
    const b = ys[index] - my;
    numerator += a * b;
    dx += a * a;
    dy += b * b;
  }
  if (dx === 0 || dy === 0) return null;
  return numerator / Math.sqrt(dx * dy);
}

/** Spearman rank correlation with average ranks for ties. */
export function spearman(xs: number[], ys: number[]): number | null {
  if (xs.length !== ys.length || xs.length < 3) return null;
  return pearson(ranks(xs), ranks(ys));
}

/** Abramowitz and Stegun approximation of the standard normal CDF. */
export function normalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-x * x);
  return 0.5 * (1 + sign * erf);
}

export type MannWhitneyResult = {
  uBefore: number;
  uAfter: number;
  z: number;
  /** Two-sided p-value from the tie-corrected normal approximation. */
  p: number;
  /**
   * Signed rank-biserial correlation in [-1, 1].
   * Positive means the after sample tends to rank higher than the before sample.
   * r = 2 * U_after / (n_before * n_after) - 1.
   */
  rankBiserial: number;
};

/**
 * Two-sided Mann-Whitney U with average ranks for ties.
 * U_after counts how often an after value outranks a before value.
 */
export function mannWhitney(before: number[], after: number[]): MannWhitneyResult | null {
  const n1 = before.length;
  const n2 = after.length;
  if (n1 < 1 || n2 < 1) return null;
  const tagged = [
    ...before.map((value) => ({ value, group: 0 as const })),
    ...after.map((value) => ({ value, group: 1 as const })),
  ].sort((a, b) => a.value - b.value);
  const rankValues = ranks(tagged.map((item) => item.value));
  let rankBefore = 0;
  for (let index = 0; index < tagged.length; index += 1) {
    if (tagged[index].group === 0) rankBefore += rankValues[index];
  }
  const uAfter = n1 * n2 + (n1 * (n1 + 1)) / 2 - rankBefore;
  const uBefore = n1 * n2 - uAfter;
  const total = n1 + n2;
  let tieTerm = 0;
  let cursor = 0;
  const sorted = [...tagged].sort((a, b) => a.value - b.value);
  while (cursor < sorted.length) {
    let end = cursor;
    while (end + 1 < sorted.length && sorted[end + 1].value === sorted[cursor].value) end += 1;
    const ties = end - cursor + 1;
    if (ties > 1) tieTerm += ties ** 3 - ties;
    cursor = end + 1;
  }
  const sigma2 =
    (n1 * n2 / 12) * (total + 1 - tieTerm / (total * (total - 1)));
  const sigma = Math.sqrt(Math.max(0, sigma2));
  const smaller = Math.min(uBefore, uAfter);
  const mu = (n1 * n2) / 2;
  let z = 0;
  let p = 1;
  if (sigma > 0) {
    z = (Math.abs(smaller - mu) - 0.5) / sigma;
    z = Math.max(0, z);
    p = Math.min(1, Math.max(0, 2 * (1 - normalCdf(z))));
  }
  return {
    uBefore,
    uAfter,
    z,
    p,
    rankBiserial: (2 * uAfter) / (n1 * n2) - 1,
  };
}

/**
 * Two-sided permutation p-value for the absolute difference of means.
 * The split is treated as fixed; this tests whether the two windows differ,
 * not how the split was chosen. The +1 correction avoids a zero p-value.
 */
export function permutationMeanP(
  before: number[],
  after: number[],
  permutations = 499,
  seed = 20261221,
): number {
  if (!before.length || !after.length) return 1;
  const observed = Math.abs(mean(after) - mean(before));
  const pooled = [...before, ...after];
  const n1 = before.length;
  const random = mulberry32(seed);
  let extreme = 0;
  for (let iteration = 0; iteration < permutations; iteration += 1) {
    const copy = pooled.slice();
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1));
      const hold = copy[index];
      copy[index] = copy[swap];
      copy[swap] = hold;
    }
    const nextBefore = copy.slice(0, n1);
    const nextAfter = copy.slice(n1);
    if (Math.abs(mean(nextAfter) - mean(nextBefore)) >= observed - 1e-9) extreme += 1;
  }
  return (extreme + 1) / (permutations + 1);
}

export type SurvivalSample = { time: number; event: boolean };

/**
 * Kaplan–Meier median survival time. Returns null when the curve never
 * falls to 0.5, which is the honest answer under heavy right-censoring.
 */
export function kaplanMeierMedian(samples: SurvivalSample[]): number | null {
  if (!samples.length) return null;
  const ordered = [...samples].sort((a, b) => a.time - b.time || Number(b.event) - Number(a.event));
  let atRisk = ordered.length;
  let survival = 1;
  let index = 0;
  while (index < ordered.length) {
    const time = ordered[index].time;
    let deaths = 0;
    let censored = 0;
    while (index < ordered.length && ordered[index].time === time) {
      if (ordered[index].event) deaths += 1;
      else censored += 1;
      index += 1;
    }
    if (deaths > 0 && atRisk > 0) {
      survival *= 1 - deaths / atRisk;
      if (survival <= 0.5) return time;
    }
    atRisk -= deaths + censored;
  }
  return null;
}
