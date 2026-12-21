"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { formatReset } from "@/lib/format";
import type { SlideId, WrapData, WrapError } from "@/lib/types";
import { Finale } from "./Finale";
import { SlideView, slideTheme } from "./slides";

const SLIDE_MS = 7000;

export function WrapExperience({
  username,
  year,
}: {
  username: string;
  year: number;
}) {
  const reduceMotion = useReducedMotion();

  const [data, setData] = useState<WrapData | null>(null);
  const [error, setError] = useState<WrapError | null>(null);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);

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

  const go = useCallback(
    (next: number) => {
      if (!slides.length) return;
      setIndex(Math.max(0, Math.min(slides.length - 1, next)));
    },
    [slides.length],
  );

  useEffect(() => {
    if (!data || paused || atFinale || reduceMotion) return;
    const timer = window.setTimeout(() => go(index + 1), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [data, paused, atFinale, index, go, reduceMotion]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight") go(index + 1);
      if (event.key === "ArrowLeft") go(index - 1);
      if (event.key === " ") {
        event.preventDefault();
        setPaused((value) => !value);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  const progress = useMemo(() => slides.map((_, i) => i), [slides]);

  if (loading) return <LoadingState username={username} year={year} />;
  if (error) return <ErrorState error={error} username={username} />;
  if (!data || !current) return <ErrorState error={{ code: "upstream", message: "No story data." }} username={username} />;

  return (
    <main className="story-shell flex min-h-dvh items-center justify-center lg:p-8">
      <div
        className={`relative flex h-dvh w-full flex-col overflow-hidden lg:h-[min(920px,calc(100dvh-3rem))] lg:w-[min(760px,92vw)] lg:border lg:border-bone/15 lg:shadow-[0_30px_80px_rgba(0,0,0,0.45)] ${slideTheme(current)}`}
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
        <div className="flex gap-1 px-4 pt-4">
          {progress.map((item) => (
            <button
              key={item}
              type="button"
              aria-label={`Go to slide ${item + 1}`}
              onClick={() => go(item)}
              className="h-1 flex-1 bg-current/20"
            >
              <span
                className="block h-full bg-current"
                style={{ width: item < index ? "100%" : item === index ? "100%" : "0%" }}
              />
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/" className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">
            GitWrap
          </Link>
          <div className="flex gap-3 font-mono text-[11px] uppercase tracking-[0.16em] opacity-70">
            <button
              type="button"
              aria-pressed={paused}
              aria-label={paused ? "Play story" : "Pause story"}
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? "Play" : "Pause"}
            </button>
            <button type="button" onClick={() => go(slides.length - 1)}>
              Summary
            </button>
          </div>
        </div>

        <div className="relative min-h-0 flex-1 px-5 pb-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={current}
              className="h-full"
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -12 }}
              transition={{ duration: 0.35 }}
            >
              {current === "finale" ? (
                <Finale data={data} onReplay={() => go(0)} />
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
                className="absolute inset-y-0 left-0 z-10 w-1/3"
                onClick={() => go(index - 1)}
              />
              <button
                type="button"
                aria-label="Next slide"
                className="absolute inset-y-0 right-0 z-10 w-2/3"
                onClick={() => go(index + 1)}
              />
            </>
          ) : null}
        </div>
      </div>
    </main>
  );
}

function LoadingState({ username, year }: { username: string; year: number }) {
  const lines = [
    "Reading the contribution calendar",
    "Counting streaks",
    "Sorting languages",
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
    <main className="story-shell flex min-h-dvh flex-col justify-between px-6 py-8">
      <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-acid">
        GitWrap / {year}
      </p>
      <div>
        <p className="font-serif text-3xl italic text-paper">Unwrapping</p>
        <h1 className="mt-2 font-display text-5xl font-extrabold tracking-[-0.05em]">
          @{username}
        </h1>
        <p className="mt-6 font-mono text-sm text-bone/70">{lines[line]}…</p>
      </div>
      <div className="h-1 w-full bg-bone/10">
        <div className="h-full w-1/2 animate-pulse bg-acid" />
      </div>
    </main>
  );
}

function ErrorState({ error, username }: { error: WrapError; username: string }) {
  return (
    <main className="story-shell flex min-h-dvh flex-col justify-center px-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-vermilion">
        {error.code.replace("_", " ")}
      </p>
      <h1 className="mt-4 max-w-xl font-display text-5xl font-extrabold tracking-[-0.05em]">
        {error.code === "not_found"
          ? "No GitHub user by that name."
          : error.code === "rate_limited"
            ? "GitHub asked us to wait."
            : "This wrap could not be built."}
      </h1>
      <p className="mt-4 max-w-lg text-base leading-7 text-bone/70">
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
