import * as React from "react";
import { motion } from "framer-motion";
import type { CountRowsScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutCountRows } from "@/lib/scenes/countRowsLayout";

function describe(f: Frame): string {
  const out = f.input.map((_, i) => f.output.find((t) => t.slot === i)?.text ?? "empty");
  return [
    `Input: ${f.input.map((t) => t.text).join(", ")}.`,
    `Counters: ${f.counts.map((c, v) => `${v} has ${c.value}`).join(", ")}.`,
    `Output: ${out.join(", ")}.`,
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** Input, counters and output, joined by the line that is being followed. */
export function CountRowsScene({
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
      layout={(size) => layoutCountRows(frame, size)}
      under={(l, { t, moves }) => (
        <g stroke="var(--accent-strong)" strokeWidth={2.5} strokeLinecap="round" fill="none">
          {l.lines.map((k) => (
            <motion.line
              key={`${k.key}-${k.x1}-${k.x2}`}
              x1={k.x1}
              y1={k.y1}
              x2={k.x2}
              y2={k.y2}
              initial={moves ? { pathLength: 0 } : false}
              animate={{ pathLength: 1 }}
              transition={t}
            />
          ))}
          {l.carry ? (
            <motion.path
              key={l.carry.x}
              d={`M${l.carry.x} ${l.carry.y}v7h${l.carry.length}v-6m-3.5 4l3.5 -4l3.5 4`}
              strokeLinejoin="round"
              initial={moves ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={t}
            />
          ) : null}
        </g>
      )}
    />
  );
}
