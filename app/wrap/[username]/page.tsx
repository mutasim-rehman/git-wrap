import { Suspense } from "react";
import { WrapExperience } from "@/components/story/WrapExperience";
import { parseYear } from "@/lib/validate";

async function WrapLoader({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ year?: string }>;
}) {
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

export default function WrapPage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ year?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="story-shell flex min-h-dvh items-center justify-center font-mono text-sm text-bone/70">
          Loading GitWrap…
        </main>
      }
    >
      <WrapLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
