import * as React from "react";
import { motion, type Transition } from "framer-motion";
import type { EdgeState } from "@/engine/types";
import { EDGE_STROKE, EDGE_WIDTH } from "@/components/viz/tokens";

/**
 * One edge. The idle line is always drawn; an edge that becomes active, part of
 * the tree, or rejected draws its colour along the line from `from` towards
 * `to`, so a traversal is seen to cross the edge rather than the edge simply
 * changing colour. Going back (or jumping) retracts it, instantly when the
 * transition is instant.
 */
export function EdgeLine({
  x1,
  y1,
  x2,
  y2,
  state,
  k,
  transition,
  markerFor,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  state: EdgeState;
  /** Glyph scale factor (see lib/nodeScale). */
  k: number;
  transition: Transition;
  /** Arrowhead marker url for a given state (directed graphs only). */
  markerFor?: (state: EdgeState) => string;
}): React.ReactElement {
  const on = state !== "idle";
  return (
    <g>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={EDGE_STROKE.idle}
        strokeWidth={EDGE_WIDTH.idle * k}
        strokeLinecap="round"
        markerEnd={markerFor?.("idle")}
      />
      <motion.line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={EDGE_STROKE[state]}
        strokeWidth={EDGE_WIDTH[state] * k}
        strokeLinecap="round"
        markerEnd={on ? markerFor?.(state) : undefined}
        initial={false}
        animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
        transition={transition}
      />
    </g>
  );
}
