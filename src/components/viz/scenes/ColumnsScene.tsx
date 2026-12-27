import * as React from "react";
import type { ColumnsScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutColumns } from "@/lib/scenes/columnsLayout";

function describe(f: Frame): string {
  const heights = f.below.map((_, v) => f.blocks.filter((b) => b.column === v).length);
  return [
    `Numbers: ${f.input.map((t) => t.value).join(", ")}.`,
    `Blocks: ${heights.map((h, v) => `${h} in column ${v}`).join(", ")}.`,
    ...f.below.flatMap((b, v) => (b ? [`Smaller than ${v}: ${b.value}.`] : [])),
    `Answers: ${f.answers.map((a) => (a ? a.value : "open")).join(", ")}.`,
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** Numbers drop into columns as blocks; all blocks left of a column are the smaller ones. */
export function ColumnsScene({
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
      layout={(size) => layoutColumns(frame, size)}
      under={(l) => (
        <line
          x1={l.ground.x1}
          x2={l.ground.x2}
          y1={l.ground.y}
          y2={l.ground.y}
          stroke="var(--slate-soft)"
          strokeWidth={1.5}
        />
      )}
    />
  );
}
