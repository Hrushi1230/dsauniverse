import * as React from "react";
import { motion } from "framer-motion";
import type { RingScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutRing } from "@/lib/scenes/ringLayout";

const LINE: Record<Frame["edges"][number]["tone"], { stroke: string; width: number }> = {
  idle: { stroke: "var(--slate-soft)", width: 1.5 },
  hot: { stroke: "var(--accent-strong)", width: 3 },
  kept: { stroke: "var(--accent-strong)", width: 1.75 },
  gone: { stroke: "var(--viz-edge)", width: 1.25 },
};

function describe(f: Frame): string {
  return [
    ...f.nodes.map((v) => `${v.id}: ${v.sub}.`),
    ...f.edges.map((e) => `${e.from} to ${e.to}${e.label ? `, ${e.label}` : ""}.`),
    `${f.strip.labels[0]}: ${f.strip.items.map((i) => i.node).join(", ") || "none yet"}.`,
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** A map of arrows, with a dot running along the arrow in use and a strip of what is finished. */
export function RingScene({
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
      layout={(size) => layoutRing(frame, size)}
      under={(l, { t, moves }) => (
        <>
          {l.edges.map((e) => {
            const line = LINE[e.tone];
            return (
              <g key={e.key}>
                <line
                  x1={e.x1}
                  y1={e.y1}
                  x2={e.x2}
                  y2={e.y2}
                  stroke={line.stroke}
                  strokeWidth={line.width}
                  strokeDasharray={e.tone === "gone" ? "3 5" : undefined}
                />
                <path d={e.head} fill={line.stroke} />
              </g>
            );
          })}
          {l.plates.map((p) => (
            <rect key={p.key} x={p.x} y={p.y} width={p.w} height={p.h} fill="var(--card)" />
          ))}
          {moves
            ? l.edges
                .filter((e) => e.tone === "hot")
                .map((e) => (
                  <motion.circle
                    key={`pulse-${e.key}`}
                    r={6}
                    fill="var(--accent-strong)"
                    initial={{ x: e.x1, y: e.y1, opacity: 1 }}
                    animate={{ x: e.x2, y: e.y2, opacity: [1, 1, 0] }}
                    transition={t}
                  />
                ))
            : null}
        </>
      )}
    />
  );
}
