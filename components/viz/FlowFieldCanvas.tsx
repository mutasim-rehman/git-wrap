"use client";

import { useEffect, useRef } from "react";
import type { ContributionDay } from "@/lib/types";
import { hashSeed, mulberry32 } from "@/lib/visual/fingerprintArt";

const FALLBACK_PALETTE = [
  "#c45c26",
  "#e8c547",
  "#2457ff",
  "#0c0b09",
  "#d6ff3f",
  "#ff4a2a",
] as const;

type FlowFieldCanvasProps = {
  days: ContributionDay[];
  languages?: { name: string; share: number; color: string | null }[];
  seed?: string;
  className?: string;
};

/** Inline 2D value noise (smooth, no external deps). */
function makeValueNoise(seed: number) {
  const rand = mulberry32(seed);
  const perm = new Uint8Array(512);
  const grad: [number, number][] = [];
  for (let i = 0; i < 256; i += 1) {
    perm[i] = i;
    const a = rand() * Math.PI * 2;
    grad[i] = [Math.cos(a), Math.sin(a)];
  }
  for (let i = 255; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = perm[i];
    perm[i] = perm[j];
    perm[j] = tmp;
  }
  for (let i = 0; i < 256; i += 1) perm[i + 256] = perm[i];

  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a: number, b: number, t: number) => a + t * (b - a);
  const dot = (g: [number, number], x: number, y: number) => g[0] * x + g[1] * y;

  return (x: number, y: number) => {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);
    const aa = perm[xi] + yi;
    const ab = perm[xi] + yi + 1;
    const ba = perm[xi + 1] + yi;
    const bb = perm[xi + 1] + yi + 1;
    const n00 = dot(grad[perm[aa] & 255], xf, yf);
    const n10 = dot(grad[perm[ba] & 255], xf - 1, yf);
    const n01 = dot(grad[perm[ab] & 255], xf, yf - 1);
    const n11 = dot(grad[perm[bb] & 255], xf - 1, yf - 1);
    const nx = lerp(n00, n10, u);
    const ny = lerp(n01, n11, u);
    return lerp(nx, ny, v) * 0.5 + 0.5;
  };
}

function cadenceProfile(days: ContributionDay[]) {
  const n = Math.max(days.length, 1);
  const weights = days.map((d) => (d.count > 0 ? d.count : d.level * 0.35 + 0.08));
  const total = weights.reduce((s, w) => s + w, 0) || 1;
  const density = total / n;
  const peak = days.reduce((m, d) => Math.max(m, d.count || d.level), 0);
  const active = days.filter((d) => d.count > 0 || d.level > 0).length / n;
  return { density, peak, active, weights };
}

function pickPalette(
  languages: FlowFieldCanvasProps["languages"],
): string[] {
  if (languages?.length) {
    const sorted = [...languages].sort((a, b) => b.share - a.share).slice(0, 5);
    const fromLang = sorted
      .map((l) => l.color)
      .filter((c): c is string => Boolean(c));
    const base = fromLang.length >= 2 ? fromLang : [...FALLBACK_PALETTE];
    return [...base, FALLBACK_PALETTE[1], FALLBACK_PALETTE[5]];
  }
  return [...FALLBACK_PALETTE];
}

