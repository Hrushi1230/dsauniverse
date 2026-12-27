import * as React from "react";
import { motion } from "framer-motion";
import type { DpRowScene as Frame } from "@/engine/types";
import { Board, tileEdge, tileFill } from "@/components/viz/scenes/Board";
import { layoutDpRow } from "@/lib/scenes/dpRowLayout";

const COLUMN = { houses: "House", coins: "Amount", bars: "Index", tiles: "Index" } as const;

function describe(f: Frame): string {
  return [
    ...f.labels.map((name, i) => {
      const input = f.inputs[i] === undefined ? "" : ` holds ${f.inputs[i]}`;
      const pile = f.piles?.[i]?.length ? ` (${f.piles[i]!.join(" + ")})` : "";
      return `${COLUMN[f.theme]} ${name}${input}, ${f.rowLabel} ${f.values[i] ?? "unknown"}${pile}.`;
    }),
    ...(f.cards ?? []).map((c) => `${c.text}: ${c.sub || "not used"}.`),
    ...f.links.map((l) => `${f.labels[l.to]} comes from ${f.labels[l.from]}.`),
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** The row of best answers under its houses, coins or bars, with arrows to where each came from. */
export function DpRowScene({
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
      layout={(size) => layoutDpRow(frame, size)}
      under={(l, { t, moves }) => (
        <>
          {l.houses.map((b) => {
            const edge = tileEdge(b.state);
            const mid = b.x + b.w / 2;
            return (
              <path
                key={b.key}
                d={`M${b.x + 2} ${b.y + b.h}V${b.y}H${b.x}L${mid} ${b.y - b.roof}L${b.x + b.w} ${b.y}H${b.x + b.w - 2}V${b.y + b.h}Z`}
                fill={tileFill(b.state)}
                stroke={edge.stroke}
                strokeWidth={1.5}
                strokeDasharray={edge.dash}
                strokeLinejoin="round"
              />
            );
          })}
          {l.bars.map((b) => {
            const edge = tileEdge(b.state);
            return (
              <rect
                key={b.key}
                x={b.x + 0.75}
                y={b.y}
                width={b.w - 1.5}
                height={b.h}
                rx={3}
                fill={tileFill(b.state)}
                stroke={edge.stroke}
                strokeWidth={1.25}
                strokeDasharray={edge.dash}
              />
            );
          })}
          {l.links.map((k) => (
            <motion.path
              key={k.key}
              d={`M${k.x1} ${k.y0}V${k.y}H${k.x2}V${k.y0 + 1}M${k.x2 - 3.5} ${k.y0 + 5}L${k.x2} ${k.y0 + 1}L${k.x2 + 3.5} ${k.y0 + 5}`}
              fill="none"
              stroke={k.strong ? "var(--accent-strong)" : "var(--slate-soft)"}
              strokeWidth={k.strong ? 2.5 : 1.25}
              strokeLinejoin="round"
              initial={moves ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={t}
            />
          ))}
        </>
      )}
    />
  );
}
