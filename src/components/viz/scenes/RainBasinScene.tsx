import * as React from "react";
import { motion } from "framer-motion";
import type { CellState, RainBasinScene as RainBasinFrame } from "@/engine/types";
import { cn } from "@/lib/utils";
import { FILL, INK } from "@/components/viz/tokens";
import { useVizMotion } from "@/components/viz/vizTiming";
import { HatchPattern, SceneText } from "@/components/viz/scenes/primitives";
import { useAfterFirstRender } from "@/components/viz/scenes/sceneUtils";
import { useElementSize } from "@/hooks/useElementSize";
import { layoutRainBasin } from "@/lib/scenes/rainBasinLayout";

export interface RainBasinSceneProps {
  frame: RainBasinFrame;
  className?: string;
}

const WATER = "var(--viz-active)";

/** Ground paint: a column that is not settled yet has a dashed outline, so state is not colour alone. */
function ground(state: CellState): { fill: string; stroke: string; dash?: string } {
  switch (state) {
    case "active":
      return { fill: FILL.active, stroke: "var(--viz-edge-tree)" };
    case "frontier":
      return { fill: FILL.frontier, stroke: INK.frontier };
    case "visited":
      return { fill: FILL.visited, stroke: "var(--slate)" };
    default:
      return { fill: FILL.idle, stroke: "var(--slate-soft)", dash: "3 3" };
  }
}

function describe(f: RainBasinFrame): string {
  const parts = [`Ground heights ${f.heights.join(", ")}.`];
  if (f.left !== null) parts.push(`L is at index ${f.left}, R is at index ${f.right}.`);
  parts.push(`Tallest wall from the left ${f.leftMax}, from the right ${f.rightMax}.`);
  parts.push(
    `Water per column: ${f.water.map((w) => (w === null ? "not checked" : w)).join(", ")}.`,
  );
  parts.push(`Total water ${f.total}.`);
  return parts.join(" ");
}

/**
 * Trapping rain water. Water rises column by column to the lower of the two wall lines, on a
 * grid of unit squares, so the total can be counted straight off the picture.
 *
 * Pure `(frame) => SVG`. Motion is transform, opacity and pathLength only.
 */
