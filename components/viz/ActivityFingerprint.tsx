"use client";

import { useEffect, useRef } from "react";
import type { ContributionDay, LanguageShare } from "@/lib/types";

/**
 * Organic topographic / contour visual fingerprint of annual activity.
 * Dense parallel contour lines warped by weekly cadence + language palette.
 */
export function ActivityFingerprint({
  days,
  languages,
  seed,
  className = "",
}: {
  days: ContributionDay[];
  languages: LanguageShare[];
  seed: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    let raf = 0;
    let alive = true;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const paint = () => {
      if (!alive) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, parent.clientWidth);
      const h = Math.max(1, parent.clientHeight);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Obsidian / slate field
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#0a0c12");
      bg.addColorStop(0.45, "#12161f");
      bg.addColorStop(1, "#0c1018");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const weeks = weekBuckets(days);
      const max = Math.max(1, ...weeks);
      const palette = languagePalette(languages);
      const rng = mulberry32(hashSeed(seed));
      const t = reduce ? 0 : (performance.now() / 1000) * 0.15;

      const lineCount = Math.min(64, Math.max(36, Math.floor(h / 14)));
      const ampBase = h * 0.055;

      for (let i = 0; i < lineCount; i++) {
        const y0 = (h * (i + 0.5)) / lineCount;
        const color = palette[i % palette.length]!;
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.15 + (i % 5 === 0 ? 0.55 : 0);
        ctx.globalAlpha = 0.35 + (i / lineCount) * 0.45;

        const steps = Math.ceil(w / 3);
        for (let s = 0; s <= steps; s++) {
          const x = (s / steps) * w;
          const weekIdx = Math.min(
            weeks.length - 1,
            Math.floor((s / steps) * Math.max(1, weeks.length)),
          );
          const intensity = weeks[weekIdx]! / max;
          const wave =
            Math.sin(x * 0.012 + i * 0.35 + t) * ampBase * (0.35 + intensity * 1.4) +
            Math.sin(x * 0.031 + i * 0.7 + t * 1.3) * ampBase * 0.45 * intensity +
            Math.sin(x * 0.07 + hashSeed(seed + i) * 0.001) * ampBase * 0.2 +
            (rng() - 0.5) * 1.2;
          const y = y0 + wave - intensity * ampBase * 0.8;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Peak highlight wash
      const peakIdx = weeks.indexOf(Math.max(...weeks));
      if (peakIdx >= 0 && weeks.length > 1) {
        const px = (peakIdx / (weeks.length - 1)) * w;
        const glow = ctx.createRadialGradient(px, h * 0.45, 8, px, h * 0.45, w * 0.28);
        glow.addColorStop(0, "rgba(214,255,63,0.14)");
        glow.addColorStop(1, "rgba(214,255,63,0)");
        ctx.globalAlpha = 1;
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.globalAlpha = 1;
      if (!reduce) raf = requestAnimationFrame(paint);
    };

    paint();
    const ro = new ResizeObserver(() => {
      if (!reduce) return;
      paint();
    });
    ro.observe(parent);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [days, languages, seed]);

  return (
    <canvas
      ref={ref}
      className={`absolute inset-0 h-full w-full ${className}`}
      aria-hidden
    />
  );
}

function weekBuckets(days: ContributionDay[]): number[] {
  if (!days.length) return Array.from({ length: 52 }, () => 0);
  const byWeek = new Map<string, number>();
  for (const day of days) {
    const d = new Date(`${day.date}T12:00:00Z`);
    const monday = new Date(d);
    const dow = (d.getUTCDay() + 6) % 7;
    monday.setUTCDate(d.getUTCDate() - dow);
    const key = monday.toISOString().slice(0, 10);
    byWeek.set(key, (byWeek.get(key) ?? 0) + day.count);
  }
  return [...byWeek.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([, v]) => v);
}

function languagePalette(languages: LanguageShare[]): string[] {
  const base = languages
    .slice(0, 6)
    .map((l) => l.color)
    .filter((c): c is string => Boolean(c));
  const fallback = ["#7b6cff", "#3d6bf3", "#d6ff3f", "#e4572e", "#5ec8ff", "#c4b5fd"];
  return [...base, ...fallback].slice(0, 8);
}

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a: number) {
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
