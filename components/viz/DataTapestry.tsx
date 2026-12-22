"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import type { ContributionDay } from "@/lib/types";

/**
 * Full-bleed Canvas2D kinetic data tapestry — dense obsidian & deep-olive
 * packed circles sized by daily count on Acid Lime opening slides.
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
    // Tighter packing for denser first impression.
    const cols = Math.ceil(Math.sqrt(days.length * 1.05));
    const rows = Math.ceil(days.length / cols);

    function draw(t: number) {
      const w = canvas!.clientWidth;
      const h = canvas!.clientHeight;
      ctx!.clearRect(0, 0, w, h);

      // Near-transparent wash — parent acid gradient still dominates.
      ctx!.fillStyle = "rgba(12,11,9,0.04)";
      ctx!.fillRect(0, 0, w, h);

      const cellW = w / (cols + 0.15);
      const cellH = h / (rows + 0.15);
      const pulse = reduceMotion ? 0 : Math.sin(t * 0.0011) * 0.5 + 0.5;

      days.forEach((day, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        const jx = Math.sin(index * 12.9898) * 43758.5453;
        const jy = Math.sin(index * 78.233) * 43758.5453;
        const jitterX = (jx - Math.floor(jx) - 0.5) * cellW * 0.42;
        const jitterY = (jy - Math.floor(jy) - 0.5) * cellH * 0.42;
        const x = cellW * 0.55 + col * cellW + jitterX;
        const y = cellH * 0.55 + row * cellH + jitterY;
        const intensity = day.count / maxCount;
        const baseR = Math.max(
          1.8,
          Math.min(cellW, cellH) * (0.22 + intensity * 0.62),
        );
        const r = baseR * (1 + pulse * intensity * 0.1);

        if (day.count === 0) {
          ctx!.beginPath();
          ctx!.arc(x, y, Math.max(1.2, r * 0.4), 0, Math.PI * 2);
          ctx!.fillStyle = "rgba(12,11,9,0.28)";
          ctx!.fill();
          return;
        }

        // Deep olive → dense obsidian by intensity (high contrast on acid).
        if (intensity > 0.45) {
          const grd = ctx!.createRadialGradient(x, y, 0, x, y, r * 2.8);
          grd.addColorStop(0, `rgba(12,11,9,${0.5 + intensity * 0.4})`);
          grd.addColorStop(1, "rgba(12,11,9,0)");
          ctx!.fillStyle = grd;
          ctx!.beginPath();
          ctx!.arc(x, y, r * 2.8, 0, Math.PI * 2);
          ctx!.fill();
        }

        ctx!.beginPath();
        ctx!.arc(x, y, r, 0, Math.PI * 2);
        if (intensity > 0.7) {
          ctx!.fillStyle = ink;
        } else if (intensity > 0.35) {
          ctx!.fillStyle = `rgba(18,28,12,${0.82 + intensity * 0.18})`;
        } else if (intensity > 0.12) {
          ctx!.fillStyle = `rgba(14,24,10,${0.58 + intensity * 0.35})`;
        } else {
          ctx!.fillStyle = `rgba(12,11,9,${0.4 + intensity * 0.35})`;
        }
        ctx!.fill();

        if (intensity > 0.65) {
          ctx!.beginPath();
          ctx!.arc(x - r * 0.22, y - r * 0.22, r * 0.22, 0, Math.PI * 2);
          ctx!.fillStyle = `rgba(214,255,63,${0.35 + intensity * 0.35})`;
          ctx!.fill();
        } else if (intensity > 0.3) {
          ctx!.beginPath();
          ctx!.arc(x - r * 0.2, y - r * 0.2, r * 0.2, 0, Math.PI * 2);
          ctx!.fillStyle = `rgba(243,238,228,${0.2 + intensity * 0.25})`;
          ctx!.fill();
        }

        void accent;
        void bone;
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
    <canvas ref={canvasRef} className={`h-full w-full ${className}`} aria-hidden />
  );
}
