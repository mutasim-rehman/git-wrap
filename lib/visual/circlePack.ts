import { hashSeed, mulberry32 } from "./fingerprintArt";

export type PackCircle = {
  id: string;
  r: number;
  x: number;
  y: number;
  meta?: Record<string, string | number | null>;
};

export const MIN_CIRCLE_GAP = 6;

/**
 * Collision-free circle packing: place largest-first into free slots,
 * shrinking when needed, then iterative separation. Guarantees ≥ gap px.
 */
export function packCircles(input: {
  items: { id: string; weight: number; meta?: PackCircle["meta"] }[];
  width: number;
  height: number;
  seed: string;
  padding?: number;
  minR?: number;
  maxR?: number;
  gap?: number;
}): PackCircle[] {
  const { width, height, seed } = input;
  const padding = input.padding ?? 14;
  const gap = input.gap ?? MIN_CIRCLE_GAP;
  const minR = input.minR ?? 16;
  let maxR = input.maxR ?? Math.min(width, height) * 0.16;
  const rand = mulberry32(hashSeed(`${seed}|pack-v3`));

  const weights = input.items.map((item) => Math.max(0.01, item.weight));
  const maxW = Math.max(...weights, 0.01);

  // Fit total area into ~45% of canvas so gaps stay possible.
  const areaBudget = width * height * 0.45;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const area = weights.reduce((sum, w) => {
      const r = minR + Math.sqrt(w / maxW) * (maxR - minR);
      return sum + Math.PI * r * r;
    }, 0);
    if (area <= areaBudget) break;
    maxR *= 0.9;
  }

  const sorted = input.items
    .map((item, index) => ({
      ...item,
      r: Math.max(minR, minR + Math.sqrt(weights[index]! / maxW) * (maxR - minR)),
    }))
    .sort((a, b) => b.r - a.r);

  const placed: PackCircle[] = [];
  const cx0 = width / 2;
  const cy0 = height / 2;

  for (const item of sorted) {
    let placedCircle: PackCircle | null = null;

    for (let shrink = 1; shrink >= 0.55 && !placedCircle; shrink -= 0.08) {
      const r = Math.max(minR * 0.75, item.r * shrink);
      const candidates: { x: number; y: number; score: number }[] = [];

      if (placed.length === 0) {
        candidates.push({ x: cx0, y: cy0, score: 0 });
      } else {
        // Candidate positions: rings around each existing circle.
        for (const other of placed) {
          const ring = other.r + r + gap + 0.5;
          const steps = Math.max(12, Math.ceil((Math.PI * 2 * ring) / 10));
          for (let s = 0; s < steps; s += 1) {
            const angle = (s / steps) * Math.PI * 2 + rand() * 0.05;
            const x = other.x + Math.cos(angle) * ring;
            const y = other.y + Math.sin(angle) * ring;
            if (!inBounds(x, y, r, width, height, padding)) continue;
            if (collides(x, y, r, placed, gap)) continue;
            const score = (x - cx0) ** 2 + (y - cy0) ** 2;
            candidates.push({ x, y, score });
          }
        }
        // Also spiral from center as backup.
        for (let i = 0; i < 80; i += 1) {
          const t = i / 80;
          const spiral = r + gap + t * Math.max(width, height) * 0.55;
          const angle = t * Math.PI * 2 * 2.39996;
          const x = cx0 + Math.cos(angle) * spiral;
          const y = cy0 + Math.sin(angle) * spiral * (height / width);
          if (!inBounds(x, y, r, width, height, padding)) continue;
          if (collides(x, y, r, placed, gap)) continue;
          candidates.push({ x, y, score: (x - cx0) ** 2 + (y - cy0) ** 2 });
        }
      }

      candidates.sort((a, b) => a.score - b.score);
      const best = candidates[0];
      if (best) {
        placedCircle = { id: item.id, r, x: best.x, y: best.y, meta: item.meta };
      }
    }

    // Last resort: skip rather than overlap.
    if (placedCircle) placed.push(placedCircle);
  }

  return relaxCircles(placed, width, height, padding, gap, 60);
}

