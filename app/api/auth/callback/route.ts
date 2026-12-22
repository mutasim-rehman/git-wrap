import { NextRequest } from "next/server";
import { oauthConfigured } from "@/lib/auth/config";
import { safeReturnPath, STATE_COOKIE } from "@/lib/auth/returnTo";
import {
  createSessionValue,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/auth/session";
import { fetchAuthenticatedLogin } from "@/lib/github/rest";

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  if (!oauthConfigured()) {
    return Response.redirect(new URL("/?auth=unavailable", origin));
  }

  const code = request.nextUrl.searchParams.get("code");
  const stateRaw = request.nextUrl.searchParams.get("state");
  let returnTo = "/";
  let nonce: string | undefined;
  try {
    if (stateRaw) {
      const parsed = JSON.parse(Buffer.from(stateRaw, "base64url").toString("utf8")) as {
        returnTo?: string;
        nonce?: string;
      };
      returnTo = safeReturnPath(parsed.returnTo);
      nonce = parsed.nonce;
    }
  } catch {
    returnTo = "/";
  }

  if (!nonce || nonce !== request.cookies.get(STATE_COOKIE)?.value) {
    return Response.redirect(new URL("/?auth=failed", origin));
  }

  if (!code) {
    return Response.redirect(new URL("/?auth=denied", origin));
  }

  const redirectUri = new URL("/api/auth/callback", origin).toString();
  const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri,
    }),
  });

  const tokenJson = (await tokenResponse.json()) as {
    access_token?: string;
    error?: string;
  };
  if (!tokenJson.access_token) {
    return Response.redirect(new URL("/?auth=failed", origin));
  }

  const login = await fetchAuthenticatedLogin({ token: tokenJson.access_token });
  const session = login ? createSessionValue(login, tokenJson.access_token) : null;
  if (!login || !session) {
    return Response.redirect(new URL("/?auth=failed", origin));
  }

  const response = new Response(null, {
    status: 302,
    headers: { Location: new URL(returnTo, origin).toString() },
  });
  response.headers.append(
    "Set-Cookie",
    `${STATE_COOKIE}=; Path=/api/auth; HttpOnly; SameSite=Lax; Max-Age=0`,
  );
  response.headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=${session}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionCookieOptions().maxAge}${
      sessionCookieOptions().secure ? "; Secure" : ""
    }`,
  );
  return response;
}
