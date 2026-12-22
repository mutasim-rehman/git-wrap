"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AnalyticsMode } from "@/components/analytics/AnalyticsMode";
import { createWrapSound, type WrapSoundController } from "@/lib/audio/wrapSound";
import { formatReset } from "@/lib/format";
import type { SlideId, WrapData, WrapError } from "@/lib/types";
import { archetypeVisual } from "@/lib/visual/archetypeTheme";
import { wrapContributionTotal } from "@/lib/wrap/totals";
import { Finale } from "./Finale";
import {
  IconAnalytics,
  IconPause,
  IconPlay,
  IconShare,
  IconSpeaker,
  IconStory,
} from "./NavIcons";
import { SlideView, slideTheme } from "./slides";

const SLIDE_MS = 8500;

export function WrapExperience({
  username,
  year,
}: {
  username: string;
  year: number;
}) {
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") === "analytics" ? "analytics" : "story";

  const [data, setData] = useState<WrapData | null>(null);
  const [error, setError] = useState<WrapError | null>(null);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const touchX = useRef<number | null>(null);
  const soundRef = useRef<WrapSoundController | null>(null);

  useEffect(() => {
    soundRef.current = createWrapSound();
    return () => soundRef.current?.dispose();
  }, []);

  useEffect(() => {
    soundRef.current?.setEnabled(soundOn);
  }, [soundOn]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/wrap?username=${encodeURIComponent(username)}&year=${year}`)
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok || "code" in json) {
          throw json as WrapError;
        }
        return json as WrapData;
      })
      .then((wrap) => {
        if (!cancelled) setData(wrap);
      })
      .catch((err: WrapError) => {
        if (!cancelled) {
          setError(
            err?.code
              ? err
              : {
                  code: "network",
                  message: "Could not load this wrap.",
                },
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [username, year]);

  const slides = useMemo(() => data?.slides ?? [], [data]);
  const current = slides[index] as SlideId | undefined;
  const atFinale = current === "finale";
  const visual = data ? archetypeVisual(data.archetype.id) : null;

  useEffect(() => {
    if (!data || mode !== "story") return;
    const hint = wrapContributionTotal(data) ?? 20;
    soundRef.current?.chimeForSlide(index, Math.min(120, (hint ?? 20) / 20 + index * 3));
  }, [index, data, mode]);

  const setMode = useCallback(
    (next: "story" | "analytics") => {
      const params = new URLSearchParams(searchParams.toString());
      if (next === "analytics") params.set("mode", "analytics");
      else params.delete("mode");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const go = useCallback(
    (next: number) => {
      if (!slides.length) return;
      setIndex(Math.max(0, Math.min(slides.length - 1, next)));
    },
    [slides.length],
  );

  useEffect(() => {
    if (!data || paused || atFinale || reduceMotion || mode !== "story") return;
    const timer = window.setTimeout(() => go(index + 1), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [data, paused, atFinale, index, go, reduceMotion, mode]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (mode !== "story") return;
      if (event.key === "ArrowRight") go(index + 1);
      if (event.key === "ArrowLeft") go(index - 1);
      if (event.key === " ") {
        event.preventDefault();
        setPaused((value) => !value);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index, mode]);

  const progress = useMemo(() => slides.map((_, i) => i), [slides]);

  if (loading) return <LoadingState username={username} year={year} />;
  if (error) return <ErrorState error={error} username={username} />;
  if (!data || !current) {
    return (
      <ErrorState error={{ code: "upstream", message: "No story data." }} username={username} />
    );
  }

  if (mode === "analytics") {
    return <AnalyticsMode data={data} onBackToStory={() => setMode("story")} />;
  }

  return (
    <main className="story-shell relative flex min-h-dvh flex-col overflow-x-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        aria-hidden
        style={{
          background: `
            radial-gradient(900px 480px at 8% -5%, ${visual?.accent ?? "#d6ff3f"}22, transparent 55%),
            radial-gradient(700px 420px at 100% 10%, ${visual?.secondary ?? "#2457ff"}18, transparent 50%)
          `,
        }}
      />

      <div
        className={`relative flex min-h-dvh w-full max-w-full flex-1 flex-col overflow-x-hidden ${slideTheme(current)}`}
        onTouchStart={(event) => {
          touchX.current = event.changedTouches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          const start = touchX.current;
          const end = event.changedTouches[0]?.clientX;
          touchX.current = null;
          if (start == null || end == null) return;
          const delta = end - start;
          if (delta < -40) go(index + 1);
          if (delta > 40) go(index - 1);
        }}
      >
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col overflow-x-hidden px-4 pt-3 sm:px-6 lg:px-10 lg:pt-5">
          <div className="flex gap-1.5">
            {progress.map((item) => (
              <button
                key={item}
                type="button"
                aria-label={`Go to slide ${item + 1}`}
                onClick={() => go(item)}
                className="h-1 flex-1 bg-current/20 sm:h-1.5"
              >
                <span
                  className="block h-full bg-current transition-[width] duration-300"
                  style={{
                    width: item <= index ? "100%" : "0%",
                    background: item <= index ? visual?.accent : undefined,
                  }}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 py-3 lg:py-4">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/"
                className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70 sm:text-xs"
              >
                GitWrap
              </Link>
              <span className="hidden min-w-0 max-w-[42vw] truncate font-mono text-[11px] uppercase tracking-[0.16em] opacity-40 sm:inline">
                / {data.year} / @{data.profile.login}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <div className="flex overflow-hidden border border-current/25">
                <button
                  type="button"
                  aria-pressed
                  aria-label="Story mode"
                  title="Story"
                  className="bg-current/15 px-2 py-1.5"
                >
                  <IconStory className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMode("analytics")}
                  aria-label="Analytics mode"
                  title="Analytics"
                  className="px-2 py-1.5 opacity-70"
                >
                  <IconAnalytics className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
              </div>
              <button
                type="button"
                aria-pressed={soundOn}
                aria-label={soundOn ? "Mute sound" : "Enable sound"}
                title={soundOn ? "Sound on" : "Sound off"}
                onClick={() => setSoundOn((value) => !value)}
                className="p-1.5 opacity-70"
              >
                <IconSpeaker on={soundOn} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>
              <button
                type="button"
                aria-pressed={paused}
                aria-label={paused ? "Play story" : "Pause story"}
                title={paused ? "Play" : "Pause"}
                onClick={() => setPaused((value) => !value)}
                className="p-1.5 opacity-70"
              >
                {paused ? (
                  <IconPlay className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                ) : (
                  <IconPause className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => go(slides.length - 1)}
                aria-label="Open share studio"
                title="Share"
                className="p-1.5 opacity-70"
              >
                <IconShare className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>
            </div>
          </div>

          <div className="relative flex min-h-0 flex-1 flex-col overflow-x-hidden pb-5 lg:pb-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current}
                className="flex min-h-0 w-full max-w-full flex-1 flex-col overflow-x-hidden"
                initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.32 }}
              >
                {current === "finale" ? (
                  <Finale
                    data={data}
                    onReplay={() => go(0)}
                    onOpenAnalytics={() => setMode("analytics")}
                  />
                ) : (
                  <SlideView id={current} data={data} />
                )}
              </motion.div>
            </AnimatePresence>

            {!atFinale ? (
              <>
                <button
                  type="button"
                  aria-label="Previous slide"
                  className="absolute inset-y-0 left-0 z-10 w-[14%] sm:w-[10%] lg:w-[7%]"
                  onClick={() => go(index - 1)}
                />
                <button
                  type="button"
                  aria-label="Next slide"
                  className="absolute inset-y-0 right-0 z-10 w-[50%] sm:w-[36%] lg:w-[16%]"
                  onClick={() => go(index + 1)}
                />
              </>
            ) : null}
          </div>
        </div>
      </div>
    </main>
  );
}

function LoadingState({ username, year }: { username: string; year: number }) {
  const lines = [
    "Reading the contribution calendar",
    "Tracing peak weeks",
    "Mapping project universes",
    "Writing the year",
  ];
  const [line, setLine] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setLine((value) => (value + 1) % lines.length);
    }, 900);
    return () => window.clearInterval(timer);
  }, [lines.length]);

  return (
    <main className="story-shell flex min-h-dvh flex-col justify-between overflow-x-hidden px-6 py-8 lg:px-12">
      <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-acid">
        GitWrap / {year}
      </p>
      <div>
        <p className="font-serif text-3xl italic text-paper lg:text-4xl">Unwrapping</p>
        <h1 className="mt-2 font-display text-5xl font-extrabold tracking-[-0.05em] lg:text-7xl">
          @{username}
        </h1>
        <p className="mt-6 font-mono text-sm text-bone/70 sm:text-base">{lines[line]}…</p>
      </div>
      <div className="h-1 w-full bg-bone/10">
        <div className="h-full w-1/2 animate-pulse bg-acid" />
      </div>
    </main>
  );
}

function ErrorState({ error, username }: { error: WrapError; username: string }) {
  return (
    <main className="story-shell flex min-h-dvh flex-col justify-center overflow-x-hidden px-6 lg:px-12">
      <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-vermilion">
        {error.code.replace("_", " ")}
      </p>
      <h1 className="mt-4 max-w-3xl font-display text-5xl font-extrabold tracking-[-0.05em] lg:text-6xl">
        {error.code === "not_found"
          ? "No GitHub user by that name."
          : error.code === "rate_limited"
            ? "GitHub asked us to wait."
            : "This wrap could not be built."}
      </h1>
      <p className="mt-4 max-w-lg text-base leading-7 text-bone/70 sm:text-lg">
        {error.message}
        {error.resetAt ? ` Reset around ${formatReset(error.resetAt)}.` : ""}
      </p>
      <p className="mt-2 font-mono text-sm text-bone/50">@{username}</p>
      <Link
        href="/"
        className="mt-8 inline-flex w-fit bg-acid px-4 py-3 font-display font-bold text-ink"
      >
        Try another username
      </Link>
    </main>
  );
}
