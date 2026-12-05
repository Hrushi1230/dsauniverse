import * as React from "react";
import { motion, type Transition } from "framer-motion";
import type { CellState } from "@/engine/types";
import { FILL, INK, NODE_R } from "@/components/viz/tokens";
import { StateIcon } from "@/components/viz/StateIcon";

/**
 * One graph/tree node drawn around the origin, so the parent can place it with
 * `translate(x y) scale(k)` and every part (circle, label, state icon) keeps
 * its proportions at any canvas size.
 */
export function NodeGlyph({
  label,
  state,
  transition,
  hideLabel = false,
}: {
  label: string | number;
  state: CellState;
  transition: Transition;
  /** The parent draws the label itself (a travelling value token). */
  hideLabel?: boolean;
}): React.ReactElement {
  return (
    <>
      <motion.circle
        cx={0}
        cy={0}
        r={NODE_R}
        fill={FILL[state]}
        stroke="var(--viz-edge)"
        strokeWidth={0.5}
        animate={{ fill: FILL[state] }}
        transition={transition}
      />
      {hideLabel ? null : (
        <text
          x={0}
          y={1.4}
          textAnchor="middle"
          fontSize={4}
          fill={INK[state]}
          style={{ fontFamily: "var(--font-mono, monospace)" }}
        >
          {label}
        </text>
      )}
      {state !== "idle" ? (
        <g transform={`translate(${-NODE_R - 2}, ${-NODE_R - 2})`}>
          <circle
            cx={1.8}
            cy={1.8}
            r={2.2}
            fill="var(--color-card)"
            stroke="var(--viz-edge)"
            strokeWidth={0.3}
          />
          <g transform="translate(0.3, 0.3)">
            <StateIcon state={state} size={3} color={INK[state]} />
          </g>
        </g>
      ) : null}
    </>
  );
}

/** Small pill above-right of a node (for example a frontier distance). */
export function NodeBadge({ badge }: { badge: string | number }): React.ReactElement {
  const w = Math.max(4.8, String(badge).length * 2.5 + 2.2);
  return (
    <g>
      <rect
        x={2.4}
        y={-NODE_R - 3.8}
        width={w}
        height={4.8}
        rx={2.4}
        fill="var(--viz-frontier)"
        stroke="var(--viz-edge)"
        strokeWidth={0.3}
      />
      <text
        x={2.4 + w / 2}
        y={-NODE_R - 0.3}
        textAnchor="middle"
        fontSize={3.2}
        fill="var(--viz-frontier-ink)"
        style={{ fontFamily: "var(--font-mono, monospace)" }}
      >
        {badge}
      </text>
    </g>
  );
}
