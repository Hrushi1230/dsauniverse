import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { CellState, ChainScene as ChainFrame } from "@/engine/types";
import { cn } from "@/lib/utils";
import { FILL, INK } from "@/components/viz/tokens";
import { useVizMotion } from "@/components/viz/vizTiming";
import { SceneText } from "@/components/viz/scenes/primitives";
import { useAfterFirstRender } from "@/components/viz/scenes/sceneUtils";
import { useElementSize } from "@/hooks/useElementSize";
import { layoutChain } from "@/lib/scenes/chainLayout";

export interface ChainSceneProps {
  frame: ChainFrame;
  className?: string;
}

const LINK = {
  idle: { stroke: "var(--slate)", width: 1.75, dash: undefined },
  new: { stroke: "var(--accent-strong)", width: 2.5, dash: undefined },
  cut: { stroke: "var(--slate-soft)", width: 1.5, dash: "3 3" },
} as const;

function outline(kind: string, state: CellState): { stroke: string; dash?: string } {
  if (kind !== "value") return { stroke: "var(--slate-soft)", dash: "3 3" };
  if (state === "frontier") return { stroke: INK.frontier };
  if (state === "excluded") return { stroke: "var(--slate-soft)", dash: "3 3" };
  return { stroke: state === "idle" ? "var(--slate-soft)" : "var(--viz-edge-tree)" };
}

function describe(f: ChainFrame): string {
  const name = (id: string): string => {
    const node = f.nodes.find((v) => v.id === id)!;
    return node.kind === "null" ? "null" : node.kind === "dummy" ? "the dummy node" : node.text;
  };
  const parts = [`Linked list with ${f.nodes.filter((v) => v.kind === "value").length} nodes.`];
  for (const l of f.links)
    if (l.tone !== "cut") parts.push(`${name(l.from)} points to ${name(l.to)}.`);
  for (const p of f.pointers) parts.push(`${p.name} is on ${name(p.node)}.`);
  if (f.ruler) parts.push(`${f.ruler.label}.`);
  parts.push(...f.readout.map((r) => `${r}.`));
  return parts.join(" ");
}

/**
 * A linked list: boxes joined by `next` arrows. Arrows are drawn from the node that owns them,
 * so re-pointing one is something you see happen, and nodes slide when the list closes up or
 * hands them to another list.
 *
 * Pure `(frame) => SVG`. Motion is transform, opacity and pathLength only.
 */
