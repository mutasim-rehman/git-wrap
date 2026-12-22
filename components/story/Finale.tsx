"use client";

import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import type { WrapData } from "@/lib/types";
import {
  SHARE_SIZES,
  ShareCard,
  shareVerifiedTotal,
  type ShareArtifact,
  type ShareFormat,
} from "@/components/share/ShareCards";
import { SHARE_ARTIFACT_LABELS } from "@/lib/share/types";
import { formatNumber } from "@/lib/format";
import { archetypeVisual } from "@/lib/visual/archetypeTheme";
import { buildWrapReportSnapshot } from "@/lib/wrap/snapshot";

const FORMATS: { format: ShareFormat; label: string; ratio: string }[] = [
  { format: "square", label: "Square", ratio: "1:1" },
  { format: "story", label: "Story", ratio: "9:16" },
  { format: "landscape", label: "Landscape", ratio: "1.91:1" },
];

const ARTIFACTS: ShareArtifact[] = ["year", "identity", "discovery", "achievement"];

export function Finale({
  data,
  onReplay,
  onOpenAnalytics,
}: {
  data: WrapData;
  onReplay: () => void;
  onOpenAnalytics: () => void;
}) {
  const [artifact, setArtifact] = useState<ShareArtifact>("year");
  const [format, setFormat] = useState<ShareFormat>("square");
  const [achievementId, setAchievementId] = useState(data.achievements[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const visual = archetypeVisual(data.archetype.id);
  const snapshot = buildWrapReportSnapshot(data);
  const total = shareVerifiedTotal(data);

  async function download() {
    const node = exportRef.current;
    if (!node) return;
    setBusy(true);
    try {
      await document.fonts.ready;
      const dataUrl = await toPng(node, {
        cacheBust: true,
        pixelRatio: 1,
        width: SHARE_SIZES[format].width,
        height: SHARE_SIZES[format].height,
        skipFonts: false,
      });
      const link = document.createElement("a");
      link.download = `gitwrap-${data.profile.login}-${data.year}-${artifact}-${format}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setBusy(false);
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
        text: `${data.archetype.title} · ${total != null ? formatNumber(total) : ""} verified contributions`,
        url: window.location.href,
      });
      return;
    }
    await copyLink();
  }

  return (
    <div className="flex h-full min-h-0 w-full max-w-full flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto no-scrollbar">
      <div className="shrink-0">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em]" style={{ color: visual.accent }}>
          Share studio
        </p>
        <h2 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
          Collectible artwork
        </h2>
        <p className="mt-1 font-serif text-base italic text-bone/75 sm:text-lg">
          Four shareable artifacts · three aspect ratios · one snapshot total
          {total != null ? ` (${formatNumber(total)})` : ""}
        </p>
      </div>

      <div className="grid min-h-0 w-full max-w-full flex-1 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)] lg:items-start">
        <div className="order-2 flex min-h-0 w-full flex-col lg:order-1">
          <StudioPreview
            data={data}
            artifact={artifact}
            format={format}
            achievementId={achievementId}
          />
        </div>

        <div className="order-1 flex w-full max-w-full flex-col gap-4 overflow-x-hidden lg:order-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone/55">Artwork</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {ARTIFACTS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setArtifact(id)}
                  className={`border px-2 py-2.5 text-left font-mono text-[10px] uppercase tracking-[0.1em] sm:text-[11px] ${
                    artifact === id
                      ? "border-acid bg-acid/15 text-acid"
                      : "border-bone/25 text-bone/80"
                  }`}
                >
                  {SHARE_ARTIFACT_LABELS[id]}
                </button>
              ))}
            </div>
          </div>

          {artifact === "achievement" && data.achievements.length > 0 ? (
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone/55">
                Patch
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {data.achievements.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAchievementId(item.id)}
                    className={`border px-2 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] ${
                      achievementId === item.id
                        ? "border-acid bg-acid/15 text-acid"
                        : "border-bone/25"
                    }`}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone/55">Format</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {FORMATS.map((item) => (
                <button
                  key={item.format}
                  type="button"
                  onClick={() => setFormat(item.format)}
                  className={`border px-1 py-2 font-mono text-[10px] uppercase tracking-[0.1em] ${
                    format === item.format
                      ? "border-acid bg-acid/15 text-acid"
                      : "border-bone/25"
                  }`}
                >
                  <span className="block">{item.label}</span>
                  <span className="block opacity-60">{item.ratio}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={download}
            disabled={busy}
            className="bg-acid px-4 py-3 font-display text-base font-bold text-ink"
          >
            {busy ? "Rendering…" : `↓ Download ${SHARE_ARTIFACT_LABELS[artifact]} PNG`}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={copyLink}
              className="border border-bone/25 px-3 py-3 font-display text-sm font-bold"
            >
              {copied ? "Copied" : "Copy link"}
            </button>
            <button
              type="button"
              onClick={nativeShare}
              className="border border-bone/25 px-3 py-3 font-display text-sm font-bold"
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

          <p className="font-mono text-[10px] leading-4 text-bone/50">
            Snapshot {snapshot.window.fromDate} → {snapshot.window.toDate}
            {snapshot.provenance.includesPrivateContributions
              ? " · includes private contribution counts"
              : " · public-safe share"}
            {total != null ? ` · ${formatNumber(total)} verified` : ""}
          </p>
        </div>
      </div>

      <div className="pointer-events-none fixed left-[-10000px] top-0" aria-hidden>
        <div ref={exportRef}>
          <ShareCard
            data={data}
            format={format}
            artifact={artifact}
            achievementId={achievementId}
          />
        </div>
      </div>
    </div>
  );
}

function StudioPreview({
  data,
  artifact,
  format,
  achievementId,
}: {
  data: WrapData;
  artifact: ShareArtifact;
  format: ShareFormat;
  achievementId: string;
}) {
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

  const size = SHARE_SIZES[format];
  const scale = Math.max(
    0.08,
    Math.min(area.width / size.width, area.height / size.height, 1),
  );

  return (
    <div
      ref={areaRef}
      className="flex min-h-[280px] w-full max-w-full flex-1 items-center justify-center overflow-x-hidden sm:min-h-[340px] lg:min-h-[520px]"
    >
      <div
        data-testid="share-studio-preview"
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
          <ShareCard
            data={data}
            format={format}
            artifact={artifact}
            achievementId={achievementId}
          />
        </div>
      </div>
    </div>
  );
}
