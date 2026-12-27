import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Target, X } from "lucide-react";
import type { CellState, WaterTankScene as WaterTankFrame } from "@/engine/types";
import { cn } from "@/lib/utils";
import { FILL, INK } from "@/components/viz/tokens";
import { useVizMotion } from "@/components/viz/vizTiming";
import { GaugeBar, HatchPattern, SceneText } from "@/components/viz/scenes/primitives";
import { MONO, useAfterFirstRender } from "@/components/viz/scenes/sceneUtils";
import { useElementSize } from "@/hooks/useElementSize";
import { layoutWaterTank, type WaterTankLayout } from "@/lib/scenes/waterTankLayout";

export interface WaterTankSceneProps {
  frame: WaterTankFrame;
  className?: string;
}

/** Wall paint per state. Colour is never alone: excluded is hatched, found is double-outlined,
 * the shorter wall carries a caret, and the pair carries L/R tags. */
function wallPaint(state: CellState): { fill: string; stroke: string; strokeWidth: number } {
  switch (state) {
    case "active":
      return { fill: FILL.active, stroke: "var(--viz-edge-tree)", strokeWidth: 1.5 };
    case "frontier":
      return { fill: FILL.frontier, stroke: INK.frontier, strokeWidth: 2 };
    case "found":
      return { fill: FILL.found, stroke: "var(--ink)", strokeWidth: 2.5 };
    case "excluded":
      return { fill: FILL.excluded, stroke: INK.excluded, strokeWidth: 1 };
    default:
      return { fill: FILL.idle, stroke: "var(--slate-soft)", strokeWidth: 1 };
  }
}

/** The tick's line from the ground up to the water line, split around its label when the label
 * sits on the tick (a dimension line broken by its number). Pairs of [from y, to y]. */
function tickSegments(
  levelTick: NonNullable<WaterTankLayout["levelTick"]>,
): Array<[number, number]> {
  const { tick, label } = levelTick;
  const top = tick.y;
  const bottom = tick.y + tick.h;
  const cx = tick.x + 1;
  if (!label || cx < label.x || cx > label.x + label.w || label.y < top) return [[bottom, top]];
  return [
    [bottom, Math.min(bottom, label.y + label.h + 2)],
    [Math.max(top, label.y - 2), top],
  ].filter(([a, b]) => a - b > 0.5) as Array<[number, number]>;
}

function describe(frame: WaterTankFrame, layout: WaterTankLayout): string {
  const parts = [
    `Water tank with ${frame.heights.length} walls of height ${frame.heights.join(", ")}.`,
  ];
  if (frame.pair && frame.level !== null) {
    const width = frame.pair.right - frame.pair.left;
    parts.push(
      `Water between positions ${frame.pair.left} and ${frame.pair.right}: width ${width} times level ${frame.level} equals ${width * frame.level}.`,
    );
  } else if (frame.pair) {
    parts.push(
      `Pointers at positions ${frame.pair.left} and ${frame.pair.right}, not measured yet.`,
    );
  }
  if (frame.best) parts.push(`Best so far ${frame.best.area}.`);
  if (layout.scale < 1) parts.push("Drawing shrunk to fit.");
  return parts.join(" ");
}

/**
 * The water-tank scene for container-with-most-water: walls whose height is proportional to
 * their value, water between the two chosen walls up to the shorter one, and a gauge that
 * reads width x level = area. Pure `(frame) => SVG`: it measures its own box, asks
 * `layoutWaterTank` where everything goes, and paints exactly those boxes.
 *
 * Motion is transform, opacity and pathLength only: the water rises by `scaleY` from the
 * ground, the level line draws in, the pointer tags and the gauge bars slide by transform.
 */
