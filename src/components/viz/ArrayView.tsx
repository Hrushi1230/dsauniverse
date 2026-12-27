import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { ArrayFrame, CellState } from "@/engine/types";
import { StateIcon } from "@/components/viz/StateIcon";
import { useVizMotion } from "@/components/viz/vizTiming";
import { staggered } from "@/lib/motionTiming";

const FILL: Record<CellState, string> = {
  idle: "var(--viz-idle)",
  active: "var(--viz-active)",
  visited: "var(--viz-visited)",
  frontier: "var(--viz-frontier)",
  found: "var(--viz-found)",
  excluded: "var(--viz-excluded)",
  compare: "var(--viz-compare)",
  sorted: "var(--viz-sorted)",
};

const INK: Record<CellState, string> = {
  idle: "var(--viz-idle-ink)",
  active: "var(--viz-active-ink)",
  visited: "var(--viz-visited-ink)",
  frontier: "var(--viz-frontier-ink)",
  found: "var(--viz-found-ink)",
  excluded: "var(--viz-excluded-ink)",
  compare: "var(--viz-compare-ink)",
  sorted: "var(--viz-sorted-ink)",
};

const POINTER_COLOR: Record<"accent" | "warning" | "error", string> = {
  accent: "var(--viz-edge-active)",
  warning: "var(--viz-frontier-ink)",
  error: "var(--viz-compare)",
};

/** A discarded cell deflates to this fraction of its plate and dims. */
const COLLAPSE_SCALE = 0.86;
const COLLAPSE_BAR_SCALE = 0.7;
const COLLAPSE_OPACITY = 0.6;
/** Per-cell ripple: cells nearest the cut fall away first, the wave travels out. */

/** JetBrains Mono advance width, as a fraction of the font size. */
const MONO_ADVANCE = 0.6;
const LABEL_FONT = 11;
const VALUE_FONT = 15;
/** Gutter between two pointer labels that land on the same cell. */
const POINTER_GUTTER = 4;
/** Keeps a fanned-out pointer cluster off the viewBox edge. */
const POINTER_EDGE_PAD = 2;
/** Same, for the range caption above the bracket. */
const LABEL_EDGE_PAD = 4;
/** Height reserved under the pointer labels for a pointer's arithmetic note. */
const NOTE_ROW = 15;
const NOTE_FONT = 10;

const clamp = (value: number, low: number, high: number): number =>
  Math.min(Math.max(value, low), Math.max(low, high));

/** Half the rendered width of a mono label, used to keep captions on canvas. */
const labelHalfWidth = (text: string): number => (text.length * LABEL_FONT * MONO_ADVANCE) / 2;
const CELL_W_MAX = 46;
/** Largest scale-up of a short row, and the share of the width it may fill. */
const MAX_ZOOM = 2.2;
const FILL_SHARE = 0.86;
const BAR_W_MAX = 26;

function stateOf(frame: ArrayFrame, index: number): CellState {
  return frame.states[index] ?? "idle";
}

function describe(frame: ArrayFrame): string {
  const parts: string[] = [`Array of ${frame.values.length} values: ${frame.values.join(", ")}.`];
  const named: Record<string, number[]> = {};
  for (let i = 0; i < frame.values.length; i += 1) {
    const s = stateOf(frame, i);
    if (s === "idle") continue;
    (named[s] ??= []).push(i);
  }
  for (const [s, list] of Object.entries(named)) {
    parts.push(
      `${s} at position${list.length > 1 ? "s" : ""} ${list.map((i) => i + 1).join(", ")}.`,
    );
  }
  for (const p of frame.pointers) parts.push(`Pointer ${p.name} at position ${p.index + 1}.`);
  for (const r of frame.ranges) {
    parts.push(`${r.label ?? "Range"} covers positions ${r.from + 1} to ${r.to + 1}.`);
  }
  if (frame.buffer) {
    parts.push(
      `Merged output so far: ${frame.buffer.values.length > 0 ? frame.buffer.values.join(", ") : "empty"}.`,
    );
  }
  if (frame.swapPair) {
    parts.push(`Swapping positions ${frame.swapPair[0] + 1} and ${frame.swapPair[1] + 1}.`);
  }
  return parts.join(" ");
}

/**
 * Distance from each index to the nearest cell that is *not* excluded.
 *
 * This staggers the discard so the boundary collapses first and the wave travels
 * outward — the learner sees *where* the cut fell, not just that half the row
 * turned grey. Surviving cells are 0. A row with nothing left is uniformly
 * `Infinity`, which the delay clamp flattens into one beat.
 */
