import * as React from "react";
import { motion } from "framer-motion";
import type { CellState, DpGridScene as DpGridFrame } from "@/engine/types";
import { cn } from "@/lib/utils";
import { FILL, INK } from "@/components/viz/tokens";
import { useVizMotion } from "@/components/viz/vizTiming";
import { SceneText } from "@/components/viz/scenes/primitives";
import { useAfterFirstRender } from "@/components/viz/scenes/sceneUtils";
import { useElementSize } from "@/hooks/useElementSize";
import { layoutDpGrid } from "@/lib/scenes/dpGridLayout";

export interface DpGridSceneProps {
  frame: DpGridFrame;
  className?: string;
}

const ARROW = {
  chosen: { stroke: "var(--accent-strong)", width: 2.5 },
  looked: { stroke: "var(--slate-soft)", width: 1.5 },
  trail: { stroke: "var(--ink)", width: 2.5 },
} as const;

function edge(state: CellState): string {
  if (state === "frontier") return INK.frontier;
  return state === "idle" ? "var(--hairline)" : "transparent";
}

function describe(f: DpGridFrame): string {
  const cols = f.colLabels.length;
  const value = (r: number, c: number): string => String(f.values[r * cols + c] ?? "empty");
  const parts = [`Table with ${f.rowLabels.length} rows and ${cols} columns.`];
  if (f.current) {
    const { r, c } = f.current;
    parts.push(`Row ${f.rowLabels[r]}, column ${f.colLabels[c]} holds ${value(r, c)}.`);
  }
  if (f.costs)
    parts.push(
      `Costs by row: ${f.rowLabels.map((_, r) => f.costs!.slice(r * cols, (r + 1) * cols).join(" ")).join("; ")}.`,
    );
  for (const s of f.sources) {
    parts.push(`${s.chosen ? "Comes from" : "Also looked at"} ${value(s.r, s.c)}.`);
  }
  parts.push(...f.readout.map((r) => `${r}.`));
  return parts.join(" ");
}

/**
 * A dynamic-programming table that fills cell by cell. Arrows in the gutters show which
 * neighbours the current cell was computed from; the thick one is the neighbour that won.
 *
 * Pure `(frame) => SVG`. Motion is transform, opacity and pathLength only.
 */
export function DpGridScene({ frame, className }: DpGridSceneProps): React.ReactElement {
  const [ref, size] = useElementSize<HTMLDivElement>({ width: 720, height: 400 });
  const { transition, instant } = useVizMotion();
  const later = useAfterFirstRender();
  const L = React.useMemo(() => layoutDpGrid(frame, size), [frame, size]);
  const t = instant ? { duration: 0 } : transition;
  const moves = later && !instant;
  const fs = L.fontPx;

  return (
    <div
      ref={ref}
      className={cn(
        "relative min-h-[clamp(320px,50cqw,540px)] w-full self-stretch lg:min-h-0",
        className,
      )}
    >
      <svg
        role="img"
        aria-label={describe(frame)}
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        className="absolute inset-0 block"
      >
        {L.readout.map((r) => (
          <SceneText key={r.id} box={r} text={r.text!} fontPx={fs} align="start" weight={600} />
        ))}
        {[...L.rowHeads, ...L.colHeads].map((h) => (
          <SceneText
            key={h.id}
            box={h}
            text={h.text!}
            fontPx={fs}
            weight={h.hot ? 700 : undefined}
            fill={h.hot ? "var(--accent-strong)" : "var(--slate)"}
          />
        ))}
        {L.cells.map((c, i) => (
          <g key={c.id}>
            <rect
              x={c.x}
              y={c.y}
              width={c.w}
              height={c.h}
              rx={Math.min(6, c.h / 5)}
              fill={FILL[c.state]}
              stroke={edge(c.state)}
              strokeWidth={1.25}
            />
            {c.text === undefined ? null : (
              <motion.g
                initial={moves ? { opacity: 0 } : false}
                animate={{ opacity: 1 }}
                transition={t}
              >
                <SceneText
                  box={L.costs[i]?.rest ?? c}
                  text={c.text}
                  fontPx={L.cellFontPx}
                  weight={600}
                  fill={INK[c.state]}
                />
              </motion.g>
            )}
          </g>
        ))}
        {L.costs.map((k) => (
          <SceneText
            key={k.corner.id}
            box={k.corner}
            text={k.corner.text!}
            fontPx={fs}
            align="start"
            fill={k.state === "idle" ? "var(--slate)" : INK[k.state]}
          />
        ))}
        {L.arrows.map((a) => {
          const paint = ARROW[a.tone];
          const h = a.length / 2;
          return (
            <motion.g
              key={`${a.tone}-${a.key}`}
              initial={moves ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={t}
            >
              <g
                transform={`translate(${a.x} ${a.y}) rotate(${a.angle})`}
                stroke={paint.stroke}
                strokeWidth={paint.width}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <path d={`M ${-h + 1} 0 H ${h - 1} M ${h - 4.5} -3 L ${h - 1} 0 L ${h - 4.5} 3`} />
              </g>
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}

export default DpGridScene;
