"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import type { TwinApiResponse } from "@/lib/twin";
import { formatNumber } from "@/lib/format";

export function useCodingTwin(username: string, year: number) {
  const requestKey = `${username.toLowerCase()}:${year}`;
  const [state, setState] = useState<{
    key: string;
    data: TwinApiResponse | { status: "loading" };
  }>({ key: "", data: { status: "loading" } });

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/twin?username=${encodeURIComponent(username)}&year=${year}`)
      .then(async (res) => {
        const json = (await res.json()) as TwinApiResponse;
        if (!cancelled) setState({ key: requestKey, data: json });
      })
      .catch(() => {
        if (!cancelled) {
          setState({
            key: requestKey,
            data: {
              status: "unavailable",
              poolSize: 0,
              methodology:
                "Coding Twin matches you to another real GitWrap developer using cosine similarity on language DNA, monthly rhythm, and weekly cadence, plus archetype / PR-ratio proximity and a modest activity-scale term. Scores are bounded 0–100% and never fabricated.",
              message: "Could not reach the twin pool.",
            },
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [username, year, requestKey]);

  return state.key === requestKey ? state.data : { status: "loading" as const };
}

export function CodingTwinCard({
  username,
  year,
  variant = "story",
}: {
  username: string;
  year: number;
  variant?: "story" | "analytics";
}) {
  const twin = useCodingTwin(username, year);
  const reduceMotion = useReducedMotion();
  const analytics = variant === "analytics";

  if (twin.status === "loading") {
    return (
      <div
        className={
          analytics
            ? "border border-bone/15 p-5 font-mono text-sm text-bone/60"
            : "flex min-h-[40vh] flex-1 items-center justify-center font-mono text-sm uppercase tracking-[0.16em] text-bone/50"
        }
      >
        Finding your Coding Twin…
      </div>
    );
  }

  if (twin.status === "unconfigured") {
    return (
      <EmptyTwin
        analytics={analytics}
        title="Twin pool not connected"
        body="Coding Twin needs a Google Sheet of wrapped developers. Until credentials are configured, this chapter stays honest — no fabricated matches."
      />
    );
  }

  if (twin.status === "unavailable") {
    return (
      <EmptyTwin
        analytics={analytics}
        title="Twin pool briefly unavailable"
        body={twin.message ?? "We could not reach the twin pool. Your wrap is unaffected."}
      />
    );
  }

  if (twin.status === "early_pool") {
    return (
      <EmptyTwin
        analytics={analytics}
        title="You're first in the pool"
        body="Share GitWrap so more developers land here — your Coding Twin appears as soon as another real wrap joins the year."
        meta={`Pool size · ${twin.poolSize}`}
      />
    );
  }

  const { twin: match, poolSize } = twin;
  const dim = match.dimensions;

  return (
    <motion.div
      className={
        analytics
          ? "space-y-4 border border-bone/15 p-5"
          : "flex min-h-0 w-full flex-1 flex-col gap-4"
      }
      initial={reduceMotion ? false : { opacity: 0.85, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
    >
      <div
        className={
          analytics
            ? "flex flex-col gap-4 sm:flex-row sm:items-center"
            : "grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center"
        }
      >
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={match.avatarUrl}
            alt=""
            className="h-20 w-20 shrink-0 border-2 border-acid object-cover sm:h-24 sm:w-24"
          />
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-acid">
              {match.matchPercent}% match · pool {poolSize}
            </p>
            <p className="mt-1 truncate font-display text-2xl font-extrabold tracking-[-0.04em] sm:text-3xl">
              @{match.username}
            </p>
            <p className="mt-1 font-serif italic text-bone/75">
              {match.displayName}
              {match.archetypeName ? ` · ${match.archetypeName}` : ""}
            </p>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-bone/55">
              {formatNumber(match.totalContributions)} contributions
              {match.topLanguages[0] ? ` · ${match.topLanguages.slice(0, 3).join(" · ")}` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {match.sharedTraits.map((trait) => (
            <div
              key={trait.label}
              className="border border-bone/20 px-3 py-2"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-vermilion">
                {trait.label}
              </p>
              <p className="mt-1 text-sm leading-5 text-bone/85">{trait.detail}</p>
            </div>
          ))}
          <Link
            href={`/u/${encodeURIComponent(match.username)}?year=${year}`}
            className="mt-1 inline-flex w-fit items-center gap-2 border border-acid bg-acid px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition hover:bg-bone"
          >
            Open their wrap →
          </Link>
        </div>
      </div>

      {analytics ? (
        <div className="space-y-3 border-t border-bone/15 pt-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone/50">
            Similarity breakdown
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ["Language DNA", dim.languageDna],
                ["Monthly rhythm", dim.monthlyRhythm],
                ["Weekly cadence", dim.weeklyCadence],
                ["Builder style", dim.builderStyle],
                ["Activity scale", dim.activityScale],
              ] as const
            ).map(([label, value]) => (
              <li key={label} className="flex items-baseline justify-between gap-3 font-mono text-xs">
                <span className="text-bone/70">{label}</span>
                <span className="text-acid">{Math.round(value * 100)}%</span>
              </li>
            ))}
          </ul>
          <p className="font-serif text-sm italic leading-6 text-bone/65">{twin.methodology}</p>
        </div>
      ) : null}
    </motion.div>
  );
}

function EmptyTwin({
  analytics,
  title,
  body,
  meta,
}: {
  analytics: boolean;
  title: string;
  body: string;
  meta?: string;
}) {
  return (
    <div
      className={
        analytics
          ? "border border-bone/15 p-5"
          : "flex min-h-[36vh] flex-1 flex-col justify-center gap-3 border border-bone/20 px-4 py-6"
      }
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone/50">
        Coding Twin
      </p>
      <h2 className="font-display text-2xl font-extrabold tracking-[-0.04em] sm:text-3xl">
        {title}
      </h2>
      <p className="max-w-xl font-serif text-base italic leading-6 text-bone/75">{body}</p>
      {meta ? (
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-acid">{meta}</p>
      ) : null}
    </div>
  );
}