function excludedDistances(frame: ArrayFrame, n: number): number[] {
  const dist: number[] = new Array<number>(n).fill(Infinity);
  let previous = -Infinity;
  for (let i = 0; i < n; i += 1) {
    if (stateOf(frame, i) !== "excluded") previous = i;
    dist[i] = i - previous;
  }
  let next = Infinity;
  for (let i = n - 1; i >= 0; i -= 1) {
    if (stateOf(frame, i) !== "excluded") next = i;
    dist[i] = Math.min(dist[i]!, next - i);
  }
  return dist;
}

/**
 * Horizontal offsets for pointers sharing one cell, measured from their real
 * label widths so they sit shoulder to shoulder. Binary search converges `lo`,
 * `hi` and `mid` onto a single index, which used to stack three labels in one
 * spot; nudging them apart also makes the convergence readable.
 */
function pointerOffsets(names: string[]): number[] {
  const widths = names.map((name) => name.length * LABEL_FONT * MONO_ADVANCE);
  const total =
    widths.reduce((sum, w) => sum + w, 0) + POINTER_GUTTER * Math.max(0, names.length - 1);
  let cursor = -total / 2;
  return widths.map((w) => {
    const centre = cursor + w / 2;
    cursor += w + POINTER_GUTTER;
    return centre;
  });
}

/**
 * Fan-out offset for every pointer in `frame`, positionally aligned with
 * `frame.pointers`.
 *
 * A cluster that would hang off the canvas is slid back inside as a unit, so the
 * labels keep their order and spacing. Binary search's last cell is the case
 * that needs it: `lo`/`hi`/`mid` all land on index n-1, and the widest of the
 * three would otherwise be clipped by the viewBox edge.
 */
function pointerFanOut(
  frame: ArrayFrame,
  n: number,
  centreOf: (index: number) => number,
  width: number,
): number[] {
  const lanes = new Map<number, number[]>();
  const clamped = frame.pointers.map((p) => Math.min(Math.max(p.index, 0), Math.max(0, n - 1)));
  clamped.forEach((index, i) => {
    const lane = lanes.get(index);
    if (lane) lane.push(i);
    else lanes.set(index, [i]);
  });
  const offsets: number[] = new Array<number>(frame.pointers.length).fill(0);
  for (const [index, members] of lanes.entries()) {
    const names = members.map((i) => frame.pointers[i]!.name);
    const spread = pointerOffsets(names);
    const centre = centreOf(index);
    let left = Infinity;
    let right = -Infinity;
    names.forEach((name, slot) => {
      const half = (name.length * LABEL_FONT * MONO_ADVANCE) / 2;
      left = Math.min(left, centre + spread[slot]! - half);
      right = Math.max(right, centre + spread[slot]! + half);
    });
    const shift =
      Math.max(0, POINTER_EDGE_PAD - left) - Math.max(0, right - (width - POINTER_EDGE_PAD));
    members.forEach((pointerIndex, slot) => {
      offsets[pointerIndex] = spread[slot]! + shift;
    });
  }
  return offsets;
}

export interface ArrayViewProps {
  frame: ArrayFrame;
  className?: string;
  /**
   * Stable element ids, one per value (see `lib/arrayIdentity`). With them a
   * value that changes slot slides there; without them cells are keyed by
   * value and slot, and a moved value simply appears in its new place.
   */
  ids?: readonly string[];
}

/** Widest drawing space, in viewBox units. Wider containers scale up from here. */
const MAX_VIEW_WIDTH = 800;
/** Below this the canvas stops shrinking its coordinate space and scales down instead. */
const MIN_VIEW_WIDTH = 280;

/**
 * The container's width in CSS px, measured after mount. Starts at the widest
 * value so the server render and the first client render agree.
 *
 * Used as the viewBox width (clamped), so on any container narrower than 800px
 * one viewBox unit is one CSS pixel and the 11px labels render at 11px. A fixed
 * 800-unit viewBox scaled them down to about 4px on a phone.
 */
