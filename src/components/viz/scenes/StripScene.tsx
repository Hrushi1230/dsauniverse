import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { CellState, StripScene as StripFrame } from "@/engine/types";
import { cn } from "@/lib/utils";
import { FILL, INK } from "@/components/viz/tokens";
import { useVizMotion } from "@/components/viz/vizTiming";
import { SceneText } from "@/components/viz/scenes/primitives";
import { useAfterFirstRender } from "@/components/viz/scenes/sceneUtils";
import { useElementSize } from "@/hooks/useElementSize";
import { layoutStrip } from "@/lib/scenes/stripLayout";

export interface StripSceneProps {
  frame: StripFrame;
  className?: string;
}

const ARC_STROKE = {
  match: "var(--accent-strong)",
  live: "var(--viz-frontier-ink)",
  clash: "var(--viz-compare)",
} as const;

/** A light outline keeps pale cells visible on the white canvas. */
function edge(state: CellState): string {
  if (state === "frontier") return INK.frontier;
  if (state === "excluded") return "var(--slate-soft)";
  if (state === "idle") return "var(--hairline)";
  return "transparent";
}

function describe(f: StripFrame): string {
  const parts = [`${f.noun}: ${f.cells.length === 0 ? "empty" : f.cells.join(" ")}.`];
  for (const p of f.pointers) parts.push(`${p.name} is at ${p.index + f.indexBase}.`);
  if (f.lens) {
    parts.push(`Window from ${f.lens.from + f.indexBase} to ${f.lens.to + f.indexBase}.`);
  }
  if (f.bridge) parts.push(`${f.bridge.label}.`);
  for (const a of f.arcs) {
    const how = { match: "matched with", live: "checked against", clash: "conflicts with" }[a.tone];
    parts.push(`${a.from + f.indexBase} ${how} ${a.to + f.indexBase}.`);
  }
  if (f.tray) {
    parts.push(`${f.tray.label}: ${f.tray.items.map((i) => i.text).join(" ") || "empty"}.`);
  }
  parts.push(...f.readout.map((r) => `${r.text}.`));
  return parts.join(" ");
}

/**
 * A strip of cells read by pointers. The window lens, the sum bridge, the joining arcs and
 * the tray are each optional, and a question uses only the ones that carry its idea.
 *
 * Pure `(frame) => SVG`. Motion is transform, opacity and pathLength only.
 */
