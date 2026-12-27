import * as React from "react";

import type { HalvingScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutHalving } from "@/lib/scenes/halvingLayout";

function describe(f: Frame): string {
  return [
    `Sorted numbers: ${f.values.join(", ")}.`,
    ...f.rows.map((r, i) => `Look ${i + 1}: index ${r.lo} to ${r.lo + r.cells.length - 1}.`),
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** Every look at the middle adds a row; only the numbers still possible fall into it. */
export function HalvingScene({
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
      layout={(size) => layoutHalving(frame, size)}
    />
  );
}
