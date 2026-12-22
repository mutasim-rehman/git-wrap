import { ImageResponse } from "next/og";
import { UsernameOgCard } from "@/lib/og/OgCard";
import { isValidUsername, normalizeUsername } from "@/lib/validate";

export async function GET(
  _request: Request,
  context: { params: Promise<{ username: string }> },
) {
  const { username: raw } = await context.params;
  const username = normalizeUsername(decodeURIComponent(raw));
  const label = isValidUsername(username) ? username : "developer";

  return new ImageResponse(<UsernameOgCard username={label} />, {
    width: 1200,
    height: 630,
  });
}
