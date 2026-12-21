"use client";

import { useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { formatNumber } from "@/lib/format";
import type { WrapData } from "@/lib/types";
import {
  SHARE_SIZES,
  ShareCard,
  type ShareFormat,
} from "@/components/share/ShareCards";

export function Finale({
  data,
  onReplay,
}: {
  data: WrapData;
  onReplay: () => void;
}) {
  const [busy, setBusy] = useState<ShareFormat | null>(null);
  const [copied, setCopied] = useState(false);
  const squareRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  const landscapeRef = useRef<HTMLDivElement>(null);
  const refs = {
    square: squareRef,
    story: storyRef,
    landscape: landscapeRef,
  };

  const shareUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    return window.location.href;
  }, []);

  async function download(format: ShareFormat) {
    const node = refs[format].current;
    if (!node) return;
    setBusy(format);
    try {
      await document.fonts.ready;
      const dataUrl = await toPng(node, {
        cacheBust: true,
        pixelRatio: 1,
        width: SHARE_SIZES[format].width,
        height: SHARE_SIZES[format].height,
      });
      const link = document.createElement("a");
      link.download = `gitwrap-${data.profile.login}-${data.year}-${format}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setBusy(null);
    }
  }

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  async function nativeShare() {
    if (navigator.share) {
      await navigator.share({
        title: `${data.profile.login}'s ${data.year} GitWrap`,
        text: `My ${data.year} on GitHub, wrapped.`,
        url: window.location.href,
      });
      return;
    }
    await copyLink();
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto no-scrollbar">
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-acid">
        Shareable summary
      </p>
      <div className="mt-4 flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={data.profile.avatarUrl}
          alt=""
          className="h-14 w-14 border-2 border-acid object-cover"
        />
        <div>
          <h2 className="font-display text-3xl font-extrabold leading-none">
            {data.profile.name || data.profile.login}
          </h2>
          <p className="mt-1 font-mono text-sm text-acid">
            @{data.profile.login} · {data.year}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <SummaryStat
          label="Contributions"
          value={
            data.contributions.total == null
              ? "—"
              : formatNumber(data.contributions.total)
          }
        />
        {data.rhythm?.longestStreak ? (
          <SummaryStat label="Longest streak" value={`${data.rhythm.longestStreak}d`} />
        ) : null}
        {data.languages[0] ? (
          <SummaryStat label="Top language" value={data.languages[0].name} />
        ) : null}
        <SummaryStat label="Archetype" value={data.archetype.title} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {(["square", "story", "landscape"] as ShareFormat[]).map((format) => (
          <button
            key={format}
            type="button"
            onClick={() => download(format)}
            className="border border-bone/20 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-bone"
          >
            {busy === format ? "Rendering…" : `PNG ${format}`}
          </button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={copyLink}
          className="bg-acid px-3 py-2 font-display text-sm font-bold text-ink"
        >
          {copied ? "Copied" : "Copy link"}
        </button>
        <button
          type="button"
          onClick={nativeShare}
          className="border border-bone/20 px-3 py-2 font-display text-sm font-bold"
        >
          Share
        </button>
      </div>

      <button
        type="button"
        onClick={onReplay}
        className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-bone/60"
      >
        Replay story
      </button>

      <p className="mt-4 font-mono text-[10px] leading-5 text-bone/45">
        {data.dataMode === "public"
          ? "Public GitHub data only."
          : data.includesPrivate
            ? "Includes private contribution counts from your signed-in account."
            : "Authenticated GitHub API."}{" "}
        {shareUrl ? "" : ""}
      </p>

      <div className="pointer-events-none fixed left-[-10000px] top-0">
        <div ref={squareRef}>
          <ShareCard data={data} format="square" />
        </div>
        <div ref={storyRef}>
          <ShareCard data={data} format="story" />
        </div>
        <div ref={landscapeRef}>
          <ShareCard data={data} format="landscape" />
        </div>
      </div>
    </div>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-t border-bone/20 pt-2">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone/55">
        {label}
      </p>
      <p className="mt-1 font-display text-xl font-bold">{value}</p>
    </div>
  );
}
