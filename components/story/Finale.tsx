"use client";

import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import type { WrapData } from "@/lib/types";
import {
  SHARE_SIZES,
  ShareCard,
  type ShareFormat,
} from "@/components/share/ShareCards";

const DOWNLOADS: { format: ShareFormat; label: string; ratio: string }[] = [
  { format: "square", label: "Square", ratio: "1:1" },
  { format: "story", label: "Story", ratio: "9:16" },
  { format: "landscape", label: "Landscape", ratio: "1.91:1" },
];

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
    <div className="flex h-full flex-col gap-3 overflow-y-auto no-scrollbar">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-acid">
          Shareable summary
        </p>
        <button
          type="button"
          onClick={onReplay}
          className="font-mono text-[11px] uppercase tracking-[0.18em] text-bone/70"
        >
          Replay story
        </button>
      </div>

      <PosterPreview data={data} />

      <div className="grid grid-cols-3 gap-2">
        {DOWNLOADS.map(({ format, label, ratio }) => (
          <button
            key={format}
            type="button"
            onClick={() => download(format)}
            disabled={busy !== null}
            aria-label={`Download ${label} ${ratio} PNG`}
            className="border border-bone/25 px-1 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-bone hover:border-acid"
          >
            <span className="block">{busy === format ? "Rendering…" : `↓ ${label}`}</span>
            <span className="block text-bone/55">{ratio}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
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
          className="border border-bone/25 px-3 py-2 font-display text-sm font-bold"
        >
          Share
        </button>
      </div>

      <p className="text-center font-mono text-[10px] leading-4 text-bone/50">
        {data.dataMode === "public"
          ? "Public GitHub data only."
          : data.includesPrivate
            ? "Includes private contribution counts from your signed-in account."
            : "Authenticated GitHub API."}
      </p>

      <div className="pointer-events-none fixed left-[-10000px] top-0" aria-hidden>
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

/** Scales the real export card into the free space, using the tall layout on tall screens. */
function PosterPreview({ data }: { data: WrapData }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const node = areaRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setArea({ width, height });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const format: ShareFormat = area.height > area.width * 1.35 ? "story" : "square";
  const size = SHARE_SIZES[format];
  const scale = Math.min(area.width / size.width, area.height / size.height);

  return (
    <div ref={areaRef} className="flex min-h-[280px] flex-1 items-center justify-center">
      {scale > 0 ? (
        <div
          data-testid="poster-preview"
          className="overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
          style={{ width: size.width * scale, height: size.height * scale }}
        >
          <div style={{ width: size.width, transform: `scale(${scale})`, transformOrigin: "top left" }}>
            <ShareCard data={data} format={format} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
