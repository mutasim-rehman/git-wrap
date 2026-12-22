const USERNAME_RE =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

export const SUPPORTED_YEARS = [2026, 2025, 2024] as const;
export const DEFAULT_YEAR = 2026;

export function normalizeUsername(input: string): string {
  return input.trim().replace(/^@/, "");
}

export function isValidUsername(input: string): boolean {
  return USERNAME_RE.test(normalizeUsername(input));
}

export function parseYear(value: string | number | null | undefined): number {
  const year = typeof value === "number" ? value : Number(value);
  if (SUPPORTED_YEARS.includes(year as (typeof SUPPORTED_YEARS)[number])) {
    return year;
  }
  return DEFAULT_YEAR;
}

export function yearRange(year: number, now = new Date()): { from: string; to: string; fromDate: string; toDate: string } {
  const fromDate = `${year}-01-01`;
  const isCurrentYear = now.getUTCFullYear() === year;
  const toDate = isCurrentYear
    ? now.toISOString().slice(0, 10)
    : `${year}-12-31`;
  return {
    fromDate,
    toDate,
    from: `${fromDate}T00:00:00Z`,
    to: `${toDate}T23:59:59Z`,
  };
}
