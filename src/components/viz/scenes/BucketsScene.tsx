import * as React from "react";
import { motion } from "framer-motion";
import type { BucketsScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutBuckets } from "@/lib/scenes/bucketsLayout";

function describe(f: Frame): string {
  return [
    `Hash table with ${f.buckets.length} buckets.`,
    ...f.chains.map((c, b) => `Bucket ${b}: ${c.map((k) => k.text).join(", then ") || "empty"}.`),
    ...f.track.flatMap((t) => (t.shown && t.sub ? [`${t.text} returned ${t.sub}.`] : [])),
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** Keys drop from the call list into their bucket and hang on the end of its chain. */
export function BucketsScene({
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
      layout={(size) => layoutBuckets(frame, size)}
      under={(l, { t, moves }) =>
        l.links.map((k) => (
          <motion.path
            key={k.key}
            d={`M${k.x} ${k.y1}V${k.y2}m-3.5 -4l3.5 4l3.5 -4`}
            fill="none"
            stroke={k.hot ? "var(--accent-strong)" : "var(--slate-soft)"}
            strokeWidth={k.hot ? 3 : 1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={moves ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            transition={t}
          />
        ))
      }
    />
  );
}
