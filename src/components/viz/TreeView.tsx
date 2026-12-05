import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { TreeFrame } from "@/engine/types";
import { EdgeLine } from "@/components/viz/EdgeLine";
import { INK } from "@/components/viz/tokens";
import { useVizMotion } from "@/components/viz/vizTiming";
import { NodeBadge, NodeGlyph } from "@/components/viz/NodeGlyph";
import { useElementSize } from "@/hooks/useElementSize";
import { nodeScale, viewBoxFor } from "@/lib/nodeScale";

export interface TreeViewProps {
  frame: TreeFrame;
  className?: string;
  /**
   * Stable value ids, one per node in order (see `lib/arrayIdentity`). The
   * circles stay at their slots; each value's label travels between them, so a
   * swap in a heap is seen as two values trading places.
   */
  ids?: readonly string[];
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

export function TreeView({ frame, className, ids }: TreeViewProps): React.ReactElement {
  // Instant under reduced motion or when the player jumps (scrub, First/Last).
  const { transition, instant: reduced } = useVizMotion();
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
            <EdgeLine
              key={`${e.from}-${e.to}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              state={e.state}
              k={k}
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
            <NodeGlyph
              label={n.label}
              state={n.state}
              transition={transition}
              hideLabel={ids !== undefined}
            />
            {n.badge ? <NodeBadge badge={n.badge} /> : null}
          </g>
        ))}
      </g>
      {ids ? (
        <g>
          {frame.nodes.map((n, i) => (
            <motion.text
              key={ids[i] ?? `${n.id}-${String(n.label)}`}
              textAnchor="middle"
              fontSize={4 * k}
              style={{ fontFamily: "var(--font-mono, monospace)", pointerEvents: "none" }}
              initial={false}
              animate={{ x: n.x, y: n.y + 1.4 * k, fill: INK[n.state] }}
              transition={transition}
            >
              {n.label}
            </motion.text>
          ))}
        </g>
      ) : null}
    </svg>
  );
}

export default TreeView;
