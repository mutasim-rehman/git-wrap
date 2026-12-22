import type { Metadata } from "next";
import { Suspense } from "react";
import { WrapExperience } from "@/components/story/WrapExperience";
import { absoluteUrl } from "@/lib/site";
import { isValidUsername, normalizeUsername, parseYear } from "@/lib/validate";

type PageProps = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ year?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username: raw } = await params;
  const username = normalizeUsername(decodeURIComponent(raw));
  const safe = isValidUsername(username) ? username : "developer";
  const title = `${safe}'s GitWrap 2026`;
  const description = `A shareable 2026 GitHub year-in-review for @${safe}.`;
  const ogImage = absoluteUrl(`/api/og/${encodeURIComponent(safe)}`);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url: absoluteUrl(`/u/${encodeURIComponent(safe)}`),
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

async function WrapLoader({ params, searchParams }: PageProps) {
  const { username } = await params;
  const query = await searchParams;
  return (
    <WrapExperience
      key={`${username}-${parseYear(query.year)}`}
      username={decodeURIComponent(username)}
      year={parseYear(query.year)}
    />
  );
}

export default function PublicWrapPage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <main className="story-shell flex min-h-dvh items-center justify-center font-mono text-sm text-bone/70">
          Loading GitWrap…
        </main>
      }
    >
      <WrapLoader {...props} />
    </Suspense>
  );
}
