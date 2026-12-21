import { cookies } from "next/headers";
import { oauthConfigured } from "@/lib/auth/config";
import { readSessionValue, SESSION_COOKIE } from "@/lib/auth/session";

export async function GET() {
  const cookieStore = await cookies();
  const enabled = oauthConfigured();
  if (!enabled) {
    return Response.json({ enabled: false, signedIn: false, login: null });
  }
  const session = readSessionValue(cookieStore.get(SESSION_COOKIE)?.value);
  return Response.json({
    enabled: true,
    signedIn: Boolean(session),
    login: session?.login ?? null,
  });
}
