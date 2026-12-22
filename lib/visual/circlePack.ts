import { hashSeed, mulberry32 } from "./fingerprintArt";

export type PackCircle = {
  id: string;
  r: number;
  x: number;
  y: number;
  meta?: Record<string, string | number | null>;
};

/**
 * Deterministic front-chain circle packing inside a rectangle.
 * Larger circles are placed first; positions jitter slightly from seed
 * so two developers with different activity get distinct layouts.
 */
export function packCircles(input: {
  items: { id: string; weight: number; meta?: PackCircle["meta"] }[];
  width: number;
  height: number;
  seed: string;
  padding?: number;
  minR?: number;
  maxR?: number;
}): PackCircle[] {
  const { width, height, seed } = input;
  const padding = input.padding ?? 6;
  const minR = input.minR ?? 14;
  const maxR = input.maxR ?? Math.min(width, height) * 0.22;
  const rand = mulberry32(hashSeed(seed));

  const weights = input.items.map((item) => Math.max(0.01, item.weight));
  const maxW = Math.max(...weights, 0.01);
  const sorted = input.items
    .map((item, index) => ({
      ...item,
      r: minR + (Math.sqrt(weights[index]! / maxW) * (maxR - minR)),
    }))
    .sort((a, b) => b.r - a.r);

  const placed: PackCircle[] = [];
  const cx0 = width / 2;
  const cy0 = height / 2;

  for (const item of sorted) {
    let best: PackCircle | null = null;
    if (placed.length === 0) {
      best = {
        id: item.id,
        r: item.r,
        x: cx0 + (rand() - 0.5) * 8,
        y: cy0 + (rand() - 0.5) * 8,
        meta: item.meta,
      };
    } else {
      // Spiral search around the centroid of already-placed circles.
      const steps = 48 + Math.floor(item.r);
      for (let i = 0; i < steps * 6; i += 1) {
        const t = i / steps;
        const spiral = 8 + t * Math.max(width, height) * 0.55;
        const angle = t * Math.PI * 2 * 1.618 + rand() * 0.2;
        const x = cx0 + Math.cos(angle) * spiral;
        const y = cy0 + Math.sin(angle) * spiral * (height / width);
        if (
          x - item.r < padding ||
          y - item.r < padding ||
          x + item.r > width - padding ||
          y + item.r > height - padding
        ) {
          continue;
        }
        const overlaps = placed.some((other) => {
          const dx = other.x - x;
          const dy = other.y - y;
          const minDist = other.r + item.r + 2;
          return dx * dx + dy * dy < minDist * minDist;
        });
        if (!overlaps) {
          best = { id: item.id, r: item.r, x, y, meta: item.meta };
          break;
        }
      }
      if (!best) {
        // Fallback: shrink and pin near edge.
        const r = Math.max(minR * 0.7, item.r * 0.65);
        best = {
          id: item.id,
          r,
          x: padding + r + rand() * (width - padding * 2 - r * 2),
          y: padding + r + rand() * (height - padding * 2 - r * 2),
          meta: item.meta,
        };
      }
    }
    placed.push(best);
  }

  return placed;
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
      return "#d6ff3f";
    case "maintained":
      return "#2457ff";
    case "revisited":
      return "#ff4a2a";
    default:
      return "#9a9286";
  }
}
