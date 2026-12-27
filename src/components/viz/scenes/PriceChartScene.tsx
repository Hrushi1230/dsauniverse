import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { CellState, PriceChartScene as PriceChartFrame } from "@/engine/types";
import { cn } from "@/lib/utils";
import { FILL, INK } from "@/components/viz/tokens";
import { useVizMotion } from "@/components/viz/vizTiming";
import { GaugeBar, SceneText } from "@/components/viz/scenes/primitives";
import { useAfterFirstRender } from "@/components/viz/scenes/sceneUtils";
import { useElementSize } from "@/hooks/useElementSize";
import { layoutPriceChart, type TradeShape } from "@/lib/scenes/priceChartLayout";

export interface PriceChartSceneProps {
  frame: PriceChartFrame;
  className?: string;
}

/** Point paint. Colour is never alone: a day not seen yet is hollow, and the buy, today and
 * sell days carry a word under the table. */
function pointPaint(state: CellState): { fill: string; stroke: string; strokeWidth: number } {
  switch (state) {
    case "active":
      return { fill: FILL.active, stroke: "var(--viz-edge-tree)", strokeWidth: 2 };
    case "frontier":
      return { fill: FILL.frontier, stroke: INK.frontier, strokeWidth: 2 };
    case "found":
      return { fill: FILL.found, stroke: "var(--ink)", strokeWidth: 2 };
    case "visited":
      return { fill: FILL.visited, stroke: "var(--slate)", strokeWidth: 1.5 };
    default:
      return { fill: "var(--card)", stroke: "var(--slate-soft)", strokeWidth: 1.5 };
  }
}

function describe(frame: PriceChartFrame): string {
  const { prices, today, low, trade, best, stage } = frame;
  const parts = [`Price chart of ${prices.length} days with prices ${prices.join(", ")}.`];
  if (stage !== "done") parts.push(`Today is day ${today + 1}.`);
  if (low !== null) parts.push(`Cheapest day so far is day ${low + 1} at ${prices[low]}.`);
  if (trade) {
    parts.push(`Buy day ${trade.buy + 1}, sell day ${trade.sell + 1}: profit ${trade.profit}.`);
  }
  parts.push(`Best profit ${stage === "done" ? "is" : "so far"} ${best?.profit ?? 0}.`);
  return parts.join(" ");
}

/**
 * The price chart for best-time-to-buy-and-sell-stock. The line draws in one day at a time; a
 * level line runs from the cheapest day so far to today, and a bar rises from it to today's
 * price, so the bar's height IS the profit. The best trade stays as a dashed copy of that shape.
 *
 * Pure `(frame) => SVG`. Motion is transform, opacity and pathLength only.
 */
