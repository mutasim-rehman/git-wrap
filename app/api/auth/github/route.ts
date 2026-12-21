import { NextRequest } from "next/server";
import { oauthConfigured } from "@/lib/auth/config";

export async function GET(request: NextRequest) {
  if (!oauthConfigured()) {
    return Response.redirect(new URL("/?auth=unavailable", request.url));
  }

  const clientId = process.env.GITHUB_CLIENT_ID!;
  const returnTo = request.nextUrl.searchParams.get("returnTo") || "/";
  const safeReturn = returnTo.startsWith("/") ? returnTo : "/";
  const redirectUri = new URL("/api/auth/callback", request.nextUrl.origin).toString();
  const state = Buffer.from(JSON.stringify({ returnTo: safeReturn })).toString("base64url");

  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("scope", "read:user");
  authorize.searchParams.set("state", state);

  return Response.redirect(authorize);
}
