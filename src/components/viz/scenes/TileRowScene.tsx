import * as React from "react";
import { motion } from "framer-motion";
import type { TileRowScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutTileRow } from "@/lib/scenes/tileRowLayout";

function describe(f: Frame): string {
  const row = [...f.tiles].sort((a, z) => a.slot - z.slot).map((t) => t.text);
  return [
    `Row of values: ${row.join(", ")}.`,
    ...f.pointers.map((p) => `${p.name} at index ${p.index}.`),
    ...(f.zones ?? []).map((z) => `${z.label}: index ${z.from} to ${z.to}.`),
    ...(f.link ? [`${f.link.label}.`] : []),
    ...(f.finds ? [`${f.finds.label}: ${f.finds.items.join("; ") || "none"}.`] : []),
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** A row whose values really travel, with zones growing under it or a link joining a triple. */
export function TileRowScene({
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
      layout={(size) => layoutTileRow(frame, size)}
      under={(l, { t }) => (
        <>
          {l.bars.map((b) => (
            <motion.rect
              key={b.key}
              x={0}
              y={b.y}
              width={100}
              height={b.h}
              fill="var(--accent-strong)"
              style={{ originX: 0, originY: 0 }}
              initial={false}
              animate={{ x: b.x, scaleX: b.w / 100 }}
              transition={t}
            />
          ))}
          {l.link ? (
            <g stroke="var(--accent-strong)" strokeWidth={2} strokeLinecap="round">
              <motion.line
                x1={0}
                x2={1}
                y1={l.link.y}
                y2={l.link.y}
                vectorEffect="non-scaling-stroke"
                style={{ originX: 0, originY: 0 }}
                initial={false}
                animate={{
                  x: l.link.xs[0],
                  scaleX: l.link.xs[l.link.xs.length - 1]! - l.link.xs[0]!,
                }}
                transition={t}
              />
              {l.link.xs.map((x, i) => (
                <motion.line
                  key={i}
                  x1={0}
                  x2={0}
                  y1={l.link!.from}
                  y2={l.link!.y}
                  initial={false}
                  animate={{ x }}
                  transition={t}
                />
              ))}
            </g>
          ) : null}
        </>
      )}
    />
  );
}
