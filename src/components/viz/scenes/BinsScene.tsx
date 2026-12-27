import * as React from "react";
import type { BinsScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutBins } from "@/lib/scenes/binsLayout";

function describe(f: Frame): string {
  const name = (w: string): string => (w === "" ? "the empty word" : w);
  const bench = [...f.bench].sort((a, z) => a.slot - z.slot).map((l) => l.text);
  return [
    `Words: ${f.words.map(name).join(", ")}.`,
    ...(bench.length > 0 ? [`${f.sorted ? "Key" : "Word"} on the bench: ${bench.join("")}.`] : []),
    ...f.bins.map(
      (b) => `Bin ${name(b.key)}: ${b.words.map((i) => name(f.words[i]!)).join(", ")}.`,
    ),
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** A word's letters sort themselves into a key; the key names the bin the word drops into. */
export function BinsScene({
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
      layout={(size) => layoutBins(frame, size)}
      under={(l) =>
        l.bins.map((b) => (
          <rect
            key={b.key}
            x={b.x}
            y={b.y}
            width={b.w}
            height={b.h}
            rx={6}
            fill={b.hot ? "var(--tint)" : "none"}
            stroke={b.hot ? "var(--accent-strong)" : "var(--slate-soft)"}
            strokeWidth={b.hot ? 2 : 1.5}
          />
        ))
      }
    />
  );
}
