export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: value >= 10000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

export function monthName(monthIndex: number): string {
  return new Date(Date.UTC(2026, monthIndex, 1)).toLocaleString("en-US", {
    month: "long",
    timeZone: "UTC",
  });
}

export function weekdayName(weekday: number): string {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][
    weekday
  ];
}

export function tenureLabel(createdAt: string, now = new Date()): string {
  const created = new Date(createdAt);
  const years = now.getUTCFullYear() - created.getUTCFullYear();
  const months =
    (now.getUTCFullYear() - created.getUTCFullYear()) * 12 +
    (now.getUTCMonth() - created.getUTCMonth());
  if (months < 1) return "Joined GitHub this month";
  if (months < 12) return `${months} month${months === 1 ? "" : "s"} on GitHub`;
  if (years === 1) return "1 year on GitHub";
  return `${years} years on GitHub`;
}

export function formatReset(resetAt: string): string {
  const date = new Date(resetAt);
  if (Number.isNaN(date.getTime())) return "soon";
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Truncate usernames / repo names for UI and share cards without overflow. */
export function truncateLabel(value: string, max = 28): string {
  if (value.length <= max) return value;
  return `${value.slice(0, Math.max(1, max - 1))}…`;
}
