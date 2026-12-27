import * as React from "react";
import type { PickBarsScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutPickBars } from "@/lib/scenes/pickBarsLayout";

function describe(f: Frame): string {
  const row = [...f.bars].sort((a, z) => a.slot - z.slot);
  return [
    `Bars: ${row.map((b) => b.value).join(", ")}.`,
    ...(f.smallest === null ? [] : [`Smallest so far: ${row[f.smallest]!.value}.`]),
    ...f.picks.flatMap((v, i) => (v === null ? [] : [`Pass ${i} picked ${v}.`])),
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** A tag moves to every new smallest bar; at the end of a pass that bar goes to the front. */
export function PickBarsScene({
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
      layout={(size) => layoutPickBars(frame, size)}
    />
  );
}
