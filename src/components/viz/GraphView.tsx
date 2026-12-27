import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { GraphFrame } from "@/engine/types";
import { EDGE_STROKE, NODE_R } from "@/components/viz/tokens";
import { EdgeLine } from "@/components/viz/EdgeLine";
import { useVizMotion } from "@/components/viz/vizTiming";
import { NodeBadge, NodeGlyph } from "@/components/viz/NodeGlyph";
import { useElementSize } from "@/hooks/useElementSize";
import { nodeScale, viewBoxFor } from "@/lib/nodeScale";
import { placeEdgeLabels } from "@/lib/edgeLabels";

export interface GraphViewProps {
  frame: GraphFrame;
  className?: string;
}

function distLabel(dist: number | null | undefined): string {
  if (dist === null || dist === undefined) return "∞";
  if (!Number.isFinite(dist)) return "∞";
  return String(dist);
}

function describe(frame: GraphFrame): string {
  const parts: string[] = [
    `${frame.directed ? "Directed" : "Undirected"}${frame.weighted ? " weighted" : ""} graph with ${frame.nodes.length} nodes and ${frame.edges.length} edges.`,
  ];
  const byState: Record<string, string[]> = {};
  for (const n of frame.nodes) {
    if (n.state === "idle") continue;
    (byState[n.state] ??= []).push(n.label);
  }
  for (const [s, list] of Object.entries(byState)) parts.push(`${s}: ${list.join(", ")}.`);
  const withDist = frame.nodes.filter((n) => n.dist !== undefined);
  if (withDist.length > 0) {
    parts.push(`Distances: ${withDist.map((n) => `${n.label} ${distLabel(n.dist)}`).join(", ")}.`);
  }
  return parts.join(" ");
}

export function GraphView({ frame, className }: GraphViewProps): React.ReactElement {
  // Instant under reduced motion or when the player jumps (scrub, First/Last).
  const { transition, instant: reduced } = useVizMotion();
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "");

  const pos = React.useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    for (const n of frame.nodes) map.set(n.id, { x: n.x, y: n.y });
    return map;
  }, [frame.nodes]);

  const markerStates = ["idle", "active", "tree", "rejected"] as const;

  // Labels are sized in real pixels: the node glyph scales by k, the layout does not.
  const [svgRef, size] = useElementSize<SVGSVGElement>();
  const { k, margin } = nodeScale({
    sidePx: Math.min(size.width, size.height),
    points: frame.nodes,
  });
  const r = NODE_R * k;

  // Weight pills slide off nodes and badges; placement depends on the layout and
  // scale only, so a pill never jumps between steps.
  const pillWidth = (weight: number | undefined): number =>
    Math.max(4.8, String(weight).length * 2.6 + 2.6);
  const pillAt = React.useMemo(
    () =>
      placeEdgeLabels(
        frame.nodes,
        frame.edges
          .filter((e) => e.weight !== undefined)
          .map((e) => ({
            from: e.from,
            to: e.to,
            width: pillWidth(e.weight),
          })),
        k,
      ),
    [frame.nodes, frame.edges, k],
  );

  return (
    <svg
      role="img"
      aria-label={describe(frame)}
      ref={svgRef}
      viewBox={viewBoxFor(margin)}
      preserveAspectRatio="xMidYMid meet"
      className={cn("h-auto w-full", className)}
    >
      {frame.directed ? (
        <defs>
          {markerStates.map((s) => (
            <marker
              key={s}
              id={`arrow-${s}-${uid}`}
              viewBox="0 0 10 10"
              refX={9}
              refY={5}
              markerWidth={4}
              markerHeight={4}
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill={EDGE_STROKE[s]} />
            </marker>
          ))}
        </defs>
      ) : null}

      <g>
        {frame.edges.map((e) => {
          const a = pos.get(e.from);
          const b = pos.get(e.to);
          if (!a || !b) return null;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const pad = r + (frame.directed ? 1.6 : 0.4) * k;
          const x1 = a.x + ux * (r + 0.4 * k);
          const y1 = a.y + uy * (r + 0.4 * k);
          const x2 = b.x - ux * pad;
          const y2 = b.y - uy * pad;
          return (
            <EdgeLine
              key={`${e.from}-${e.to}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              state={e.state}
              k={k}
              transition={transition}
              markerFor={frame.directed ? (s) => `url(#arrow-${s}-${uid})` : undefined}
            />
          );
        })}
      </g>

      {frame.weighted ? (
        <g>
          {frame.edges.map((e) => {
            if (e.weight === undefined) return null;
            const a = pos.get(e.from);
            const b = pos.get(e.to);
            if (!a || !b) return null;
            const at = pillAt.get(`${e.from}-${e.to}`) ?? {
              x: (a.x + b.x) / 2,
              y: (a.y + b.y) / 2,
            };
            const mx = at.x;
            const my = at.y;
            const w = pillWidth(e.weight);
            return (
              <g key={`w-${e.from}-${e.to}`} transform={`translate(${mx} ${my}) scale(${k})`}>
                <rect
                  x={-w / 2}
                  y={-2.6}
                  width={w}
                  height={5.2}
                  rx={1.8}
                  fill="var(--color-card)"
                  stroke="var(--viz-edge)"
                  strokeWidth={0.3}
                />
                <text
                  x={0}
                  y={1.2}
                  textAnchor="middle"
                  fontSize={3.4}
                  fill="var(--viz-idle-ink)"
                  style={{ fontFamily: "var(--font-mono, monospace)" }}
                >
                  {e.weight}
                </text>
              </g>
            );
          })}
        </g>
      ) : null}

      <g>
        {frame.nodes.map((n) => (
          <g key={n.id} transform={`translate(${n.x} ${n.y}) scale(${k})`}>
            <NodeGlyph label={n.label} state={n.state} transition={transition} />
            {/* Skip the distance under the node when the badge already shows
                the same number: two copies crowded the edge weights on short
                canvases and said nothing new. */}
            {"dist" in n && String(n.badge ?? "") !== distLabel(n.dist) ? (
              <text
                x={0}
                y={NODE_R + 4.2}
                textAnchor="middle"
                fontSize={3.4}
                fill="var(--viz-idle-ink)"
                style={{ fontFamily: "var(--font-mono, monospace)" }}
              >
                {distLabel(n.dist)}
              </text>
            ) : null}
            {n.badge ? <NodeBadge badge={n.badge} /> : null}
          </g>
        ))}
      </g>
    </svg>
  );
}

export default GraphView;
