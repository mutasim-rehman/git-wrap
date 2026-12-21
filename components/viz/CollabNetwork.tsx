"use client";

import { useMemo, useState } from "react";
import type { WrapData } from "@/lib/types";
import { ACID, BONE, COBALT } from "@/lib/visual/archetypeTheme";

const WIDTH = 980;
const HEIGHT = 620;
const MIN_ORG_GAP = 52;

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
      labelX: number;
      labelAnchor: "start" | "middle" | "end";
    }[] = [];

    if (self) {
      placed.push({
        ...self,
        x: 110,
        y: HEIGHT * 0.5,
        short: `@${self.label}`,
        labelX: 110,
        labelAnchor: "middle",
      });
    }

    const orgTop = 56;
    const orgBottom = HEIGHT - 56;
    const orgCount = Math.max(orgs.length, 1);
    const orgStep = Math.max(MIN_ORG_GAP, (orgBottom - orgTop) / Math.max(orgCount - 1, 1));
    const orgBlock = orgStep * (orgCount - 1);
    const orgOrigin = (HEIGHT - orgBlock) / 2;
    orgs.forEach((org, index) => {
      const y = orgCount === 1 ? HEIGHT * 0.5 : orgOrigin + index * orgStep;
      placed.push({
        ...org,
        x: 400,
        y,
        short: org.label.length > 18 ? `${org.label.slice(0, 16)}…` : org.label,
        labelX: 424,
        labelAnchor: "start",
      });
    });

    const repoTop = 40;
    const repoBottom = HEIGHT - 40;
    repos.forEach((repo, index) => {
      const cols = 2;
      const col = index % cols;
      const row = Math.floor(index / cols);
      const rows = Math.ceil(repos.length / cols);
      const y =
        rows <= 1
          ? HEIGHT * 0.5
          : repoTop + (row / Math.max(rows - 1, 1)) * (repoBottom - repoTop);
      const name = repo.label.includes("/")
        ? repo.label.split("/").pop()!
        : repo.label;
      placed.push({
        ...repo,
        x: 720 + col * 130,
        y,
        short: name.length > 14 ? `${name.slice(0, 12)}…` : name,
        labelX: 720 + col * 130,
        labelAnchor: "middle",
      });
    });

    return placed;
  }, [graph]);

  if (!graph) return null;

  const byId = new Map(layout.map((node) => [node.id, node]));
  const maxWeight = Math.max(...layout.map((node) => node.weight), 1);
  const selected = layout.find((node) => node.id === active);

  return (
    <div className="relative z-20 flex h-full min-h-0 flex-col justify-center">
      <p className="mb-2 font-mono text-xs leading-5 opacity-80 sm:text-sm">
        {graph.nodes.filter((n) => n.kind === "repo").length} external repositories ·{" "}
        {graph.nodes.filter((n) => n.kind === "org").length} owners after bot filtering
      </p>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-full min-h-[320px] w-full flex-1 lg:min-h-[520px]"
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
              strokeOpacity={0.22 + (weight / maxWeight) * 0.3}
              strokeWidth={1 + (weight / maxWeight) * 2.5}
            />
          );
        })}

        {layout.map((node) => {
          const lit = active === node.id || (!active && node.kind === "self");
          const r =
            node.kind === "self"
              ? 18
              : node.kind === "org"
                ? 9 + (node.weight / maxWeight) * 5
                : 7 + (node.weight / maxWeight) * 3;
          const fill =
            node.kind === "self" ? accent : node.kind === "org" ? COBALT : BONE;
          const textY =
            node.kind === "org" ? node.y + 4 : node.y + r + 16;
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
                opacity={lit ? 1 : 0.72}
                stroke={lit ? accent : "transparent"}
                strokeWidth={2}
              />
              <text
                x={node.labelX}
                y={textY}
                textAnchor={node.labelAnchor}
                fill={BONE}
                fontSize={node.kind === "self" ? 13 : 12}
                fontFamily="var(--font-plex), monospace"
                opacity={lit ? 1 : 0.88}
              >
                {node.short}
              </text>
            </g>
          );
        })}
      </svg>

      <p className="mt-1 shrink-0 font-mono text-xs uppercase tracking-[0.14em] opacity-80 sm:text-sm">
        {selected
          ? `${selected.label} · weight ${selected.weight} · ${selected.kind}`
          : "Labels stay visible. Hover a node for weight detail."}
      </p>
    </div>
  );
}
