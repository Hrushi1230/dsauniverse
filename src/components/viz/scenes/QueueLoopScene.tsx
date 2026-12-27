import * as React from "react";
import type { QueueLoopScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutQueueLoop } from "@/lib/scenes/queueLoopLayout";

function describe(f: Frame): string {
  const at = (i: number): string => f.tiles.find((t) => t.slot === i)?.text ?? "free";
  return [
    `Queue in a row of ${f.capacity} places: ${Array.from({ length: f.capacity }, (_, i) => at(i)).join(", ")}.`,
    `head at ${f.head}, tail at ${f.tail}.`,
    ...f.track.flatMap((t) => (t.shown && t.sub ? [`${t.text} returned ${t.sub}.`] : [])),
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** A row that closes on itself: when a pointer goes round, the way back underneath lights up. */
export function QueueLoopScene({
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
      layout={(size) => layoutQueueLoop(frame, size)}
      under={({ loop: k }) => (
        <path
          d={`M${k.from} ${k.y}H${k.right - 6}q6 0 6 6V${k.low - 6}q0 6 -6 6H${k.left + 6}q-6 0 -6 -6V${k.y + 6}q0 -6 6 -6H${k.to}m-5 -4l5 4l-5 4`}
          fill="none"
          stroke={frame.wrapped ? "var(--accent-strong)" : "var(--viz-edge)"}
          strokeWidth={frame.wrapped ? 3 : 1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    />
  );
}
