import * as React from "react";
import { motion } from "framer-motion";
import type { GroupsScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutGroups } from "@/lib/scenes/groupsLayout";

function describe(f: Frame): string {
  return [
    ...f.groups.map((g) => `Group with root ${g.root}: nodes ${g.members.join(", ")}.`),
    ...f.edges.map((e) => `Edge ${e.a} to ${e.b}.`),
    `Parents: ${f.parent.join(", ")}.`,
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** Every group is a pen; joining two pens moves the nodes, and their lines move with them. */
export function GroupsScene({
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
      layout={(size) => layoutGroups(frame, size)}
      under={(l, { t, moves }) => (
        <>
          {l.pens.map((p) => (
            <motion.g
              key={`${p.key}-${Math.round(p.w)}`}
              initial={moves ? { x: p.x, y: p.y, opacity: 0 } : false}
              animate={{ x: p.x, y: p.y, opacity: 1 }}
              transition={t}
            >
              <rect
                width={p.w}
                height={p.h}
                rx={10}
                fill={p.hot ? "var(--tint)" : "none"}
                stroke={p.hot ? "var(--accent-strong)" : "var(--viz-edge)"}
                strokeWidth={p.hot ? 2 : 1.5}
              />
            </motion.g>
          ))}
          {l.edges.map((e) => (
            <motion.line
              key={e.id}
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
          ))}
        </>
      )}
    />
  );
}
