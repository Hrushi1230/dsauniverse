import * as React from "react";

import type { BarSwapScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutBarSwap } from "@/lib/scenes/barSwapLayout";

function describe(f: Frame): string {
  const row = [...f.bars].sort((a, z) => a.slot - z.slot);
  return [
    `Bars: ${row.map((b) => b.value).join(", ")}.`,
    ...f.tally.flatMap((v, i) => (v === null ? [] : [`Pass ${i + 1}: ${v} swaps.`])),
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** Neighbouring bars pass each other, and each pass keeps count of its swaps. */
export function BarSwapScene({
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
      layout={(size) => layoutBarSwap(frame, size)}
    />
  );
}