export function RainBasinScene({ frame, className }: RainBasinSceneProps): React.ReactElement {
  const [ref, size] = useElementSize<HTMLDivElement>({ width: 720, height: 400 });
  const { transition, instant } = useVizMotion();
  const later = useAfterFirstRender();
  const L = React.useMemo(() => layoutRainBasin(frame, size), [frame, size]);
  const t = instant ? { duration: 0 } : transition;
  const moves = later && !instant;
  const fs = L.fontPx;
  const floor = L.plot.y + L.plot.h;
  const hatch = React.useId();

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
        <defs>
          <HatchPattern id={hatch} stroke="var(--slate)" />
        </defs>
        {L.readout.map((r) => (
          <g key={r.id}>
            {r.swatch ? (
              <rect
                x={r.swatch.x}
                y={r.swatch.y}
                width={r.swatch.w}
                height={r.swatch.h}
                fill={WATER}
                fillOpacity={0.6}
                stroke="var(--viz-edge-tree)"
              />
            ) : null}
            <SceneText box={r} text={r.text!} fontPx={fs} align="start" weight={600} />
          </g>
        ))}

        {/* table columns the step is about */}
        {L.columns.map((c, i) => {
          const state = frame.states[i];
          if (state !== "active" && state !== "frontier") return null;
          return (
            <rect
              key={i}
              x={c.x}
              y={c.y}
              width={c.w}
              height={c.h}
              rx={4}
              fill={FILL[state]}
              fillOpacity={state === "frontier" ? 0.7 : 0.2}
            />
          );
        })}

        {L.bars.map((bar) => {
          const paint = ground(bar.state);
          const box = { x: bar.x + 0.5, y: bar.y, width: bar.w - 1, height: bar.h };
          return bar.h > 0 ? (
            <g key={bar.index}>
              <rect
                {...box}
                fill={paint.fill}
                stroke={paint.stroke}
                strokeWidth={1}
                strokeDasharray={paint.dash}
              />
              {/* settled ground is hatched like earth, so it never reads as water */}
              {bar.state === "visited" ? (
                <rect {...box} fill={`url(#${hatch})`} fillOpacity={0.3} />
              ) : null}
            </g>
          ) : null;
        })}
        {L.water.map((w) => (
          <motion.rect
            key={w.index}
            x={w.x}
            y={w.y}
            width={w.w}
            height={w.h}
            fill={WATER}
            fillOpacity={0.6}
            style={{ originX: 0.5, originY: 1 }}
            initial={moves ? { scaleY: 0 } : false}
            animate={{ scaleY: 1 }}
            transition={t}
          />
        ))}

        {/* unit squares: over ground and water, so the water can be counted */}
        {L.grid.map((y) => (
          <line
            key={y}
            x1={L.plot.x}
            x2={L.plot.x + L.plot.w}
            y1={y}
            y2={y}
            stroke="var(--slate-soft)"
            strokeOpacity={0.35}
          />
        ))}
        <line
          x1={L.plot.x}
          x2={L.plot.x + L.plot.w}
          y1={floor}
          y2={floor}
          stroke="var(--slate)"
          strokeWidth={2}
        />

        {/* a marker over the column being settled, needed when its ground is 0 high */}
        {frame.side ? (
          <rect
            x={L.columns[frame.side === "left" ? frame.left! : frame.right!]!.x}
            y={floor - 2}
            width={L.columns[0]!.w}
            height={4}
            fill={FILL.active}
          />
        ) : null}

        {(
          [
            ["left", L.leftLine],
            ["right", L.rightLine],
          ] as const
        ).map(([side, line]) =>
          line ? (
            <g key={side}>
              <motion.g initial={false} animate={{ y: line.y }} transition={t}>
                <motion.rect
                  x={0}
                  y={-1.5}
                  width={100}
                  height={3}
                  fill={INK.frontier}
                  fillOpacity={frame.side === null || frame.side === side ? 1 : 0.45}
                  style={{ originX: 0, originY: 0.5 }}
                  initial={false}
                  animate={{ x: line.x1, scaleX: (line.x2 - line.x1) / 100 }}
                  transition={t}
                />
              </motion.g>
              <SceneText
                box={line.label}
                text={line.label.text!}
                fontPx={fs}
                weight={700}
                fill={INK.frontier}
              />
            </g>
          ) : null,
        )}

        {L.headers.map((h) => (
          <SceneText
            key={h.id}
            box={h}
            text={h.text!}
            fontPx={fs}
            align="start"
            fill="var(--slate)"
          />
        ))}
        {L.texts.map((c) => (
          <SceneText
            key={c.id}
            box={c}
            text={c.text!}
            fontPx={fs}
            weight={c.row === "index" ? undefined : 600}
            fill={
              c.row === "index"
                ? "var(--slate)"
                : c.row === "water" && c.text !== "0"
                  ? "var(--accent-strong)"
                  : "var(--ink)"
            }
          />
        ))}

        {L.tags.map((tag) => (
          <g key={tag.text === "R" ? "R" : "L"}>
            <motion.path
              d={`M -5 ${tag.y + 1} L 0 ${tag.y - 5} L 5 ${tag.y + 1} Z`}
              fill="var(--ink)"
              initial={false}
              animate={{ x: tag.caretX }}
              transition={t}
            />
            <motion.g initial={false} animate={{ x: tag.x }} transition={t}>
              <rect x={0} y={tag.y} width={tag.w} height={tag.h} rx={tag.h / 2} fill="var(--ink)" />
              <SceneText
                box={{ ...tag, x: 0 }}
                text={tag.text!}
                fontPx={fs}
                weight={600}
                fill="var(--card)"
              />
            </motion.g>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default RainBasinScene;
