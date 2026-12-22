import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { oauthConfigured, serverGitHubToken } from "@/lib/auth/config";
import { readSessionValue, SESSION_COOKIE } from "@/lib/auth/session";
import { SECURITY_HEADERS } from "@/lib/securityHeaders";
import { wrapFromFixtureUsername } from "@/lib/testing/fixtureApi";
import { resolveTwinWithFallback, TWIN_METHODOLOGY } from "@/lib/twin";
import { isValidUsername, normalizeUsername, parseYear } from "@/lib/validate";
import { buildWrap } from "@/lib/wrap/build";

/** Bound serverless runtime — twin should resolve from Sheets cache when warm. */
export const maxDuration = 30;

const MATCHED_CACHE_CONTROL = "public, s-maxage=60, stale-while-revalidate=300";

function headers(extra: Record<string, string> = {}): HeadersInit {
  return {
    ...Object.fromEntries(SECURITY_HEADERS.map((h) => [h.key, h.value])),
    "Cache-Control": "no-store",
    ...extra,
  };
}

export async function GET(request: NextRequest) {
  const username = normalizeUsername(request.nextUrl.searchParams.get("username") ?? "");
  const year = parseYear(request.nextUrl.searchParams.get("year"));

  if (!isValidUsername(username)) {
    return Response.json(
      {
        status: "unavailable",
        poolSize: 0,
        methodology: TWIN_METHODOLOGY,
        message: "Enter a valid GitHub username.",
      },
      { status: 400, headers: headers() },
    );
  }

  try {
    const fixture = wrapFromFixtureUsername(username);

    const { result } = await resolveTwinWithFallback(
      username,
      year,
      async () => {
        if (fixture) return { ...fixture, year };
        const cookieStore = await cookies();
        const session = oauthConfigured()
          ? readSessionValue(cookieStore.get(SESSION_COOKIE)?.value)
          : null;
        return buildWrap({
          username,
          year,
          serverToken: serverGitHubToken(),
          oauthToken: session?.token,
          oauthLogin: session?.login,
        });
      },
      {
        // Fixtures always take the wrap path; sheet-first only for real users.
        isFixture: Boolean(fixture),
      },
    );

    const cacheHeaders: Record<string, string> =
      !fixture && result.status === "matched"
        ? { "Cache-Control": MATCHED_CACHE_CONTROL }
        : {};

    return Response.json(result, { headers: headers(cacheHeaders) });
  } catch {
    return Response.json(
      {
        status: "unavailable",
        poolSize: 0,
        methodology: TWIN_METHODOLOGY,
        message: "Could not resolve a Coding Twin for this wrap.",
      },
      { headers: headers() },
    );
  }
}
