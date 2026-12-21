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
