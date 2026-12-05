import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { TreeFrame } from "@/engine/types";
import { DURATION, EASE, EDGE_STROKE, EDGE_WIDTH } from "@/components/viz/tokens";
import { NodeBadge, NodeGlyph } from "@/components/viz/NodeGlyph";
import { useElementSize } from "@/hooks/useElementSize";
import { nodeScale, viewBoxFor } from "@/lib/nodeScale";

export interface TreeViewProps {
  frame: TreeFrame;
  className?: string;
}

function describe(frame: TreeFrame): string {
  const parts: string[] = [`Tree with ${frame.nodes.length} nodes.`];
  const byState: Record<string, string[]> = {};
  for (const n of frame.nodes) {
    if (n.state === "idle") continue;
    (byState[n.state] ??= []).push(String(n.label));
  }
  for (const [s, list] of Object.entries(byState)) parts.push(`${s}: ${list.join(", ")}.`);
  const treeEdges = frame.edges.filter((e) => e.state === "tree").length;
  if (treeEdges > 0) parts.push(`${treeEdges} edges included in the traversal.`);
  return parts.join(" ");
}

export function TreeView({ frame, className }: TreeViewProps): React.ReactElement {
  const reduced = useReducedMotion() ?? false;
  const transition = reduced ? { duration: 0 } : { duration: DURATION, ease: EASE };
  const pos = React.useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    for (const n of frame.nodes) map.set(n.id, { x: n.x, y: n.y });
    return map;
  }, [frame.nodes]);

  // Labels are sized in real pixels: the node glyph scales by k, the layout does not.
  const [svgRef, size] = useElementSize<SVGSVGElement>();
  const { k, margin } = nodeScale({
    sidePx: Math.min(size.width, size.height),
    points: frame.nodes,
  });

  return (
    <svg
      role="img"
      aria-label={describe(frame)}
      ref={svgRef}
      viewBox={viewBoxFor(margin)}
      preserveAspectRatio="xMidYMid meet"
      className={cn("h-auto w-full", className)}
    >
      <g>
        {frame.edges.map((e) => {
          const a = pos.get(e.from);
          const b = pos.get(e.to);
          if (!a || !b) return null;
          return (
            <motion.line
              key={`${e.from}-${e.to}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={EDGE_STROKE[e.state]}
              strokeWidth={EDGE_WIDTH[e.state] * k}
              strokeLinecap="round"
              animate={{ stroke: EDGE_STROKE[e.state] }}
              transition={transition}
            />
          );
        })}
      </g>
      <g>
        {frame.edges.map((e) => {
          if (!e.label) return null;
          const a = pos.get(e.from);
          const b = pos.get(e.to);
          if (!a || !b) return null;
          return (
            <text
              key={`l-${e.from}-${e.to}`}
              transform={`translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) scale(${k})`}
              x={0}
              y={-1}
              textAnchor="middle"
              fontSize={3.4}
              fill="var(--viz-idle-ink)"
              style={{ fontFamily: "var(--font-mono, monospace)" }}
            >
              {e.label}
            </text>
          );
        })}
      </g>
      <g>
        {frame.nodes.map((n) => (
          <g key={n.id} transform={`translate(${n.x} ${n.y}) scale(${k})`}>
            <NodeGlyph label={n.label} state={n.state} transition={transition} />
            {n.badge ? <NodeBadge badge={n.badge} /> : null}
          </g>
        ))}
      </g>
    </svg>
  );
}

export default TreeView;
