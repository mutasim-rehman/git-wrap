export const STATE_COOKIE = "gitwrap_oauth_state";

/** Only same-origin paths; rejects `//host` and `/\host` forms. */
export function safeReturnPath(value: string | null | undefined): string {
  if (!value) return "/";
  const base = "http://gitwrap.invalid";
  try {
    const url = new URL(value, base);
    if (!value.startsWith("/") || url.origin !== base) return "/";
    const path = `${url.pathname}${url.search}`;
    return path.startsWith("//") ? "/" : path;
  } catch {
    return "/";
  }
}