export function ChainScene({ frame, className }: ChainSceneProps): React.ReactElement {
  const [ref, size] = useElementSize<HTMLDivElement>({ width: 720, height: 400 });
  const { transition, instant } = useVizMotion();
  const later = useAfterFirstRender();
  const L = React.useMemo(() => layoutChain(frame, size), [frame, size]);
  const t = instant ? { duration: 0 } : transition;
  const moves = later && !instant;
  const fadeIn = moves ? { opacity: 0 } : false;
  const gone = { opacity: 0, transition: { duration: instant ? 0 : 0.12 } };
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
        {L.labels.map((l) => (
          <SceneText
            key={l.id}
            box={l}
            text={l.text!}
            fontPx={fs}
            align="start"
            fill="var(--slate)"
          />
        ))}

        <AnimatePresence initial={false}>
          {L.links.map((l) => {
            const paint = LINK[l.tone];
            return (
              <motion.g
                key={l.key}
                initial={moves ? { x: l.x, y: l.y, opacity: 0 } : false}
                animate={{ x: l.x, y: l.y, opacity: 1 }}
                exit={gone}
                transition={t}
              >
                {paint.dash ? (
                  <path
                    d={l.d}
                    fill="none"
                    stroke={paint.stroke}
                    strokeWidth={paint.width}
                    strokeDasharray={paint.dash}
                  />
                ) : (
                  <motion.path
                    d={l.d}
                    fill="none"
                    stroke={paint.stroke}
                    strokeWidth={paint.width}
                    initial={moves ? { pathLength: 0 } : false}
                    animate={{ pathLength: 1 }}
                    transition={t}
                  />
                )}
                <path d={l.head} fill={paint.stroke} />
              </motion.g>
            );
          })}
        </AnimatePresence>

        {L.ruler ? (
          <motion.g
            key="ruler"
            initial={fadeIn}
            animate={{ opacity: 1 }}
            transition={t}
            stroke="var(--accent-strong)"
            strokeWidth={2}
          >
            <motion.rect
              x={0}
              y={L.ruler.y - 1}
              width={100}
              height={2}
              fill="var(--accent-strong)"
              stroke="none"
              style={{ originX: 0, originY: 0 }}
              initial={false}
              animate={{ x: L.ruler.x1, scaleX: (L.ruler.x2 - L.ruler.x1) / 100 }}
              transition={t}
            />
            {[L.ruler.x1, L.ruler.x2].map((x, i) => (
              <motion.line
                key={i}
                x1={0}
                x2={0}
                y1={L.ruler!.y - 7}
                y2={L.ruler!.y + 7}
                initial={false}
                animate={{ x }}
                transition={t}
              />
            ))}
            <motion.g initial={false} animate={{ x: L.ruler.pill.x }} transition={t}>
              <rect
                x={0}
                y={L.ruler.pill.y}
                width={L.ruler.pill.w}
                height={L.ruler.pill.h}
                rx={L.ruler.pill.h / 2}
                fill="var(--card)"
                strokeWidth={1.5}
              />
              <g stroke="none">
                <SceneText
                  box={{ ...L.ruler.pill, x: 0 }}
                  text={L.ruler.pill.text!}
                  fontPx={fs}
                  weight={600}
                />
              </g>
            </motion.g>
          </motion.g>
        ) : null}

        <AnimatePresence initial={false}>
          {L.nodes.map((v) => {
            const line = outline(v.kind, v.state);
            const plain = v.kind !== "value";
            return (
              <motion.g
                key={v.id}
                initial={moves ? { x: v.x, y: v.y, opacity: 0 } : false}
                animate={{ x: v.x, y: v.y, opacity: 1 }}
                exit={gone}
                transition={t}
              >
                <rect
                  x={0}
                  y={0}
                  width={v.w}
                  height={v.h}
                  rx={Math.min(10, v.w / 4)}
                  fill={plain ? "var(--card)" : FILL[v.state]}
                  stroke={line.stroke}
                  strokeWidth={1.5}
                  strokeDasharray={line.dash}
                />
                <SceneText
                  box={{ x: 0, y: 0, w: v.w, h: v.h }}
                  text={v.text!}
                  fontPx={Math.max(fs, Math.min(v.w * 0.34, v.h * 0.42))}
                  weight={600}
                  fill={plain || v.state === "excluded" ? "var(--slate)" : INK[v.state]}
                />
              </motion.g>
            );
          })}
        </AnimatePresence>

        {/* stems first: they pass behind the tags of the lanes below them */}
        <AnimatePresence initial={false}>
          {L.pointers.map((p) => (
            <motion.path
              key={`stem-${p.name}`}
              d={`M 0 ${p.y + p.h - 2} V ${p.stemTo - 5} M -4 ${p.stemTo - 6} L 0 ${p.stemTo} L 4 ${p.stemTo - 6} Z`}
              fill="var(--ink)"
              stroke="var(--ink)"
              strokeWidth={1.5}
              strokeLinejoin="round"
              initial={moves ? { x: p.cx, opacity: 0 } : false}
              animate={{ x: p.cx, opacity: 1 }}
              exit={gone}
              transition={t}
            />
          ))}
        </AnimatePresence>
        <AnimatePresence initial={false}>
          {L.pointers.map((p) => (
            <motion.g
              key={p.id}
              initial={moves ? { x: p.x, opacity: 0 } : false}
              animate={{ x: p.x, opacity: 1 }}
              exit={gone}
              transition={t}
            >
              <rect x={0} y={p.y} width={p.w} height={p.h} rx={p.h / 2} fill="var(--ink)" />
              <SceneText
                box={{ ...p, x: 0 }}
                text={p.text!}
                fontPx={fs}
                weight={600}
                fill="var(--card)"
              />
            </motion.g>
          ))}
        </AnimatePresence>
      </svg>
    </div>
  );
}

export default ChainScene;
