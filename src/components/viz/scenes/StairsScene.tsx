import * as React from "react";
import { motion } from "framer-motion";
import type { StairsScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutStairs } from "@/lib/scenes/stairsLayout";

function describe(f: Frame): string {
  return [
    ...f.ways.map((v, i) => `Step ${i}: ${v === null ? "not counted yet" : `${v} ways`}.`),
    ...(f.current === null ? [] : [`Hops land on step ${f.current} from ${f.hops.join(" and ")}.`]),
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** A real staircase: the two hops that can end on a step bring their counts with them. */
export function StairsScene({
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
      layout={(size) => layoutStairs(frame, size)}
      under={(l, { t, moves }) => (
        <>
          {l.blocks.map((b) => (
            <rect
              key={b.key}
              x={b.x}
              y={b.y}
              width={b.w + 0.5}
              height={b.h}
              fill={b.state === "idle" ? "var(--viz-idle)" : "var(--viz-sorted)"}
            />
          ))}
          <path
            d={l.blocks.map((b, i) => `${i === 0 ? "M" : "L"}${b.x} ${b.y}H${b.x + b.w}`).join("")}
            fill="none"
            stroke="var(--viz-edge-tree)"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          {l.hops.map((h) => (
            <React.Fragment key={`${h.from}-${frame.current}`}>
              <motion.path
                d={`M${h.x1} ${h.y1}V${h.y}H${h.x2}V${h.y2}`}
                fill="none"
                stroke="var(--accent-strong)"
                strokeWidth={2}
                strokeLinejoin="round"
                initial={moves ? { pathLength: 0 } : false}
                animate={{ pathLength: 1 }}
                transition={t}
              />
              <path
                d={`M${h.x2 - 4} ${h.y2 - 5}L${h.x2} ${h.y2}L${h.x2 + 4} ${h.y2 - 5}`}
                fill="none"
                stroke="var(--accent-strong)"
                strokeWidth={2}
                strokeLinejoin="round"
              />
            </React.Fragment>
          ))}
        </>
      )}
    />
  );
}