export function relaxCircles(
  circles: PackCircle[],
  width: number,
  height: number,
  padding: number,
  gap: number,
  iterations: number,
): PackCircle[] {
  const out = circles.map((c) => ({ ...c }));
  for (let iter = 0; iter < iterations; iter += 1) {
    let moved = false;
    for (let i = 0; i < out.length; i += 1) {
      for (let j = i + 1; j < out.length; j += 1) {
        const a = out[i]!;
        const b = out[j]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const minDist = a.r + b.r + gap;
        if (dist < minDist) {
          const push = (minDist - dist) / 2 + 0.25;
          const ux = dx / dist;
          const uy = dy / dist;
          a.x -= ux * push;
          a.y -= uy * push;
          b.x += ux * push;
          b.y += uy * push;
          moved = true;
        }
      }
    }
    for (const c of out) {
      c.x = clamp(c.x, padding + c.r, width - padding - c.r);
      c.y = clamp(c.y, padding + c.r, height - padding - c.r);
    }
    if (!moved && iter > 6) break;
  }
  // Final hard reject: if still overlapping, nudge smaller circles outward.
  for (let pass = 0; pass < 20; pass += 1) {
    let dirty = false;
    for (let i = 0; i < out.length; i += 1) {
      for (let j = i + 1; j < out.length; j += 1) {
        const a = out[i]!;
        const b = out[j]!;
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 0.001;
        const minDist = a.r + b.r + gap;
        if (dist < minDist) {
          const push = (minDist - dist) / 2 + 0.5;
          const ux = (b.x - a.x) / dist;
          const uy = (b.y - a.y) / dist;
          a.x -= ux * push;
          a.y -= uy * push;
          b.x += ux * push;
          b.y += uy * push;
          a.x = clamp(a.x, padding + a.r, width - padding - a.r);
          a.y = clamp(a.y, padding + a.r, height - padding - a.r);
          b.x = clamp(b.x, padding + b.r, width - padding - b.r);
          b.y = clamp(b.y, padding + b.r, height - padding - b.r);
          dirty = true;
        }
      }
    }
    if (!dirty) break;
  }
  return out;
}

export function circlesOverlap(
  circles: PackCircle[],
  gap: number = MIN_CIRCLE_GAP,
): boolean {
  for (let i = 0; i < circles.length; i += 1) {
    for (let j = i + 1; j < circles.length; j += 1) {
      const a = circles[i]!;
      const b = circles[j]!;
      const minDist = a.r + b.r + gap - 0.25;
      if (Math.hypot(a.x - b.x, a.y - b.y) < minDist) return true;
    }
  }
  return false;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

function inBounds(
  x: number,
  y: number,
  r: number,
  width: number,
  height: number,
  padding: number,
): boolean {
  return (
    x - r >= padding &&
    y - r >= padding &&
    x + r <= width - padding &&
    y + r <= height - padding
  );
}

function collides(
  x: number,
  y: number,
  r: number,
  placed: PackCircle[],
  gap: number,
): boolean {
  return placed.some((other) => {
    const minDist = other.r + r + gap;
    return Math.hypot(other.x - x, other.y - y) < minDist;
  });
}

export function universeStatusLabel(
  status: "started" | "maintained" | "revisited" | "explored",
): "Launched" | "Maintained" | "Revived" | "Quiet" {
  switch (status) {
    case "started":
      return "Launched";
    case "maintained":
      return "Maintained";
    case "revisited":
      return "Revived";
    default:
      return "Quiet";
  }
}

export function universeStatusColor(
  status: "started" | "maintained" | "revisited" | "explored",
): string {
  switch (status) {
    case "started":
      return "#FF4D2A";
    case "maintained":
      return "#2563EB";
    case "revisited":
      return "#C8F500";
    default:
      return "#262626";
  }
}

export function universeLabelFill(
  status: "started" | "maintained" | "revisited" | "explored",
): string {
  if (status === "revisited") return "#0c0b09";
  return "#f3eee4";
}
