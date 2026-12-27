import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye } from "lucide-react";
import type { CellState, TreeStageScene as TreeStageFrame } from "@/engine/types";
import { cn } from "@/lib/utils";
import { FILL, INK } from "@/components/viz/tokens";
import { useVizMotion } from "@/components/viz/vizTiming";
import { SceneText } from "@/components/viz/scenes/primitives";
import { useAfterFirstRender } from "@/components/viz/scenes/sceneUtils";
import { useElementSize } from "@/hooks/useElementSize";
import { layoutTreeStage } from "@/lib/scenes/treeStageLayout";

export interface TreeStageSceneProps {
  frame: TreeStageFrame;
  className?: string;
}

function outline(state: CellState): { stroke: string; dash?: string } {
  if (state === "frontier") return { stroke: INK.frontier };
  if (state === "compare") return { stroke: "var(--viz-compare)" };
  if (state === "excluded") return { stroke: "var(--slate-soft)", dash: "3 3" };
  return { stroke: state === "idle" ? "var(--slate-soft)" : "var(--viz-edge-tree)" };
}
const fillOf = (state: CellState): string => (state === "excluded" ? "var(--card)" : FILL[state]);
const inkOf = (state: CellState): string => (state === "excluded" ? "var(--slate)" : INK[state]);

function describe(f: TreeStageFrame): string {
  const text = (id: string): string => f.nodes.find((n) => n.id === id)?.text ?? "";
  const parts = [
    f.nodes.length === 0 ? "Empty tree." : `Binary tree with root ${f.nodes[0]!.text}.`,
  ];
  for (const e of f.edges) parts.push(`${text(e.from)} has child ${text(e.to)}.`);
  const now = f.nodes.filter((n) => n.state === "active").map((n) => n.text);
  if (now.length > 0) parts.push(`Working on ${now.join(", ")}.`);
  for (const n of f.nodes) if (n.badge) parts.push(`${n.text} is marked ${n.badge}.`);
  if (f.sees) parts.push(`Seen from the right: ${text(f.sees)}.`);
  for (const s of f.shelves) {
    parts.push(`${s.label}: ${s.items.map((i) => i.text).join(", ") || "empty"}.`);
  }
  parts.push(...f.readout.map((r) => `${r}.`));
  return parts.join(" ");
}

/**
 * A binary tree with the extras a question needs: a band over the current level, heights beside
 * the nodes, a queue under the tree, an eye on the right, or the interval a value must lie in.
 *
 * Pure `(frame) => SVG`. Motion is transform, opacity and pathLength only: an edge is a unit
 * line that is moved and scaled, so it stays attached to its nodes while they travel.
 */
