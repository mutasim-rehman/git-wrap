"use client";

import { useMemo, useState } from "react";
import type { WrapData } from "@/lib/types";
import { ACID, BONE, COBALT } from "@/lib/visual/archetypeTheme";

const WIDTH = 960;
const HEIGHT = 340;

export function CollabNetwork({
  data,
  accent = ACID,
}: {
  data: WrapData;
  accent?: string;
}) {
  const graph = data.intelligence.collaboration.constellation;
  const [active, setActive] = useState<string | null>(null);

  const layout = useMemo(() => {
    if (!graph) return [];
    const orgs = graph.nodes.filter((node) => node.kind === "org");
    const repos = graph.nodes.filter((node) => node.kind === "repo");
    const self = graph.nodes.find((node) => node.kind === "self");
    const placed: {
      id: string;
      label: string;
      kind: "self" | "repo" | "org";
      weight: number;
      x: number;
      y: number;
      short: string;
    }[] = [];

    if (self) {
      placed.push({
        ...self,
        x: WIDTH * 0.18,
        y: HEIGHT * 0.5,
        short: `@${self.label}`,
      });
    }

    orgs.forEach((org, index) => {
      const t = orgs.length === 1 ? 0.5 : index / (orgs.length - 1);
      placed.push({
        ...org,
        x: WIDTH * 0.48,
        y: HEIGHT * (0.18 + t * 0.64),
        short: org.label.length > 14 ? `${org.label.slice(0, 12)}…` : org.label,
      });
    });

    repos.forEach((repo, index) => {
      const cols = 2;
      const col = index % cols;
      const row = Math.floor(index / cols);
      const rows = Math.ceil(repos.length / cols);
      placed.push({
        ...repo,
        x: WIDTH * (0.72 + col * 0.14),
        y: HEIGHT * (0.14 + (rows <= 1 ? 0.4 : row / Math.max(rows - 1, 1)) * 0.72),
        short: repo.label.includes("/")
          ? repo.label.split("/").pop()!.slice(0, 16)
          : repo.label.slice(0, 16),
      });
    });

    return placed;
  }, [graph]);

  if (!graph) return null;

  const byId = new Map(layout.map((node) => [node.id, node]));
  const maxWeight = Math.max(...layout.map((node) => node.weight), 1);
  const selected = layout.find((node) => node.id === active);

  return (
    <div className="relative z-20 flex h-full min-h-0 flex-col">
      <p className="mb-2 font-mono text-xs leading-5 opacity-80 sm:text-sm">
        {graph.nodes.filter((n) => n.kind === "repo").length} external repositories ·{" "}
        {graph.nodes.filter((n) => n.kind === "org").length} owners after bot filtering
      </p>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-full min-h-[200px] w-full flex-1"
        role="img"
        aria-label={`Collaboration network: ${graph.nodes.map((node) => node.label).join(", ")}`}
      >
        {graph.edges.map((edge) => {
          const from = byId.get(edge.from);
          const to = byId.get(edge.to);
          if (!from || !to) return null;
          const weight = Math.min(from.weight, to.weight);
          return (
            <line
              key={`${edge.from}-${edge.to}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={BONE}
              strokeOpacity={0.25 + (weight / maxWeight) * 0.35}
              strokeWidth={1 + (weight / maxWeight) * 3}
            />
          );
        })}

        {layout.map((node) => {
          const lit = active === node.id || (!active && node.kind === "self");
          const r =
            node.kind === "self"
              ? 16
              : node.kind === "org"
                ? 10 + (node.weight / maxWeight) * 6
                : 7 + (node.weight / maxWeight) * 4;
          const fill =
            node.kind === "self" ? accent : node.kind === "org" ? COBALT : BONE;
          return (
            <g
              key={node.id}
              className="cursor-pointer"
              onClick={(event) => {
                event.stopPropagation();
                setActive(node.id);
              }}
              onPointerEnter={() => setActive(node.id)}
            >
              <circle
                cx={node.x}
                cy={node.y}
                r={r}
                fill={fill}
                opacity={lit ? 1 : 0.7}
                stroke={lit ? accent : "transparent"}
                strokeWidth={2}
              />
              <text
                x={node.x}
                y={node.y + r + 14}
                textAnchor="middle"
                fill={BONE}
                fontSize={node.kind === "self" ? 13 : 11}
                fontFamily="var(--font-plex), monospace"
                opacity={lit ? 1 : 0.85}
              >
                {node.short}
              </text>
            </g>
          );
        })}
      </svg>

      <p className="mt-1 font-mono text-xs uppercase tracking-[0.14em] opacity-80 sm:text-sm">
        {selected
          ? `${selected.label} · weight ${selected.weight} · ${selected.kind}`
          : "Labels stay visible. Hover a node for weight detail."}
      </p>
    </div>
  );
}