export function WaterTankScene({ frame, className }: WaterTankSceneProps): React.ReactElement {
  const [ref, size] = useElementSize<HTMLDivElement>({ width: 720, height: 400 });
  const { transition, instant } = useVizMotion();
  const later = useAfterFirstRender();
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const layout = React.useMemo(() => layoutWaterTank(frame, size), [frame, size]);
  const t = instant ? { duration: 0 } : transition;
  const fadeIn = later && !instant ? { opacity: 0 } : false;
  const fs = layout.fontPx;
  const { water, levelLine, outline, gauge, ghost, arrow, dimension, levelTick, caption } = layout;
  const waterKey = frame.pair ? `${frame.pair.left}-${frame.pair.right}-${frame.level}` : "none";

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
        aria-label={describe(frame, layout)}
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${layout.canvas.width} ${layout.canvas.height}`}
        className="absolute inset-0 block"
      >
        <defs>
          <HatchPattern id={`hatch-${uid}`} stroke={INK.excluded} />
        </defs>

        {/* ground */}
        <line
          x1={layout.ground.x1 - 4}
          x2={layout.ground.x2 + 4}
          y1={layout.ground.y}
          y2={layout.ground.y}
          stroke="var(--ink)"
          strokeWidth={2}
          strokeLinecap="round"
        />

        {/* water: rises from the ground by scaleY (origin at the baseline) */}
        <AnimatePresence initial={false}>
          {water ? (
            <motion.rect
              key={`water-${waterKey}`}
              x={water.x}
              y={water.y}
              width={water.w}
              height={water.h}
              fill="var(--viz-active)"
              fillOpacity={0.22}
              style={{ originX: 0.5, originY: 1 }}
              initial={instant ? false : { scaleY: 0 }}
              animate={{ scaleY: 1 }}
              exit={instant ? { opacity: 0, transition: { duration: 0 } } : { scaleY: 0 }}
              transition={t}
            />
          ) : null}
        </AnimatePresence>

        {/* the container just measured, faint, while the dropped wall is being left behind */}
        {ghost ? (
          <motion.rect
            key={`ghost-${ghost.x}-${ghost.w}-${ghost.h}`}
            x={ghost.x}
            y={ghost.y}
            width={ghost.w}
            height={ghost.h}
            fill="var(--viz-active)"
            fillOpacity={0.1}
            stroke="var(--viz-edge-active)"
            strokeOpacity={0.6}
            strokeWidth={1}
            strokeDasharray="2 3"
            initial={fadeIn}
            animate={{ opacity: 1 }}
            transition={t}
          />
        ) : null}

        {/* best container so far, only when it is not the one on show */}
        {outline ? (
          <motion.rect
            key={`outline-${outline.box.x}-${outline.box.w}-${outline.box.h}`}
            x={outline.box.x}
            y={outline.box.y}
            width={outline.box.w}
            height={outline.box.h}
            fill="none"
            stroke="var(--accent-strong)"
            strokeWidth={1.5}
            strokeDasharray="6 4"
            initial={fadeIn}
            animate={{ opacity: 1 }}
            transition={t}
          />
        ) : null}

        {/* level line: draws in from the left edge of the water */}
        <AnimatePresence initial={false}>
          {levelLine ? (
            <motion.line
              key={`level-${waterKey}`}
              x1={levelLine.x}
              x2={levelLine.x + levelLine.w}
              y1={levelLine.y + 1}
              y2={levelLine.y + 1}
              stroke="var(--viz-edge-tree)"
              strokeWidth={2}
              initial={instant ? false : { pathLength: 0, opacity: 1 }}
              animate={{ pathLength: 1, opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: instant ? 0 : 0.12 } }}
              transition={t}
            />
          ) : null}
        </AnimatePresence>

        {/* index ticks along the ground: positions, kept apart from heights */}
        {layout.walls.map((w) => (
          <line
            key={`tick-${w.id}`}
            x1={w.cx}
            x2={w.cx}
            y1={layout.ground.y + 1}
            y2={layout.ground.y + 4}
            stroke="var(--slate-soft)"
            strokeWidth={1}
          />
        ))}

        {/* walls */}
        {layout.walls.map((w) => {
          const paint = wallPaint(w.state);
          return (
            <g key={w.id}>
              <rect
                x={w.x}
                y={w.y}
                width={w.w}
                height={w.h}
                rx={Math.min(2, w.w / 3)}
                fill={paint.fill}
                stroke={paint.stroke}
                strokeWidth={paint.strokeWidth}
              />
              {w.state === "excluded" ? (
                <rect
                  x={w.x}
                  y={w.y}
                  width={w.w}
                  height={w.h}
                  rx={Math.min(2, w.w / 3)}
                  fill={`url(#hatch-${uid})`}
                />
              ) : null}
            </g>
          );
        })}

        {/* level tick: the water's depth, drawn up from the ground inside the tank. Only with its
            label: a bare tick is an unexplained mark (the surface and the badge still show it) */}
        {levelTick?.label ? (
          <motion.g
            key={`tick-${waterKey}`}
            initial={fadeIn}
            animate={{ opacity: 1 }}
            transition={t}
          >
            {tickSegments(levelTick).map(([y1, y2]) => (
              <motion.line
                key={`${y1}`}
                x1={levelTick.tick.x + 1}
                x2={levelTick.tick.x + 1}
                y1={y1}
                y2={y2}
                stroke="var(--ink)"
                strokeWidth={1.5}
                initial={instant ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={t}
              />
            ))}
            <line
              x1={levelTick.tick.x - 2}
              x2={levelTick.tick.x + 4}
              y1={levelTick.tick.y}
              y2={levelTick.tick.y}
              stroke="var(--ink)"
              strokeWidth={1.5}
            />
            {levelTick.label ? (
              <SceneText
                box={levelTick.label}
                text={levelTick.label.text!}
                fontPx={fs}
                fill="var(--ink)"
                weight={600}
                halo
              />
            ) : null}
          </motion.g>
        ) : null}
        {outline?.label ? (
          <SceneText
            box={outline.label}
            text={outline.label.text!}
            fontPx={fs}
            fill="var(--accent-strong)"
            weight={600}
          />
        ) : null}

        {/* the move: an arrow from the dropped wall to the pointer's new wall draws in */}
        {arrow ? (
          <motion.g key={`arrow-${arrow.x1}-${arrow.x2}`}>
            <motion.line
              x1={arrow.x1}
              x2={arrow.x2 - Math.sign(arrow.x2 - arrow.x1) * 5}
              y1={arrow.y}
              y2={arrow.y}
              stroke="var(--ink)"
              strokeWidth={2}
              strokeLinecap="round"
              initial={instant ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={t}
            />
            <motion.polygon
              points={`${arrow.x2},${arrow.y} ${arrow.x2 - Math.sign(arrow.x2 - arrow.x1) * 7},${arrow.y - 4.5} ${arrow.x2 - Math.sign(arrow.x2 - arrow.x1) * 7},${arrow.y + 4.5}`}
              fill="var(--ink)"
              initial={instant ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={t}
            />
          </motion.g>
        ) : null}

        {/* why: one short line above the tank, when the picture needs it */}
        {caption ? (
          <SceneText
            box={caption}
            text={caption.text!}
            fontPx={fs}
            fill="var(--ink)"
            weight={500}
          />
        ) : null}

        {/* each wall's height sits on top of the wall; the wall that sets the level gets a badge */}
        {layout.heightLabels.map((label) => (
          <g key={label.id}>
            {label.chip ? (
              <rect
                x={label.x}
                y={label.y + 1}
                width={label.w}
                height={label.h - 2}
                rx={(label.h - 2) / 2}
                fill={label.chip === "shorter" ? FILL.frontier : "var(--card)"}
                stroke={label.chip === "shorter" ? INK.frontier : "var(--viz-edge-tree)"}
                strokeWidth={1.5}
              />
            ) : null}
            <SceneText
              box={label}
              text={label.text!}
              fontPx={fs}
              fill={label.chip === "shorter" ? INK.frontier : "var(--ink)"}
              weight={label.chip ? 700 : 600}
              halo={!label.chip}
            />
          </g>
        ))}

        {/* positions, small and muted under the ground (bold under a pointer) */}
        {layout.indexLabels.map((label) => (
          <SceneText
            key={label.id}
            box={label}
            text={label.text!}
            fontPx={fs}
            fill={label.pointed ? "var(--accent-strong)" : "var(--slate)"}
            weight={label.pointed ? 700 : 400}
          />
        ))}

        {/* the width, as a dimension line between the two pointers */}
        {dimension ? (
          <g>
            <line
              x1={dimension.line.x}
              x2={dimension.line.x + dimension.line.w}
              y1={dimension.line.y + 1}
              y2={dimension.line.y + 1}
              stroke="var(--viz-edge-tree)"
              strokeWidth={1.5}
            />
            <SceneText
              box={dimension.label}
              text={dimension.label.text!}
              fontPx={fs}
              fill="var(--viz-edge-tree)"
              weight={600}
            />
          </g>
        ) : null}

        {/* pointer tags slide by translate */}
        {layout.tags.map((tag) => {
          const best = tag.name === "best";
          return (
            <React.Fragment key={tag.id}>
              <motion.g
                initial={fadeIn ? { opacity: 0, x: tag.caret.x } : false}
                animate={{ x: tag.caret.x, opacity: 1 }}
                transition={t}
              >
                <polygon
                  points={`0,${tag.caret.y + tag.caret.h} ${tag.caret.w},${tag.caret.y + tag.caret.h} ${tag.caret.w / 2},${tag.caret.y}`}
                  fill={best ? "var(--accent-strong)" : "var(--viz-edge-tree)"}
                />
              </motion.g>
              <motion.g
                initial={fadeIn ? { opacity: 0, x: tag.pill.x } : false}
                animate={{ x: tag.pill.x, opacity: 1 }}
                transition={t}
              >
                <rect
                  x={0}
                  y={tag.pill.y}
                  width={tag.pill.w}
                  height={tag.pill.h}
                  rx={tag.pill.h / 2}
                  fill={best ? FILL.found : "var(--card)"}
                  stroke={best ? "var(--accent-strong)" : "var(--viz-edge-tree)"}
                  strokeWidth={1.5}
                />
                {best ? (
                  <>
                    <Target
                      x={6}
                      y={tag.pill.y + (tag.pill.h - 12) / 2}
                      size={12}
                      strokeWidth={2}
                      color={INK.found}
                      aria-hidden="true"
                    />
                    <SceneText
                      box={{ x: 22, y: tag.pill.y, w: tag.pill.w - 28, h: tag.pill.h }}
                      text={tag.text}
                      fontPx={fs}
                      fill={INK.found}
                      align="start"
                      weight={600}
                    />
                  </>
                ) : (
                  <SceneText
                    box={{ x: 0, y: tag.pill.y, w: tag.pill.w, h: tag.pill.h }}
                    text={tag.text}
                    fontPx={fs}
                    fill="var(--ink)"
                    weight={600}
                  />
                )}
              </motion.g>
            </React.Fragment>
          );
        })}

        {/* gauge: width x level = area, with the area as a bar */}
        <SceneText
          box={gauge.now.text}
          text={gauge.now.text.text!}
          fontPx={fs}
          fill="var(--ink)"
          align="start"
        />
        <GaugeBar
          track={gauge.now.track}
          fraction={gauge.now.fraction}
          fill="var(--viz-active)"
          transition={transition}
          instant={instant}
        />
        {gauge.best ? (
          <>
            {gauge.best.track ? (
              <rect
                x={gauge.best.swatch.x}
                y={gauge.best.swatch.y}
                width={gauge.best.swatch.w}
                height={gauge.best.swatch.h}
                rx={2}
                fill="none"
                stroke="var(--accent-strong)"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
            ) : (
              <rect
                x={gauge.best.swatch.x + gauge.best.swatch.w / 2 - 1}
                y={gauge.best.swatch.y - 3}
                width={2}
                height={gauge.best.swatch.h + 6}
                fill="var(--accent-strong)"
              />
            )}
            <SceneText
              box={gauge.best.text}
              text={gauge.best.text.text!}
              fontPx={fs}
              fill="var(--ink)"
              align="start"
            />
            {gauge.best.track && gauge.best.fill ? (
              <GaugeBar
                track={gauge.best.track}
                fraction={gauge.best.fraction}
                fill="var(--accent-strong)"
                transition={transition}
                instant={instant}
              />
            ) : null}
            {gauge.best.tick ? (
              <motion.rect
                y={gauge.best.tick.y}
                width={gauge.best.tick.w}
                height={gauge.best.tick.h}
                fill="var(--accent-strong)"
                initial={false}
                animate={{ x: gauge.best.tick.x }}
                transition={t}
              />
            ) : null}
          </>
        ) : null}
        {gauge.chip ? (
          <motion.g
            key={`chip-${frame.verdict}`}
            initial={fadeIn}
            animate={{ opacity: 1 }}
            transition={t}
          >
            <rect
              x={gauge.chip.x}
              y={gauge.chip.y}
              width={gauge.chip.w}
              height={gauge.chip.h}
              rx={gauge.chip.h / 2}
              fill={gauge.chip.verdict === "new-best" ? FILL.found : "var(--card)"}
              stroke={
                gauge.chip.verdict === "new-best" ? "var(--accent-strong)" : "var(--slate-soft)"
              }
              strokeWidth={1.5}
            />
            {gauge.chip.verdict === "new-best" ? (
              <Target
                x={gauge.chip.x + 8}
                y={gauge.chip.y + (gauge.chip.h - 12) / 2}
                size={12}
                strokeWidth={2}
                color={INK.found}
                aria-hidden="true"
              />
            ) : (
              <X
                x={gauge.chip.x + 8}
                y={gauge.chip.y + (gauge.chip.h - 12) / 2}
                size={12}
                strokeWidth={2}
                color="var(--slate)"
                aria-hidden="true"
              />
            )}
            <text
              x={gauge.chip.x + 24}
              y={gauge.chip.y + gauge.chip.h / 2}
              dominantBaseline="central"
              fontSize={fs}
              fontFamily={MONO}
              fontWeight={600}
              fill={gauge.chip.verdict === "new-best" ? INK.found : "var(--slate)"}
            >
              {gauge.chip.text}
            </text>
          </motion.g>
        ) : null}
      </svg>
    </div>
  );
}

export default WaterTankScene;
