import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { oauthConfigured, serverGitHubToken } from "@/lib/auth/config";
import { readSessionValue, SESSION_COOKIE } from "@/lib/auth/session";
import { SECURITY_HEADERS } from "@/lib/securityHeaders";
import { wrapFromFixtureUsername } from "@/lib/testing/fixtureApi";
import { resolveCodingTwin, TWIN_METHODOLOGY } from "@/lib/twin";
import { isValidUsername, normalizeUsername, parseYear } from "@/lib/validate";
import { buildWrap } from "@/lib/wrap/build";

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
    const wrap =
      fixture ??
      (await (async () => {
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
      })());

    const result = await resolveCodingTwin({ ...wrap, year });
    return Response.json(result, { headers: headers() });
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
