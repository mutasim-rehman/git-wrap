"use client";

import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import type { WrapData } from "@/lib/types";
import {
  SHARE_SIZES,
  ShareCard,
  type ShareFormat,
} from "@/components/share/ShareCards";
import { wrapContributionTotal } from "@/lib/wrap/totals";
import { formatNumber } from "@/lib/format";
import { archetypeVisual } from "@/lib/visual/archetypeTheme";

const DOWNLOADS: { format: ShareFormat; label: string; ratio: string }[] = [
  { format: "square", label: "Square", ratio: "1:1" },
  { format: "story", label: "Story", ratio: "9:16" },
  { format: "landscape", label: "Landscape", ratio: "1.91:1" },
];

export function Finale({
  data,
  onReplay,
  onOpenAnalytics,
}: {
  data: WrapData;
  onReplay: () => void;
  onOpenAnalytics: () => void;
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
  const visual = archetypeVisual(data.archetype.id);
  const highlights = data.narrative.posterHighlights;
  const total = wrapContributionTotal(data);

  async function download(format: ShareFormat) {
    const node = refs[format].current;
    if (!node) return;
    setBusy(format);
    try {
      await document.fonts.ready;
      const img = node.querySelector("img");
      if (img && !img.complete) {
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        });
      }
      const dataUrl = await toPng(node, {
        cacheBust: true,
        pixelRatio: 1,
        width: SHARE_SIZES[format].width,
        height: SHARE_SIZES[format].height,
        skipFonts: false,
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
        text: highlights[0]
          ? `${highlights[0].value} — ${highlights[0].label}`
          : `My ${data.year} on GitHub, wrapped.`,
        url: window.location.href,
      });
      return;
    }
    await copyLink();
  }

  return (
    <div className="flex h-full min-h-0 w-full max-w-full flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto no-scrollbar lg:overflow-hidden">
      <p
        className="shrink-0 font-mono text-[11px] uppercase tracking-[0.28em] lg:hidden"
        style={{ color: visual.accent }}
      >
        Your {data.year} poster
      </p>

      <div className="grid min-h-0 w-full max-w-full flex-1 gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(260px,0.8fr)] lg:items-center lg:gap-10">
        <div className="order-2 flex h-full min-h-0 w-full max-w-full flex-col justify-center overflow-x-hidden lg:order-1">
          <PosterPreview data={data} />
        </div>

        <div className="order-1 flex w-full max-w-full shrink-0 flex-col justify-center gap-4 overflow-x-hidden lg:order-2">
          <p
            className="hidden font-mono text-[11px] uppercase tracking-[0.28em] lg:block"
            style={{ color: visual.accent }}
          >
            Shareable discovery
          </p>

          <div className="border-l-2 pl-4" style={{ borderColor: visual.accent }}>
            <p className="font-display text-3xl font-extrabold leading-none tracking-[-0.04em] sm:text-4xl">
              @{data.profile.login}
            </p>
            <p className="mt-2 font-serif text-lg italic text-paper sm:text-xl">
              {data.archetype.title} · {data.year}
            </p>
            {total != null ? (
              <p className="mt-2 font-mono text-sm text-bone/70">
                {formatNumber(total)} verified contributions
              </p>
            ) : null}
          </div>

          {highlights.length > 0 ? (
            <ul className="space-y-3">
              {highlights.map((item) => (
                <li key={item.label} className="border-t border-bone/15 pt-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] opacity-60">
                    {item.label}
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                    {item.value}
                  </p>
                  <p className="font-serif text-sm italic text-bone/75">{item.detail}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="font-serif text-lg italic text-paper">{data.narrative.identityNarrative}</p>
          )}

          <div className="grid w-full max-w-full grid-cols-3 gap-2">
            {DOWNLOADS.map(({ format, label, ratio }) => (
              <button
                key={format}
                type="button"
                onClick={() => download(format)}
                disabled={busy !== null}
                aria-label={`Download ${label} ${ratio} PNG`}
                className="border border-bone/25 px-1 py-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-bone hover:border-acid sm:text-[11px]"
              >
                <span className="block">{busy === format ? "Rendering…" : `↓ ${label}`}</span>
                <span className="block text-bone/55">{ratio}</span>
              </button>
            ))}
          </div>

          <div className="grid w-full max-w-full grid-cols-2 gap-2">
            <button
              type="button"
              onClick={copyLink}
              className="bg-acid px-3 py-3 font-display text-sm font-bold text-ink sm:text-base"
            >
              {copied ? "Copied" : "Copy link"}
            </button>
            <button
              type="button"
              onClick={nativeShare}
              className="border border-bone/25 px-3 py-3 font-display text-sm font-bold sm:text-base"
            >
              Share
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenAnalytics}
            className="self-start border border-acid/40 bg-acid/10 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-acid"
          >
            Open detailed analytics
          </button>

          <button
            type="button"
            onClick={onReplay}
            className="self-start font-mono text-[11px] uppercase tracking-[0.18em] text-bone/70 underline decoration-bone/30 underline-offset-4"
          >
            Replay story
          </button>

          <p className="font-mono text-[10px] leading-4 text-bone/50 sm:text-[11px]">
            {data.dataMode === "public"
              ? "Public GitHub data only."
              : data.includesPrivate
                ? "Includes private contribution counts from your signed-in account."
                : "Authenticated GitHub API."}
          </p>
        </div>
      </div>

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

function PosterPreview({ data }: { data: WrapData }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ width: 320, height: 320 });

  useEffect(() => {
    const node = areaRef.current;
    if (!node) return;
    const measure = () => {
      const { width, height } = node.getBoundingClientRect();
      if (width > 0 && height > 0) setArea({ width, height });
    };
    measure();
    const observer = new ResizeObserver(() => measure());
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const format: ShareFormat = "square";
  const size = SHARE_SIZES[format];
  const scale = Math.max(0.1, Math.min(area.width / size.width, area.height / size.height, 1));

  return (
    <div
      ref={areaRef}
      className="flex min-h-[260px] w-full max-w-full flex-1 items-center justify-center overflow-x-hidden sm:min-h-[320px] lg:min-h-[480px]"
    >
      <div
        data-testid="poster-preview"
        className="max-w-full overflow-hidden shadow-[0_28px_70px_rgba(0,0,0,0.65)]"
        style={{ width: size.width * scale, height: size.height * scale }}
      >
        <div
          style={{
            width: size.width,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          <ShareCard data={data} format={format} />
        </div>
      </div>
    </div>
  );
}
