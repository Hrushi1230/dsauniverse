import * as React from "react";

import type { CardsScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutCards } from "@/lib/scenes/cardsLayout";

function describe(f: Frame): string {
  const row = f.cards.filter((c) => !c.held).sort((a, z) => a.slot - z.slot);
  const held = f.cards.find((c) => c.held);
  return [
    `Cards: ${row.map((c) => (c.text === "?" ? "face down" : c.text)).join(", ")}.`,
    ...(held ? [`${held.text} is held above index ${held.slot}.`] : []),
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** Cards turned over one by one, or one lifted out while the others slide. */
export function CardsScene({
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
      layout={(size) => layoutCards(frame, size)}
    />
  );
}
