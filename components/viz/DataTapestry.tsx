"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import type { ContributionDay } from "@/lib/types";

/**
 * Full-bleed Canvas2D kinetic data tapestry — 365 days rendered as a
 * dense Feltron-style organic packed field. Typography cuts through via
 * CSS mix-blend / positioning in the parent slide.
 */
export function DataTapestry({
  days,
  className = "",
  ink = "#0c0b09",
  accent = "#d6ff3f",
  bone = "#f3eee4",
}: {
  days: ContributionDay[];
  className?: string;
  ink?: string;
  accent?: string;
  bone?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduceMotion = useReducedMotion();
  const frame = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || days.length === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let running = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      const parent = canvas!.parentElement;
      const w = parent?.clientWidth ?? 640;
      const h = parent?.clientHeight ?? 420;
      canvas!.width = Math.floor(w * dpr);
      canvas!.height = Math.floor(h * dpr);
      canvas!.style.width = `${w}px`;
      canvas!.style.height = `${h}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    const onResize = () => resize();
    window.addEventListener("resize", onResize);

    const maxCount = Math.max(1, ...days.map((day) => day.count));
    const cols = Math.ceil(Math.sqrt(days.length * 1.35));
    const rows = Math.ceil(days.length / cols);

    function draw(t: number) {
      const w = canvas!.clientWidth;
      const h = canvas!.clientHeight;
      ctx!.clearRect(0, 0, w, h);

      // Warm paper grain base
      ctx!.fillStyle = bone;
      ctx!.fillRect(0, 0, w, h);
      const cellW = w / (cols + 1);
      const cellH = h / (rows + 1);
      const pulse = reduceMotion ? 0 : Math.sin(t * 0.0012) * 0.5 + 0.5;

      days.forEach((day, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        const nx = (col + 0.5) / cols;
        const ny = (row + 0.5) / rows;
        // Organic jitter — deterministic from date string
        const jx = Math.sin(index * 12.9898) * 43758.5453;
        const jy = Math.sin(index * 78.233) * 43758.5453;
        const jitterX = (jx - Math.floor(jx) - 0.5) * cellW * 0.55;
        const jitterY = (jy - Math.floor(jy) - 0.5) * cellH * 0.55;
        const x = cellW + col * cellW + jitterX;
        const y = cellH + row * cellH + jitterY;
        const intensity = day.count / maxCount;
        const baseR = Math.max(1.2, Math.min(cellW, cellH) * (0.12 + intensity * 0.42));
        const r = baseR * (1 + pulse * intensity * 0.08);

        if (day.count === 0) {
          ctx!.beginPath();
          ctx!.arc(x, y, Math.max(0.8, r * 0.35), 0, Math.PI * 2);
          ctx!.fillStyle = `rgba(12,11,9,${0.08 + ny * 0.06})`;
          ctx!.fill();
          return;
        }

        // Soft glow for high-activity days
        if (intensity > 0.55) {
          const grd = ctx!.createRadialGradient(x, y, 0, x, y, r * 2.4);
          grd.addColorStop(0, `rgba(214,255,63,${0.22 + intensity * 0.25})`);
          grd.addColorStop(1, "rgba(214,255,63,0)");
          ctx!.fillStyle = grd;
          ctx!.beginPath();
          ctx!.arc(x, y, r * 2.4, 0, Math.PI * 2);
          ctx!.fill();
        }

        ctx!.beginPath();
        ctx!.arc(x, y, r, 0, Math.PI * 2);
        if (intensity > 0.7) {
          ctx!.fillStyle = accent;
        } else if (intensity > 0.35) {
          ctx!.fillStyle = `rgba(12,11,9,${0.45 + intensity * 0.4})`;
        } else {
          ctx!.fillStyle = `rgba(12,11,9,${0.22 + intensity * 0.35})`;
        }
        ctx!.fill();

        // Micro highlight
        if (intensity > 0.4) {
          ctx!.beginPath();
          ctx!.arc(x - r * 0.25, y - r * 0.25, r * 0.28, 0, Math.PI * 2);
          ctx!.fillStyle = `rgba(243,238,228,${0.25 + intensity * 0.35})`;
          ctx!.fill();
        }

        void nx;
        void ink;
      });
    }

    function loop(ts: number) {
      if (!running) return;
      frame.current = ts;
      draw(ts);
      if (!reduceMotion) raf = window.requestAnimationFrame(loop);
    }

    if (reduceMotion) {
      draw(0);
    } else {
      raf = window.requestAnimationFrame(loop);
    }

    return () => {
      running = false;
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [days, ink, accent, bone, reduceMotion]);

  return (
    <canvas
      ref={canvasRef}
      className={`h-full w-full ${className}`}
      aria-hidden
    />
  );
}