export function FlowFieldCanvas({
  days,
  languages,
  seed = "gitwrap-flow",
  className = "",
}: FlowFieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);
  const reduceMotionRef = useRef(false);

  useEffect(() => {
    reduceMotionRef.current =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const noiseSeed = hashSeed(seed);
    const noise = makeValueNoise(noiseSeed);
    const noise2 = makeValueNoise(noiseSeed ^ 0x9e3779b9);
    const { density, peak, active, weights } = cadenceProfile(days);
    const palette = pickPalette(languages);
    const particleCount = Math.floor(180 + density * 420 + active * 120);
    const ribbonThickness = 0.85 + Math.min(peak, 40) * 0.04;
    const curvature = 0.55 + active * 0.65;

    const rand = mulberry32(hashSeed(`${seed}|particles`));
    const particles = Array.from({ length: particleCount }, () => ({
      x: rand(),
      y: rand(),
      age: rand() * 200,
      color: palette[Math.floor(rand() * palette.length)] ?? palette[0],
      speed: 0.003 + rand() * 0.004 * (1 + density),
    }));

    let w = 0;
    let h = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = parent.getBoundingClientRect();
      w = Math.max(1, Math.floor(rect.width));
      h = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };

    const ro = new ResizeObserver(resize);
    ro.observe(parent);
    resize();

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let time = 0;
    const staticTime = 12.7;

    const fieldAngle = (x: number, y: number, t: number) => {
      const nx = x * 0.0022 + t * 0.08;
      const ny = y * 0.0022 + t * 0.06;
      const n1 = noise(nx, ny) * Math.PI * 2;
      const n2 = noise2(nx * 1.7, ny * 1.3) * Math.PI;
      const dayIdx = Math.floor((x / w) * Math.min(days.length, 365)) % Math.max(days.length, 1);
      const levelBoost = (days[dayIdx]?.level ?? 0) * 0.22;
      return n1 * curvature + n2 * 0.4 + levelBoost;
    };

    const drawGrain = () => {
      ctx.save();
      ctx.globalAlpha = 0.09;
      const step = 4 * dpr;
      for (let gy = 0; gy < h * dpr; gy += step) {
        for (let gx = 0; gx < w * dpr; gx += step) {
          const v = ((gx * 7 + gy * 13) % 17) / 17;
          if (v > 0.55) {
            ctx.fillStyle = v > 0.72 ? "#f3eee4" : "#0c0b09";
            ctx.fillRect(gx, gy, 1, 1);
          }
        }
      }
      ctx.restore();
    };

    const drawHalftone = () => {
      ctx.save();
      ctx.globalAlpha = 0.045;
      const r = 1.2 * dpr;
      const spacing = 14 * dpr;
      for (let cy = spacing / 2; cy < h * dpr; cy += spacing) {
        for (let cx = spacing / 2; cx < w * dpr; cx += spacing) {
          const t = noise(cx * 0.01, cy * 0.01);
          ctx.beginPath();
          ctx.arc(cx, cy, r * (0.4 + t * 0.6), 0, Math.PI * 2);
          ctx.fillStyle = "#0c0b09";
          ctx.fill();
        }
      }
      ctx.restore();
    };

    const paint = (t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#f3eee4";
      ctx.fillRect(0, 0, w, h);

      const trails = reduceMotionRef.current ? 1 : 3;
      for (let pass = 0; pass < trails; pass += 1) {
        particles.forEach((p, i) => {
          const px = p.x * w;
          const py = p.y * h;
          const angle = fieldAngle(px, py, t + pass * 0.02);
          const step = p.speed * w * (0.6 + (weights[i % weights.length] ?? 1) * 0.15);
          const nx = px + Math.cos(angle) * step;
          const ny = py + Math.sin(angle) * step;
          p.x = nx / w;
          p.y = ny / h;
          if (p.x < 0) p.x += 1;
          if (p.x > 1) p.x -= 1;
          if (p.y < 0) p.y += 1;
          if (p.y > 1) p.y -= 1;
          p.age += 1;

          const lw = ribbonThickness * (0.7 + (i % 5) * 0.12);
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = reduceMotionRef.current ? 0.35 : 0.12 + (pass === 0 ? 0.08 : 0.04);
          ctx.lineWidth = lw;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(nx, ny);
          ctx.stroke();
        });
      }

      ctx.globalAlpha = 1;

      // Band washes from palette
      const grad = ctx.createLinearGradient(0, 0, w, h);
      palette.slice(0, 4).forEach((c, i) => {
        grad.addColorStop(i / 3, c);
      });
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.06 + active * 0.04;
      ctx.fillRect(0, 0, w, h);

      drawHalftone();
      drawGrain();
    };

    const loop = () => {
      const t = reduceMotionRef.current ? staticTime : time;
      paint(t);
      if (!reduceMotionRef.current) {
        time += 0.016;
        frameRef.current = requestAnimationFrame(loop);
      }
    };

    loop();

    return () => {
      ro.disconnect();
      cancelAnimationFrame(frameRef.current);
    };
  }, [days, languages, seed]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      aria-hidden
    />
  );
}