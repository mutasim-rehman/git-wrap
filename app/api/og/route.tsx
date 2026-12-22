import { ImageResponse } from "next/og";
import { DefaultOgCard } from "@/lib/og/OgCard";

export async function GET() {
  return new ImageResponse(<DefaultOgCard />, {
    width: 1200,
    height: 630,
  });
}
