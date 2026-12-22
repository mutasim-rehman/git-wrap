import { randomBytes } from "crypto";
import { NextRequest } from "next/server";
import { safeReturnPath, STATE_COOKIE } from "@/lib/auth/returnTo";
import { oauthConfigured } from "@/lib/auth/config";

export async function GET(request: NextRequest) {
  if (!oauthConfigured()) {
    return Response.redirect(new URL("/?auth=unavailable", request.url));
  }

  const clientId = process.env.GITHUB_CLIENT_ID!;
  const returnTo = safeReturnPath(request.nextUrl.searchParams.get("returnTo"));
  const nonce = randomBytes(16).toString("base64url");
  const redirectUri = new URL("/api/auth/callback", request.nextUrl.origin).toString();
  const state = Buffer.from(JSON.stringify({ returnTo, nonce })).toString("base64url");

  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("scope", "read:user");
  authorize.searchParams.set("state", state);

  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return new Response(null, {
    status: 302,
    headers: {
      Location: authorize.toString(),
      "Set-Cookie": `${STATE_COOKIE}=${nonce}; Path=/api/auth; HttpOnly; SameSite=Lax; Max-Age=600${secure}`,
    },
  });
}