export function PriceChartScene({ frame, className }: PriceChartSceneProps): React.ReactElement {
  const [ref, size] = useElementSize<HTMLDivElement>({ width: 720, height: 400 });
  const { transition, instant } = useVizMotion();
  const later = useAfterFirstRender();
  const layout = React.useMemo(() => layoutPriceChart(frame, size), [frame, size]);
  const t = instant ? { duration: 0 } : transition;
  const fadeIn = later && !instant ? { opacity: 0 } : false;
  const draws = later && !instant;
  const fs = layout.fontPx;
  const { points, lowLine, trade, best, profitPill, gauge, plot } = layout;
  const done = frame.stage === "done";
  const gridBottom = layout.columns[0]!.box.y;
  const shapeKey = (s: TradeShape): string => `${s.buyDay}-${s.sellDay}`;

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
        {/* one faint guide per day, tying each point to its column in the table */}
        {points.map((p) => (
          <line
            key={`guide-${p.day}`}
            x1={p.cx}
            x2={p.cx}
            y1={plot.y - p.r}
            y2={gridBottom}
            stroke="var(--hairline)"
            strokeWidth={1}
          />
        ))}

        {/* table columns the step is about */}
        {layout.columns.map(({ day, box }) => {
          const state = frame.states[day];
          if (state !== "active" && state !== "frontier" && state !== "found") return null;
          return (
            <rect
              key={`col-${day}`}
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              rx={4}
              fill={FILL[state]}
              fillOpacity={state === "frontier" ? 0.7 : 0.2}
            />
          );
        })}

        {/* best trade so far, dashed, while another one (or none) is on show */}
        {best ? (
          <motion.g
            key={`best-${shapeKey(best)}`}
            initial={fadeIn}
            animate={{ opacity: 1 }}
            transition={t}
            stroke="var(--accent-strong)"
            strokeWidth={1.5}
            strokeDasharray="5 4"
            fill="none"
          >
            <line x1={best.x1} x2={best.bar.x} y1={best.lowY} y2={best.lowY} />
            <rect x={best.bar.x} y={best.bar.y} width={best.bar.w} height={best.bar.h} />
          </motion.g>
        ) : null}

        {/* the profit bar: rises from the lowest price to the selling price */}
        <AnimatePresence initial={false}>
          {trade && trade.bar.h > 0 ? (
            <motion.rect
              key={`bar-${shapeKey(trade)}`}
              x={trade.bar.x}
              y={trade.bar.y}
              width={trade.bar.w}
              height={trade.bar.h}
              fill={done ? "var(--viz-found)" : "var(--viz-active)"}
              fillOpacity={0.35}
              stroke="var(--viz-edge-tree)"
              strokeWidth={1.5}
              style={{ originX: 0.5, originY: 1 }}
              initial={instant ? false : { scaleY: 0 }}
              animate={{ scaleY: 1 }}
              exit={{ opacity: 0, transition: { duration: instant ? 0 : 0.12 } }}
              transition={t}
            />
          ) : null}
        </AnimatePresence>

        {/* prices: seen days are a solid line that draws in, days ahead stay faint and dashed */}
        {points.slice(1).map((p, i) => {
          const q = points[i]!;
          const seen = p.day <= frame.today;
          return seen ? (
            <motion.line
              key={`seg-${p.day}`}
              x1={q.cx}
              y1={q.cy}
              x2={p.cx}
              y2={p.cy}
              stroke="var(--slate)"
              strokeWidth={2}
              strokeLinecap="round"
              initial={draws ? { pathLength: 0 } : false}
              animate={{ pathLength: 1 }}
              transition={t}
            />
          ) : (
            <line
              key={`ahead-${p.day}`}
              x1={q.cx}
              y1={q.cy}
              x2={p.cx}
              y2={p.cy}
              stroke="var(--slate-soft)"
              strokeOpacity={0.6}
              strokeWidth={1.25}
              strokeDasharray="2 5"
            />
          );
        })}

        {/* the lowest price so far, carried forward from its day to today */}
        {lowLine && lowLine.x2 > lowLine.x1 ? (
          <motion.line
            key={`low-${frame.low}-${frame.today}`}
            x1={lowLine.x1}
            x2={lowLine.x2}
            y1={lowLine.y}
            y2={lowLine.y}
            stroke={INK.frontier}
            strokeWidth={2}
            initial={
              draws && frame.stage === "measure"
                ? { pathLength: (frame.today - 1 - frame.low!) / (frame.today - frame.low!) }
                : false
            }
            animate={{ pathLength: 1 }}
            transition={t}
          />
        ) : null}
        {done && trade ? (
          <line
            x1={trade.x1}
            x2={trade.x2}
            y1={trade.lowY}
            y2={trade.lowY}
            stroke="var(--viz-edge-tree)"
            strokeWidth={2}
          />
        ) : null}

        {points.map((p) => {
          const paint = pointPaint(p.state);
          return (
            <circle
              key={`pt-${p.day}`}
              cx={p.cx}
              cy={p.cy}
              r={p.r}
              fill={paint.fill}
              stroke={paint.stroke}
              strokeWidth={paint.strokeWidth}
            />
          );
        })}

        {profitPill && trade ? (
          <motion.g
            key={`pill-${shapeKey(trade)}`}
            initial={fadeIn}
            animate={{ opacity: 1 }}
            transition={t}
          >
            <rect
              x={profitPill.x}
              y={profitPill.y}
              width={profitPill.w}
              height={profitPill.h}
              rx={profitPill.h / 2}
              fill="var(--card)"
              stroke="var(--viz-edge-tree)"
              strokeWidth={1.5}
            />
            <SceneText box={profitPill} text={profitPill.text!} fontPx={fs} weight={700} />
          </motion.g>
        ) : null}

        {/* the table */}
        {layout.headers.map((h) => (
          <SceneText
            key={h.id}
            box={h}
            text={h.text!}
            fontPx={fs}
            align="start"
            fill="var(--slate)"
          />
        ))}
        {layout.dayTexts.map((d) => (
          <SceneText key={d.id} box={d} text={d.text!} fontPx={fs} fill="var(--slate)" />
        ))}
        {layout.priceTexts.map((p, i) => (
          <SceneText
            key={p.id}
            box={p}
            text={p.text!}
            fontPx={fs}
            weight={600}
            fill={frame.states[i] === "idle" ? "var(--slate)" : "var(--ink)"}
          />
        ))}

        {/* buy / today / sell tags: they slide as the days pass */}
        {layout.tags.map((tag, i) => {
          const buy = tag.text !== "today" && !done;
          const fill = done ? FILL.found : buy ? FILL.frontier : FILL.active;
          const ink = done ? INK.found : buy ? INK.frontier : INK.active;
          const key = i === layout.tags.length - 1 ? "last" : "first";
          return (
            <motion.g key={key} initial={fadeIn} animate={{ opacity: 1 }} transition={t}>
              <motion.path
                d={`M -5 ${tag.y + 1} L 0 ${tag.y - 5} L 5 ${tag.y + 1} Z`}
                fill={fill}
                initial={false}
                animate={{ x: tag.caretX }}
                transition={t}
              />
              <motion.g initial={false} animate={{ x: tag.x }} transition={t}>
                <rect x={0} y={tag.y} width={tag.w} height={tag.h} rx={tag.h / 2} fill={fill} />
                <SceneText
                  box={{ x: 0, y: tag.y, w: tag.w, h: tag.h }}
                  text={tag.text!}
                  fontPx={fs}
                  weight={600}
                  fill={ink}
                />
              </motion.g>
            </motion.g>
          );
        })}

        {/* gauge: today's profit against the best */}
        <SceneText box={gauge.now.text} text={gauge.now.text.text!} fontPx={fs} align="start" />
        <GaugeBar
          track={gauge.now.track}
          fraction={gauge.now.fraction}
          fill="var(--viz-active)"
          transition={transition}
          instant={instant}
        />
        <rect
          x={gauge.best.swatch.x + 1}
          y={gauge.best.swatch.y}
          width={gauge.best.swatch.w - 2}
          height={gauge.best.swatch.h}
          fill="none"
          stroke="var(--accent-strong)"
          strokeWidth={1.5}
          strokeDasharray="3 2"
        />
        <SceneText
          box={gauge.best.text}
          text={gauge.best.text.text!}
          fontPx={fs}
          align="start"
          weight={frame.verdict === "new-best" || done ? 700 : undefined}
          fill={frame.verdict === "new-best" || done ? "var(--accent-strong)" : "var(--ink)"}
        />
        <GaugeBar
          track={gauge.best.track}
          fraction={gauge.best.fraction}
          fill="var(--accent-strong)"
          transition={transition}
          instant={instant}
        />
      </svg>
    </div>
  );
}

export default PriceChartScene;