export function StripScene({ frame, className }: StripSceneProps): React.ReactElement {
  const [ref, size] = useElementSize<HTMLDivElement>({ width: 720, height: 400 });
  const { transition, instant } = useVizMotion();
  const later = useAfterFirstRender();
  const L = React.useMemo(() => layoutStrip(frame, size), [frame, size]);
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
          <g key={r.id}>
            {r.swatch ? (
              <line
                x1={r.swatch.x}
                x2={r.swatch.x + r.swatch.w}
                y1={r.swatch.y + 1}
                y2={r.swatch.y + 1}
                stroke="var(--accent-strong)"
                strokeWidth={2}
                strokeDasharray="5 3"
              />
            ) : null}
            <SceneText box={r} text={r.text!} fontPx={fs} align="start" weight={600} />
          </g>
        ))}

        {/* the window: a tinted band behind its cells, closed by a bracket at each end */}
        {L.lens ? (
          <motion.g key="lens" initial={fadeIn} animate={{ opacity: 1 }} transition={t}>
            <motion.rect
              x={0}
              y={L.lens.y}
              width={100}
              height={L.lens.h}
              fill="var(--tint)"
              style={{ originX: 0, originY: 0 }}
              initial={false}
              animate={{ x: L.lens.x, scaleX: L.lens.w / 100 }}
              transition={t}
            />
            {[L.lens.x + 1, L.lens.x + L.lens.w - 1].map((x, i) => (
              <motion.path
                key={i}
                d={`M ${i === 0 ? 5 : -5} ${L.lens!.y} H 0 V ${L.lens!.y + L.lens!.h} H ${i === 0 ? 5 : -5}`}
                fill="none"
                stroke="var(--accent-strong)"
                strokeWidth={2}
                initial={false}
                animate={{ x }}
                transition={t}
              />
            ))}
          </motion.g>
        ) : null}

        <AnimatePresence initial={false}>
          {L.arcs.map((a) => (
            <motion.path
              key={a.key}
              d={a.d}
              fill="none"
              stroke={ARC_STROKE[a.tone]}
              strokeWidth={a.tone === "match" ? 2 : 2.5}
              strokeLinecap="round"
              initial={moves ? { pathLength: 0 } : false}
              animate={{ pathLength: 1 }}
              exit={gone}
              transition={t}
            />
          ))}
        </AnimatePresence>
        {/* a clash also carries a cross, so it does not rest on colour alone */}
        {L.arcs
          .filter((a) => a.tone === "clash")
          .map((a) => {
            const x = (a.x1 + a.x2) / 2;
            return (
              <motion.g
                key={`x-${a.key}`}
                initial={fadeIn}
                animate={{ opacity: 1 }}
                transition={t}
                stroke="var(--viz-compare)"
                strokeWidth={2.5}
                strokeLinecap="round"
              >
                <circle cx={x} cy={a.top} r={8} fill="var(--card)" stroke="none" />
                <path
                  d={`M ${x - 5} ${a.top - 5} L ${x + 5} ${a.top + 5} M ${x + 5} ${a.top - 5} L ${x - 5} ${a.top + 5}`}
                />
              </motion.g>
            );
          })}

        {/* the sum bridge: two legs and a beam that shortens as the pointers close in */}
        {L.bridge ? (
          <motion.g
            key="bridge"
            initial={fadeIn}
            animate={{ opacity: 1 }}
            transition={t}
            stroke="var(--accent-strong)"
          >
            {[L.bridge.x1, L.bridge.x2].map((x, i) => (
              <motion.line
                key={i}
                x1={0}
                x2={0}
                y1={L.bridge!.y}
                y2={L.bridge!.base}
                strokeWidth={2}
                initial={false}
                animate={{ x }}
                transition={t}
              />
            ))}
            <motion.rect
              x={0}
              y={L.bridge.y - 1}
              width={100}
              height={2}
              fill="var(--accent-strong)"
              stroke="none"
              style={{ originX: 0, originY: 0 }}
              initial={false}
              animate={{ x: L.bridge.x1, scaleX: (L.bridge.x2 - L.bridge.x1) / 100 }}
              transition={t}
            />
            <motion.g initial={false} animate={{ x: L.bridge.pill.x }} transition={t}>
              <rect
                x={0}
                y={L.bridge.pill.y}
                width={L.bridge.pill.w}
                height={L.bridge.pill.h}
                rx={L.bridge.pill.h / 2}
                fill="var(--card)"
                strokeWidth={1.5}
              />
              <g stroke="none">
                <SceneText
                  box={{ ...L.bridge.pill, x: 0 }}
                  text={L.bridge.pill.text!}
                  fontPx={fs}
                  weight={700}
                />
              </g>
            </motion.g>
          </motion.g>
        ) : null}

        {L.cells.map((c) => (
          <g key={c.id}>
            <rect
              x={c.x}
              y={c.y}
              width={c.w}
              height={c.h}
              rx={Math.min(8, c.w / 5)}
              fill={c.state === "excluded" ? "var(--card)" : FILL[c.state]}
              stroke={edge(c.state)}
              strokeWidth={1}
              strokeDasharray={c.state === "excluded" ? "3 3" : undefined}
            />
            <SceneText
              box={c}
              text={c.text === " " ? "␣" : c.text!}
              fontPx={L.cellFontPx}
              weight={600}
              fill={c.state === "excluded" ? "var(--slate)" : INK[c.state]}
            />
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
        {L.indices.map((i) => (
          <SceneText key={i.id} box={i} text={i.text!} fontPx={fs} fill="var(--slate)" />
        ))}

        {L.best ? (
          <motion.path
            key={`best-${L.best.x1}-${L.best.x2}`}
            d={`M ${L.best.x1} ${L.best.y} H ${L.best.x2}`}
            stroke="var(--accent-strong)"
            strokeWidth={2}
            strokeDasharray="5 3"
            initial={fadeIn}
            animate={{ opacity: 1 }}
            transition={t}
          />
        ) : null}

        {/* stems first: a lower lane's stem passes behind the tags above it */}
        {L.pointers.map((p) => (
          <motion.path
            key={`stem-${p.name}`}
            d={`M 0 ${p.y + 2} V ${p.stemTop + 5} M -4 ${p.stemTop + 6} L 0 ${p.stemTop} L 4 ${p.stemTop + 6} Z`}
            fill="var(--ink)"
            stroke="var(--ink)"
            strokeWidth={1.5}
            strokeLinejoin="round"
            initial={false}
            animate={{ x: p.cx }}
            transition={t}
          />
        ))}
        {L.pointers.map((p) => (
          <motion.g key={p.id} initial={false} animate={{ x: p.x }} transition={t}>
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

        {L.tray ? (
          <g>
            <SceneText
              box={L.tray.label}
              text={L.tray.label.text!}
              fontPx={fs}
              align="start"
              fill="var(--slate)"
            />
            {L.tray.slots.map((s, i) => (
              <rect
                key={i}
                x={s.x + 0.5}
                y={s.y + 0.5}
                width={s.w - 1}
                height={s.h - 1}
                rx={4}
                fill="none"
                stroke="var(--hairline)"
              />
            ))}
            {/* an item flies in from the cell it was read from, and slides as others leave */}
            <AnimatePresence initial={false}>
              {L.tray.items.map((it) => (
                <motion.g
                  key={it.id}
                  initial={moves ? { x: it.fromX, y: it.fromY } : false}
                  animate={{ x: it.x, y: it.y, opacity: 1 }}
                  exit={gone}
                  transition={t}
                >
                  <rect
                    x={0}
                    y={0}
                    width={it.w}
                    height={it.h}
                    rx={4}
                    fill={FILL[it.state]}
                    stroke={edge(it.state)}
                  />
                  <SceneText
                    box={{ x: 0, y: 0, w: it.w, h: it.h }}
                    text={it.text === " " ? "␣" : it.text!}
                    fontPx={fs}
                    weight={600}
                    fill={INK[it.state]}
                  />
                </motion.g>
              ))}
            </AnimatePresence>
          </g>
        ) : null}
      </svg>
    </div>
  );
}

export default StripScene;
