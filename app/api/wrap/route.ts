import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { oauthConfigured, serverGitHubToken } from "@/lib/auth/config";
import { readSessionValue, SESSION_COOKIE } from "@/lib/auth/session";
import { SECURITY_HEADERS } from "@/lib/securityHeaders";
import { wrapFromFixtureUsername } from "@/lib/testing/fixtureApi";
import { twinProfileFromWrap, tryUpsertTwinProfile } from "@/lib/twin";
import { isValidUsername, normalizeUsername, parseYear } from "@/lib/validate";
import { buildWrap, wrapErrorFromUnknown } from "@/lib/wrap/build";

function responseHeaders(extra: Record<string, string>): HeadersInit {
  return {
    ...Object.fromEntries(SECURITY_HEADERS.map((header) => [header.key, header.value])),
    ...extra,
  };
}

export async function GET(request: NextRequest) {
  const username = normalizeUsername(request.nextUrl.searchParams.get("username") ?? "");
  const year = parseYear(request.nextUrl.searchParams.get("year"));

  if (!isValidUsername(username)) {
    return Response.json(
      {
        code: "invalid_username",
        message: "Enter a valid GitHub username.",
      },
      { status: 400 },
    );
  }

  const fixture = wrapFromFixtureUsername(username);
  if (fixture) {
    return Response.json(
      {
        ...fixture,
        year,
        diagnostics: {
          durationMs: 0,
          apiCalls: 0,
          searchCalls: 0,
          cache: "miss",
        },
      },
      {
        headers: responseHeaders({
          "Cache-Control": "no-store",
          "Server-Timing": "wrap;dur=0",
        }),
      },
    );
  }

  const cookieStore = await cookies();
  const session = oauthConfigured()
    ? readSessionValue(cookieStore.get(SESSION_COOKIE)?.value)
    : null;

  try {
    const wrap = await buildWrap({
      username,
      year,
      serverToken: serverGitHubToken(),
      oauthToken: session?.token,
      oauthLogin: session?.login,
    });

    // Best-effort twin-pool upsert — never blocks or breaks the wrap response.
    const twinProfile = twinProfileFromWrap(wrap);
    if (twinProfile) void tryUpsertTwinProfile(twinProfile);

    return Response.json(wrap, {
      headers: responseHeaders({
        "Cache-Control": session
          ? "private, no-store"
          : "public, s-maxage=300, stale-while-revalidate=3600",
        "Server-Timing": `wrap;dur=${wrap.diagnostics?.durationMs ?? 0}`,
      }),
    });
  } catch (error) {
    const mapped = wrapErrorFromUnknown(error);
    return Response.json(mapped.body, {
      // The UI renders "not found" itself; a 4xx here would make the browser log a console error.
      status: mapped.body.code === "not_found" ? 200 : mapped.status,
      headers: responseHeaders({
        "Cache-Control": "no-store",
      }),
    });
  }
}