export function TreeStageScene({ frame, className }: TreeStageSceneProps): React.ReactElement {
  const [ref, size] = useElementSize<HTMLDivElement>({ width: 720, height: 400 });
  const { transition, instant } = useVizMotion();
  const later = useAfterFirstRender();
  const L = React.useMemo(() => layoutTreeStage(frame, size), [frame, size]);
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

        {L.band ? (
          <motion.rect
            key="band"
            x={L.band.x}
            y={0}
            width={L.band.w}
            height={L.band.h}
            rx={10}
            fill="var(--tint)"
            initial={moves ? { y: L.band.y, opacity: 0 } : false}
            animate={{ y: L.band.y, opacity: 1 }}
            transition={t}
          />
        ) : null}
        {L.ladder.map((l) => (
          <SceneText key={l.id} box={l} text={l.text!} fontPx={fs} fill="var(--slate)" />
        ))}

        {L.edges.map((e) => (
          <motion.line
            key={e.key}
            x1={0}
            y1={0}
            x2={1}
            y2={1}
            vectorEffect="non-scaling-stroke"
            stroke={e.tone === "path" ? "var(--accent-strong)" : "var(--slate-soft)"}
            strokeWidth={e.tone === "path" ? 3.5 : 1.5}
            strokeLinecap="round"
            style={{ originX: 0, originY: 0 }}
            initial={moves ? { x: e.x, y: e.y, scaleX: 0.01, scaleY: 0.01 } : false}
            animate={{ x: e.x, y: e.y, scaleX: e.dx, scaleY: e.dy }}
            transition={t}
          />
        ))}

        {L.nodes.map((n) => {
          const line = outline(n.state);
          return (
            <motion.g
              key={n.id}
              initial={moves && n.from ? n.from : false}
              animate={{ x: n.x, y: n.y }}
              transition={t}
            >
              <rect
                x={0}
                y={0}
                width={n.w}
                height={n.h}
                rx={n.h / 2}
                fill={fillOf(n.state)}
                stroke={line.stroke}
                strokeWidth={1.5}
                strokeDasharray={line.dash}
              />
              <SceneText
                box={{ x: 0, y: 0, w: n.w, h: n.h }}
                text={n.text!}
                fontPx={Math.max(fs, Math.min(n.w * 0.3, n.h * 0.44))}
                weight={600}
                fill={inkOf(n.state)}
              />
            </motion.g>
          );
        })}
        {L.badges.map((b) => (
          <motion.g key={b.id} initial={fadeIn} animate={{ opacity: 1 }} transition={t}>
            <rect
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              rx={4}
              fill="var(--card)"
              stroke="var(--accent-strong)"
            />
            <SceneText
              box={b}
              text={b.text!}
              fontPx={fs}
              weight={700}
              fill="var(--accent-strong)"
            />
          </motion.g>
        ))}

        {/* nothing stands to the right of a level's last node, so the line of sight is clear */}
        {L.eye ? (
          <g>
            {frame.sees ? (
              <motion.line
                key={frame.sees}
                x1={L.eye.sight.x2}
                x2={L.eye.sight.x1}
                y1={L.eye.sight.y}
                y2={L.eye.sight.y}
                stroke="var(--accent-strong)"
                strokeWidth={2}
                initial={moves ? { pathLength: 0 } : false}
                animate={{ pathLength: 1 }}
                transition={t}
              />
            ) : null}
            <motion.g initial={false} animate={{ y: L.eye.box.y }} transition={t}>
              <Eye
                x={L.eye.box.x}
                y={0}
                width={L.eye.box.w}
                height={L.eye.box.h}
                strokeWidth={1.5}
                color="var(--accent-strong)"
                aria-hidden="true"
              />
            </motion.g>
          </g>
        ) : null}

        {L.line ? (
          <g>
            <line
              x1={L.line.x1}
              x2={L.line.x2}
              y1={L.line.y}
              y2={L.line.y}
              stroke="var(--viz-edge)"
              strokeWidth={2}
            />
            <motion.rect
              x={0}
              y={L.line.y - 4}
              width={100}
              height={8}
              fill="var(--viz-visited)"
              style={{ originX: 0, originY: 0 }}
              initial={false}
              animate={{ x: L.line.from, scaleX: (L.line.to - L.line.from) / 100 }}
              transition={t}
            />
            {L.line.ticks.map((k) => (
              <g key={k.id}>
                <circle cx={k.cx} cy={L.line!.y} r={2} fill="var(--slate)" />
                <SceneText
                  box={k}
                  text={k.text!}
                  fontPx={fs}
                  weight={k.value === frame.line!.at ? 700 : undefined}
                  fill={k.value === frame.line!.at ? "var(--ink)" : "var(--slate)"}
                />
              </g>
            ))}
            {/* open circles: the limits themselves are not allowed */}
            {[L.line.lowX, L.line.highX].map((x, i) =>
              x === null ? null : (
                <motion.circle
                  key={i}
                  cx={0}
                  cy={L.line!.y}
                  r={6}
                  fill="var(--card)"
                  stroke={INK.frontier}
                  strokeWidth={2}
                  initial={false}
                  animate={{ x }}
                  transition={t}
                />
              ),
            )}
            {L.line.atX === null ? null : (
              <motion.g initial={false} animate={{ x: L.line.atX }} transition={t}>
                <circle
                  cx={0}
                  cy={L.line.y}
                  r={5}
                  fill={frame.line!.ok ? FILL.active : FILL.compare}
                />
              </motion.g>
            )}
          </g>
        ) : null}

        {L.shelves.map((s, k) => (
          <g key={s.label.id}>
            <SceneText
              box={s.label}
              text={s.label.text!}
              fontPx={fs}
              align="start"
              fill="var(--slate)"
            />
            {s.slots.map((slot, i) => (
              <rect
                key={i}
                x={slot.x + 0.5}
                y={slot.y + 0.5}
                width={slot.w - 1}
                height={slot.h - 1}
                rx={4}
                fill="none"
                stroke="var(--hairline)"
              />
            ))}
            {/* one plate per level of the answer, drawn under its tiles */}
            {s.groups.map((g, i) => (
              <rect
                key={`${k}-${i}`}
                x={g.x}
                y={g.y}
                width={g.w}
                height={g.h}
                rx={5}
                fill={fillOf(g.state)}
                stroke="var(--accent-strong)"
                strokeWidth={2}
              />
            ))}
            <AnimatePresence initial={false}>
              {s.items.map((it) => (
                <motion.g
                  key={it.id}
                  initial={moves ? { x: it.fromX, y: it.fromY } : false}
                  animate={{ x: it.x, y: it.y, opacity: 1 }}
                  exit={gone}
                  transition={t}
                >
                  <rect
                    x={s.groups.length > 0 ? 1 : 0}
                    y={s.groups.length > 0 ? 1 : 0}
                    width={it.w - (s.groups.length > 0 ? 2 : 0)}
                    height={it.h - (s.groups.length > 0 ? 2 : 0)}
                    rx={4}
                    fill={fillOf(it.state)}
                    stroke={s.groups.length > 0 ? "none" : outline(it.state).stroke}
                  />
                  <SceneText
                    box={{ x: 0, y: 0, w: it.w, h: it.h }}
                    text={it.text!}
                    fontPx={fs}
                    weight={600}
                    fill={inkOf(it.state)}
                  />
                </motion.g>
              ))}
            </AnimatePresence>
          </g>
        ))}

        {L.empty ? (
          <g>
            <rect
              x={L.empty.x}
              y={L.empty.y}
              width={L.empty.w}
              height={L.empty.h}
              rx={8}
              fill="none"
              stroke="var(--slate-soft)"
              strokeDasharray="4 4"
            />
            <SceneText box={L.empty} text={L.empty.text!} fontPx={fs} fill="var(--slate)" />
          </g>
        ) : null}
      </svg>
    </div>
  );
}

export default TreeStageScene;
