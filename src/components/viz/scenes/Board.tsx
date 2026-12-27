import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { CellState } from "@/engine/types";
import { cn } from "@/lib/utils";
import { FILL, INK } from "@/components/viz/tokens";
import { useVizMotion } from "@/components/viz/vizTiming";
import { SceneText } from "@/components/viz/scenes/primitives";
import { useAfterFirstRender } from "@/components/viz/scenes/sceneUtils";
import { useElementSize } from "@/hooks/useElementSize";
import type { BoardDrawing } from "@/lib/scenes/board";

type Moves = Pick<ReturnType<typeof useVizMotion>, "transition">["transition"] | { duration: 0 };
export interface BoardMotion {
  t: Moves;
  /** false on the first paint, after a jump and under reduced motion */
  moves: boolean;
}

export const tileFill = (s: CellState): string => (s === "excluded" ? "var(--card)" : FILL[s]);
export const tileInk = (s: CellState): string => (s === "excluded" ? "var(--slate)" : INK[s]);
export function tileEdge(s: CellState): { stroke: string; dash?: string } {
  if (s === "excluded") return { stroke: "var(--slate-soft)", dash: "3 3" };
  if (s === "frontier") return { stroke: INK.frontier };
  if (s === "compare") return { stroke: "var(--viz-compare)" };
  return { stroke: s === "idle" ? "var(--viz-edge)" : "var(--viz-edge-tree)" };
}
const TONE = { title: "var(--ink)", muted: "var(--slate)", hot: "var(--accent-strong)" } as const;

export interface BoardProps<L extends BoardDrawing> {
  label: string;
  layout: (size: { width: number; height: number }) => L;
  /** what this scene draws behind the tiles */
  under?: (l: L, m: BoardMotion) => React.ReactNode;
  className?: string;
}

/**
 * Paints a `BoardDrawing`: empty slots, tiles that travel, texts and pointer tags.
 * Pure `(frame) => SVG`. Motion is transform and opacity only.
 */
export function Board<L extends BoardDrawing>({
  label,
  layout,
  under,
  className,
}: BoardProps<L>): React.ReactElement {
  const [ref, size] = useElementSize<HTMLDivElement>({ width: 720, height: 400 });
  const { transition, instant } = useVizMotion();
  const later = useAfterFirstRender();
  const l = layout(size);
  const t = instant ? { duration: 0 as const } : transition;
  const moves = later && !instant;
  // what is happening now is painted last, so a travelling tile passes over the others
  const now = (s: CellState): number => (s === "active" || s === "found" ? 1 : 0);
  const tiles = [...l.tiles].sort((a, z) => now(a.state) - now(z.state));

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
        aria-label={label}
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        className="absolute inset-0 block"
      >
        {l.slots.map((s, i) => (
          <rect
            key={i}
            x={s.x + 0.5}
            y={s.y + 0.5}
            width={s.w - 1}
            height={s.h - 1}
            rx={5}
            fill="none"
            stroke="var(--hairline)"
          />
        ))}
        {under?.(l, { t, moves })}
        {l.texts.map((x) => (
          <SceneText
            key={x.id}
            box={x}
            text={x.text}
            fontPx={l.fontPx}
            align="start"
            weight={x.tone === "muted" ? undefined : 600}
            fill={x.on ? tileInk(x.on) : TONE[x.tone]}
          />
        ))}
        <AnimatePresence initial={false}>
          {tiles.map((b) => {
            const edge = tileEdge(b.state);
            // a call without an answer yet keeps its name in the middle of its chip
            const half = b.sub ? b.h / 2 + 1 : b.h;
            return (
              <motion.g
                key={b.id}
                initial={
                  moves
                    ? b.from
                      ? { ...b.from, opacity: 1 }
                      : { x: b.x, y: b.y, opacity: 0 }
                    : false
                }
                animate={{ x: b.x, y: b.y, opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: moves ? 0.12 : 0 } }}
                transition={t}
              >
                <rect
                  x={0.75}
                  y={0.75}
                  width={b.w - 1.5}
                  height={b.h - 1.5}
                  rx={b.round ? b.h / 2 : 5}
                  fill={tileFill(b.state)}
                  stroke={edge.stroke}
                  strokeWidth={1.25}
                  strokeDasharray={edge.dash}
                />
                <SceneText
                  box={{ x: 0, y: b.sub ? 1 : 0, w: b.w, h: half }}
                  text={b.text}
                  fontPx={b.fontPx}
                  weight={600}
                  fill={tileInk(b.state)}
                />
                {b.sub ? (
                  <SceneText
                    box={{ x: 0, y: half - 2, w: b.w, h: half }}
                    text={b.sub}
                    fontPx={b.fontPx}
                    fill={tileInk(b.state)}
                  />
                ) : null}
              </motion.g>
            );
          })}
        </AnimatePresence>
        {/* every stem before any tag, so a stem never cuts through a name */}
        {l.tags.map((g) => (
          <motion.g key={g.id} initial={false} animate={{ x: g.cx }} transition={t}>
            <line
              x1={0}
              x2={0}
              y1={g.y + g.h}
              y2={g.stemTo}
              stroke="var(--accent-strong)"
              strokeWidth={1.5}
            />
          </motion.g>
        ))}
        {l.tags.map((g) => (
          <motion.g key={g.id} initial={false} animate={{ x: g.x }} transition={t}>
            <rect
              x={0}
              y={g.y}
              width={g.w}
              height={g.h}
              rx={4}
              fill="var(--card)"
              stroke="var(--accent-strong)"
            />
            <SceneText
              box={{ x: 0, y: g.y, w: g.w, h: g.h }}
              text={g.text}
              fontPx={l.fontPx}
              weight={700}
              fill="var(--accent-strong)"
            />
          </motion.g>
        ))}
      </svg>
    </div>
  );
}