function useContainerWidth(): [React.RefObject<HTMLDivElement | null>, number, number, number] {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [w, setW] = React.useState(MAX_VIEW_WIDTH);
  // Server and first client render agree on 800; the real height arrives with
  // the first measurement.
  const [vh, setVh] = React.useState(800);
  // Height of the box this drawing sits in. 0 means "unknown"; it is only a limit
  // when the box has a size of its own (a content-sized box simply equals the
  // drawing, which is a fixed point and never shrinks it).
  const [area, setArea] = React.useState(0);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const parent = el.parentElement;
    const ro = new ResizeObserver(() => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) setW(next);
      setVh(window.innerHeight);
      setArea(parent ? parent.clientHeight : 0);
    });
    ro.observe(el);
    if (parent) ro.observe(parent);
    return () => ro.disconnect();
  }, []);
  return [ref, w, vh, area];
}

export function ArrayView({ frame, className, ids }: ArrayViewProps): React.ReactElement {
  const [containerRef, containerWidth, viewportHeight, areaHeight] = useContainerWidth();
  // Instant under reduced motion or when the player jumps (scrub, First/Last).
  const { transition, instant: reduced, motionMs } = useVizMotion();
  const n = frame.values.length;
  const allNumeric = frame.values.every((v) => typeof v === "number");

  /* Slot each id occupied on the previous render, to tell a move from a stay. */
  /* Remembered per frame, not per render: a re-render of the same frame (a
     resize, a parent update) must not decide mid-arc that the cell "stayed". */
  const slots = React.useRef<{
    frame: ArrayFrame | null;
    prev: Map<string, number>;
    cur: Map<string, number>;
  }>({ frame: null, prev: new Map(), cur: new Map() });
  if (slots.current.frame !== frame) {
    const cur = new Map<string, number>();
    frame.values.forEach((value, i) => cur.set(ids?.[i] ?? `${String(value)}#${i}`, i));
    slots.current = { frame, prev: slots.current.cur, cur };
  }
  const lastSlot = slots.current.prev;

  const label = describe(frame);

  /* geometry */
  const gap = 6;
  const pxWidth = Math.min(MAX_VIEW_WIDTH, Math.max(MIN_VIEW_WIDTH, containerWidth));
  /* A short row of cells used to sit as a small island in a wide panel. When the
     row at natural size fills well under the width it has, the whole drawing is
     scaled up (never down, and never for bar charts, whose height grows with it)
     so the thing being taught is the largest thing on screen. */
  const naturalBoxW = Math.min(CELL_W_MAX, (pxWidth - Math.max(0, n - 1) * gap) / Math.max(1, n));
  const naturalChars = Math.max(1, ...frame.values.map((v) => String(v).length));
  const naturalBars = allNumeric && naturalBoxW < naturalChars * VALUE_FONT * MONO_ADVANCE + 10;
  const naturalContent = Math.max(1, n) * naturalBoxW + Math.max(0, n - 1) * gap;
  /* ...and never past about a third of the screen's height, so a big array on a
     short laptop cannot push the controls off screen. */
  const naturalHeight =
    26 +
    Math.max(1, frame.rangeRows ?? frame.ranges.length) * 16 +
    52 +
    34 +
    (frame.pointerNotes ? NOTE_ROW : 0) +
    (frame.reserveBuffer || frame.buffer ? 84 : 0);
  const widthScale = Math.max(1, containerWidth / pxWidth);
  const zoomForHeight =
    (viewportHeight * (frame.reserveBuffer || frame.buffer ? 0.31 : 0.28)) /
    (naturalHeight * widthScale);
  // What the box actually leaves, when it has a size of its own: fit it exactly.
  const zoomForArea = areaHeight > 0 ? areaHeight / (naturalHeight * widthScale) : Infinity;
  const zoom = naturalBars
    ? 1
    : Math.min(
        MAX_ZOOM,
        zoomForHeight,
        zoomForArea,
        Math.max(1, (pxWidth * FILL_SHARE) / naturalContent),
      );
  const width = pxWidth / zoom;
  /**
   * Cells shrink to fit instead of overflowing, and bars take over only once a
   * box can no longer hold its own digits. The old fixed `n >= 12` cutoff flipped
   * the 16-value binary-search preset into a different visual language from its
   * 10-value siblings while boxes still had 44px of room each.
   */
  const available = (width - Math.max(0, n - 1) * gap) / Math.max(1, n);
  const boxW = Math.min(CELL_W_MAX, available);
  const maxChars = Math.max(1, ...frame.values.map((v) => String(v).length));
  const legibleBoxW = maxChars * VALUE_FONT * MONO_ADVANCE + 10;
  const barMode = allNumeric && boxW < legibleBoxW;
  const cellW = barMode ? Math.min(BAR_W_MAX, available) : boxW;
  /* Only bites when a box is too narrow for its digits and bars aren't an option
     (non-numeric values); every current preset resolves to the full 15px. */
  const valueFont = Math.min(VALUE_FONT, (cellW - 8) / (maxChars * MONO_ADVANCE));

  const contentWidth = Math.max(1, n) * cellW + Math.max(0, n - 1) * gap;
  const offsetX = Math.max(0, (width - contentWidth) / 2);
  /* Reserved for the run, not derived per frame: merge-sort and sliding-window
     alternate between one and two ranges, which used to resize the canvas
     between steps. */
  const rangeRows = Math.max(1, frame.rangeRows ?? frame.ranges.length);
  const topBand = 26 + rangeRows * 16; // ranges (stacked to avoid label overlap)
  const bodyH = barMode ? 150 : 52;
  const pointerPad = barMode ? 16 : 4; // clears the value labels printed under bars
  /* Reserved for the whole run when any frame carries a note, so the canvas does
     not change height between a probe step and a narrowing step. */
  const noteRow = frame.pointerNotes ? NOTE_ROW : 0;
  const bottomBand = pointerPad + 30 + noteRow; // caret + label baseline at +26, plus descender
  /* An output row under the main one (merge sort). Reserved for the whole run so
     the canvas does not grow when the first output value appears. */
  const hasBuffer = Boolean(frame.buffer) || Boolean(frame.reserveBuffer);
  const bufferTop = topBand + bodyH + bottomBand + 6;
  const bufferY = bufferTop + 16;
  const height = hasBuffer ? bufferY + 52 + 10 : topBand + bodyH + bottomBand;

  const x = (i: number): number => offsetX + i * (cellW + gap);
  const numeric = frame.values.map((v) => (typeof v === "number" ? v : 0));
  const maxAbs = Math.max(1, ...numeric.map((v) => Math.abs(v)));
  const distances = excludedDistances(frame, n);

  /* pointers landing on one cell are fanned apart rather than drawn on top of each other */
  const fanOut = pointerFanOut(frame, n, (i) => x(i) + cellW / 2, width);

  return (
    <div ref={containerRef} className={cn("w-full", className)}>
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        preserveAspectRatio="xMidYMid meet"
        className="block h-auto w-full overflow-visible"
      >
        {/* ranges: bracket + label above */}
        {frame.ranges.map((range, rangeIndex) => {
          const left = x(range.from);
          const span = Math.max(0, x(range.to) + cellW - left);
          const stroke =
            range.tone === "warning" ? "var(--viz-frontier-ink)" : "var(--viz-edge-active)";
          const y = topBand - 18 - (rangeRows - 1 - rangeIndex) * 16;
          /* Centred on the bracket, but pulled back inside the canvas when the
             window shrinks near an edge — a 1-cell window at index 15 would
             otherwise centre a 200px caption 80px past the right edge. */
          const labelCentre = range.label
            ? clamp(
                left + span / 2,
                labelHalfWidth(range.label) + LABEL_EDGE_PAD,
                width - labelHalfWidth(range.label) - LABEL_EDGE_PAD,
              ) - left
            : 0;
          const tick = (
            <line
              x1={0}
              y1={y}
              x2={0}
              y2={y + 3}
              stroke={stroke}
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          );
          return (
            /* Keyed by slot, not by extent: keying by the extent remounted the
               bracket every step, so the window snapped instead of contracting.
               Split into ticks + a rule so the right edge can travel on its own. */
            <motion.g
              key={`range-${rangeIndex}`}
              animate={{ x: left }}
              initial={false}
              transition={transition}
            >
              {tick}
              <motion.line
                x1={0}
                y1={y + 3}
                y2={y + 3}
                stroke={stroke}
                strokeWidth={1.5}
                strokeLinecap="round"
                animate={{ x2: span }}
                initial={false}
                transition={transition}
              />
              <motion.g animate={{ x: span }} initial={false} transition={transition}>
                {tick}
              </motion.g>
              {range.label ? (
                <motion.text
                  key={range.label}
                  y={y - 5}
                  textAnchor="middle"
                  fontSize={LABEL_FONT}
                  fontFamily="var(--font-mono)"
                  fill={stroke}
                  animate={{ x: labelCentre, opacity: 1 }}
                  initial={reduced ? false : { x: labelCentre, opacity: 0 }}
                  transition={transition}
                >
                  {range.label}
                </motion.text>
              ) : null}
            </motion.g>
          );
        })}

        {/* slot indices stay put; values move between them */}
        {!barMode &&
          frame.values.map((_, i) => (
            <text
              key={`slot-${i}`}
              x={x(i) + cellW / 2}
              y={topBand - 4}
              textAnchor="middle"
              fontSize={9}
              fontFamily="var(--font-mono)"
              fill="var(--viz-idle-ink)"
            >
              {i}
            </text>
          ))}

        {/* body */}
        {frame.values.map((value, i) => {
          const state = stateOf(frame, i);
          const fill = FILL[state];
          const ink = INK[state];
          const identity = ids?.[i] ?? `${String(value)}#${i}`;
          /* A moving value arcs: rightward over the top, leftward underneath,
             so two swapping cells pass each other instead of overlapping. */
          const from = lastSlot.get(identity);
          const moving = !reduced && from !== undefined && from !== i;
          const lift = barMode ? 18 : Math.min(30, bodyH * 0.6);
          const motionProps = {
            initial: false as const,
            animate: { x: x(i), y: moving ? [0, i > from! ? -lift : lift, 0] : 0 },
            transition: { ...transition, y: { ...transition, times: [0, 0.5, 1] } },
          };

          /* A discard is a physical event: the plate deflates and dims, nearest
             the cut first. It used to be a 0.35s fill change and nothing else. */
          const discarded = state === "excluded";
          /* Staggered nearest-the-cut first, but the last cell still lands
             inside this step's motion budget. */
          const collapse = discarded && !reduced ? staggered(distances[i]!, motionMs) : null;
          const cellTransition = collapse
            ? { ...transition, delay: collapse.delayS, duration: collapse.durationS }
            : transition;
          const contentOpacity = discarded ? COLLAPSE_OPACITY : 1;

          if (barMode) {
            const h = Math.max(4, (Math.abs(numeric[i]!) / maxAbs) * (bodyH - 20));
            return (
              <motion.g key={identity} {...motionProps}>
                <motion.rect
                  x={0}
                  y={topBand + bodyH - h}
                  width={cellW}
                  height={h}
                  rx={4}
                  /* scaleX only, so the bar narrows in place and keeps its baseline */
                  animate={{
                    fill,
                    scaleX: discarded ? COLLAPSE_BAR_SCALE : 1,
                    opacity: contentOpacity,
                  }}
                  transition={cellTransition}
                  initial={false}
                />
                {state !== "idle" ? (
                  <motion.g
                    transform={`translate(${cellW / 2 - 5}, ${Math.max(topBand, topBand + bodyH - h - 14)})`}
                    animate={{ opacity: contentOpacity }}
                    transition={cellTransition}
                    initial={false}
                  >
                    <StateIcon state={state} size={10} color={ink} />
                  </motion.g>
                ) : null}
                <text
                  x={cellW / 2}
                  y={topBand + bodyH + 12}
                  textAnchor="middle"
                  fontSize={9}
                  fontFamily="var(--font-mono)"
                  fill="var(--viz-idle-ink)"
                >
                  {String(value)}
                </text>
              </motion.g>
            );
          }

          return (
            <motion.g key={identity} {...motionProps}>
              <motion.rect
                x={0}
                y={topBand}
                width={cellW}
                height={bodyH}
                rx={8}
                /* framer-motion sets transform-box: fill-box on SVG transforms,
                   so this scales about the plate's own centre. */
                animate={{
                  fill,
                  scale: discarded ? COLLAPSE_SCALE : 1,
                  opacity: contentOpacity,
                }}
                transition={cellTransition}
                initial={false}
                stroke="var(--viz-edge)"
                strokeWidth={1}
              />
              {state !== "idle" ? (
                <motion.g
                  transform={`translate(${cellW - 15}, ${topBand + 4})`}
                  animate={{ opacity: contentOpacity }}
                  transition={cellTransition}
                  initial={false}
                >
                  <StateIcon state={state} size={11} color={ink} />
                </motion.g>
              ) : null}
              <motion.text
                x={cellW / 2}
                y={topBand + bodyH / 2 + 5}
                textAnchor="middle"
                fontSize={valueFont}
                fontFamily="var(--font-mono)"
                animate={{ fill: ink, opacity: contentOpacity }}
                transition={cellTransition}
                initial={false}
              >
                {String(value)}
              </motion.text>
            </motion.g>
          );
        })}

        {/* output row: values travel here from the cell they were taken from */}
        {frame.buffer ? (
          <g>
            <text
              x={x(frame.buffer.from)}
              y={bufferTop + 8}
              fontSize={10}
              fontFamily="var(--font-mono)"
              fill="var(--viz-idle-ink)"
            >
              {frame.buffer.label ?? "output"}
            </text>
            {Array.from({ length: frame.buffer.slots }, (_, slot) => {
              const bx = x(frame.buffer!.from + slot);
              const value = frame.buffer!.values[slot];
              if (value === undefined) {
                return (
                  <rect
                    key={`ghost-${slot}`}
                    x={bx}
                    y={bufferY}
                    width={cellW}
                    height={52}
                    rx={8}
                    fill="none"
                    stroke="var(--viz-edge)"
                    strokeWidth={1}
                    strokeDasharray="4 4"
                  />
                );
              }
              const st = frame.buffer!.states?.[slot] ?? "visited";
              const src = frame.buffer!.sources?.[slot];
              const fromDx = src === undefined ? 0 : x(src) - bx;
              const fromDy = src === undefined ? 0 : topBand - bufferY;
              return (
                <motion.g
                  key={`buf-${slot}`}
                  initial={reduced ? false : { x: fromDx, y: fromDy, opacity: 0.4 }}
                  animate={{ x: 0, y: 0, opacity: 1 }}
                  transition={transition}
                >
                  <rect
                    x={bx}
                    y={bufferY}
                    width={cellW}
                    height={52}
                    rx={8}
                    fill={FILL[st]}
                    stroke="var(--viz-edge)"
                    strokeWidth={1}
                  />
                  <text
                    x={bx + cellW / 2}
                    y={bufferY + 31}
                    textAnchor="middle"
                    fontSize={valueFont}
                    fontFamily="var(--font-mono)"
                    fill={INK[st]}
                  >
                    {String(value)}
                  </text>
                </motion.g>
              );
            })}
          </g>
        ) : null}

        {/* pointers below */}
        {frame.pointers.map((pointer, pointerIndex) => {
          const color = POINTER_COLOR[pointer.color ?? "accent"];
          const index = Math.min(Math.max(pointer.index, 0), Math.max(0, n - 1));
          const cx = x(index) + cellW / 2 + fanOut[pointerIndex]!;
          const top = topBand + bodyH + pointerPad;
          return (
            /* Keyed by name and driven purely by `x`, so a pointer slides to its
               new cell instead of vanishing and reappearing there. */
            <motion.g
              key={pointer.name}
              transition={transition}
              animate={{ x: cx, opacity: 1 }}
              initial={reduced ? false : { x: cx, opacity: 0 }}
            >
              {/* caret points up, at the cell it marks */}
              <path d={`M 0 ${top + 8} l -4 6 l 8 0 z`} fill={color} />
              <text
                y={top + 26}
                textAnchor="middle"
                fontSize={LABEL_FONT}
                fontFamily="var(--font-mono)"
                fill={color}
              >
                {pointer.name}
              </text>
            </motion.g>
          );
        })}

        {/* Pointer notes: the arithmetic that produced the pointer, on its own
            row so it can never collide with a neighbouring pointer's label.
            Positioned outside the pointer group because a note is much wider
            than its caret and needs its own clamp against the canvas edge. */}
        {frame.pointers.map((pointer, pointerIndex) => {
          if (!pointer.note) return null;
          const color = POINTER_COLOR[pointer.color ?? "accent"];
          const index = Math.min(Math.max(pointer.index, 0), Math.max(0, n - 1));
          const raw = x(index) + cellW / 2 + fanOut[pointerIndex]!;
          const half = (pointer.note.length * NOTE_FONT * MONO_ADVANCE) / 2;
          const cx = clamp(raw, half + LABEL_EDGE_PAD, width - half - LABEL_EDGE_PAD);
          const top = topBand + bodyH + pointerPad;
          return (
            <motion.text
              key={`note-${pointer.name}`}
              y={top + 26 + NOTE_ROW}
              textAnchor="middle"
              fontSize={NOTE_FONT}
              fontFamily="var(--font-mono)"
              fill={color}
              transition={transition}
              animate={{ x: cx, opacity: 1 }}
              initial={reduced ? false : { x: cx, opacity: 0 }}
            >
              {pointer.note}
            </motion.text>
          );
        })}
      </svg>
    </div>
  );
}

export default ArrayView;
