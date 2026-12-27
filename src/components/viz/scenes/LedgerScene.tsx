import * as React from "react";
import { motion } from "framer-motion";
import type { LedgerScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { layoutLedger } from "@/lib/scenes/ledgerLayout";

function describe(f: Frame): string {
  const parts = [`Numbers: ${f.nums.join(", ")}.`];
  if (f.current !== null) parts.push(`Reading index ${f.current}.`);
  if (f.need) {
    const verdict = !f.need.checked ? "" : f.need.hit === null ? ", not in the ledger" : ", found";
    parts.push(`Needs ${f.need.value}${verdict}.`);
  }
  const rows = f.rows.map((r) => `${r.value} at index ${r.at}`).join(", ");
  return [...parts, `Ledger: ${rows || "empty"}.`, ...f.readout.map((r) => `${r}.`)].join(" ");
}

/** A page of values already seen; one look-up line instead of a search through the row. */
export function LedgerScene({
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
      layout={(size) => layoutLedger(frame, size)}
      under={(l, { t, moves }) => (
        <>
          <rect
            x={l.page.x}
            y={l.page.y}
            width={l.page.w}
            height={l.page.h}
            rx={6}
            fill="none"
            stroke="var(--slate-soft)"
            strokeWidth={1.5}
          />
          {l.look ? (
            <motion.path
              key={`${l.look.y2}-${l.look.hit}`}
              d={`M${l.look.x1} ${l.look.y1}H${l.look.turn}V${l.look.y2}H${l.look.x2}`}
              fill="none"
              strokeLinejoin="round"
              stroke={l.look.hit ? "var(--accent-strong)" : "var(--slate-soft)"}
              strokeWidth={l.look.hit ? 3 : 1.5}
              strokeDasharray={l.look.hit ? undefined : "4 4"}
              strokeLinecap="round"
              initial={moves ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={t}
            />
          ) : null}
        </>
      )}
    />
  );
}
