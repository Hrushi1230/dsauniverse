import * as React from "react";
import { motion } from "framer-motion";
import type { ForestScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutForest } from "@/lib/scenes/forestLayout";

function describe(f: Frame): string {
  return [
    ...f.parent.map((p, v) => (p === v ? `${v} is a root.` : `${v} points to ${p}.`)),
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** Trees of parent links. A re-pointed node travels, and its line travels with it. */
export function ForestScene({
  frame,
  className,
}: {
  frame: Frame;
  className?: string;
}): React.ReactElement {
  return (
    <Board
      label={describe(frame)}
      className={className}
      layout={(size) => layoutForest(frame, size)}
      under={(l, { t, moves }) =>
        l.edges.map((e) => (
          <motion.line
            key={e.child}
            x1={0}
            y1={0}
            x2={1}
            y2={1}
            vectorEffect="non-scaling-stroke"
            stroke={e.hot ? "var(--accent-strong)" : "var(--slate-soft)"}
            strokeWidth={e.hot ? 3.5 : 2}
            strokeLinecap="round"
            style={{ originX: 0, originY: 0 }}
            initial={moves ? { x: e.x, y: e.y, scaleX: e.dx, scaleY: e.dy, opacity: 0 } : false}
            animate={{ x: e.x, y: e.y, scaleX: e.dx, scaleY: e.dy, opacity: 1 }}
            transition={t}
          />
        ))
      }
    />
  );
}
