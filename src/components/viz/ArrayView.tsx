import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { ArrayFrame, CellState } from "@/engine/types";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const DURATION = 0.35;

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
    parts.push(`${s} at position${list.length > 1 ? "s" : ""} ${list.map((i) => i + 1).join(", ")}.`);
  }
  for (const p of frame.pointers) parts.push(`Pointer ${p.name} at position ${p.index + 1}.`);
  for (const r of frame.ranges) {
    parts.push(`${r.label ?? "Range"} covers positions ${r.from + 1} to ${r.to + 1}.`);
  }
  if (frame.swapPair) {
    parts.push(`Swapping positions ${frame.swapPair[0] + 1} and ${frame.swapPair[1] + 1}.`);
  }
  return parts.join(" ");
}

export interface ArrayViewProps {
  frame: ArrayFrame;
  className?: string;
}

export function ArrayView({ frame, className }: ArrayViewProps): React.ReactElement {
  const reduced = useReducedMotion() ?? false;
  const n = frame.values.length;
  const allNumeric = frame.values.every((v) => typeof v === "number");
  const barMode = allNumeric && n >= 12;

  const transition = reduced
    ? { duration: 0 }
    : { duration: DURATION, ease: EASE };

  const label = describe(frame);

  /* geometry */
  const gap = 6;
  const cellW = barMode ? 26 : 46;
  const width = Math.max(1, n) * cellW + Math.max(0, n - 1) * gap;
  const rangeRows = Math.max(1, frame.ranges.length);
  const topBand = 22 + rangeRows * 16; // ranges (stacked to avoid label overlap)
  const bodyH = barMode ? 150 : 52;
  const bottomBand = 34; // pointers
  const height = topBand + bodyH + bottomBand;

  const x = (i: number): number => i * (cellW + gap);
  const numeric = frame.values.map((v) => (typeof v === "number" ? v : 0));
  const maxAbs = Math.max(1, ...numeric.map((v) => Math.abs(v)));

  return (
    <div className={cn("w-full", className)}>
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
          const right = x(range.to) + cellW;
          const stroke =
            range.tone === "warning" ? "var(--viz-frontier-ink)" : "var(--viz-edge-active)";
          const y = topBand - 14 - (rangeRows - 1 - rangeIndex) * 16;
          return (
            <g key={`${range.from}-${range.to}-${range.label ?? ""}`}>
              <path
                d={`M ${left} ${y} v 6 H ${right} v -6`}
                fill="none"
                stroke={stroke}
                strokeWidth={1.5}
                strokeLinecap="round"
              />
              {range.label ? (
                <text
                  x={(left + right) / 2}
                  y={y - 5}
                  textAnchor="middle"
                  fontSize={11}
                  fontFamily="var(--font-mono)"
                  fill={stroke}
                >
                  {range.label}
                </text>
              ) : null}
            </g>
          );
        })}

        {/* body */}
        {frame.values.map((value, i) => {
          const state = stateOf(frame, i);
          const fill = FILL[state];
          const ink = INK[state];
          const identity = `${String(value)}#${i}`;
          const swapped = frame.swapPair?.includes(i) ?? false;
          const layoutId = swapped ? `cell-${String(value)}-${frame.swapPair!.join("-")}` : undefined;

          if (barMode) {
            const h = Math.max(4, (Math.abs(numeric[i]!) / maxAbs) * (bodyH - 20));
            return (
              <motion.g key={identity} layout={!reduced} layoutId={layoutId} transition={transition}>
                <motion.rect
                  x={x(i)}
                  y={topBand + bodyH - h}
                  width={cellW}
                  height={h}
                  rx={4}
                  animate={{ fill }}
                  transition={transition}
                  initial={false}
                />
                <text
                  x={x(i) + cellW / 2}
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
            <motion.g key={identity} layout={!reduced} layoutId={layoutId} transition={transition}>
              <motion.rect
                x={x(i)}
                y={topBand}
                width={cellW}
                height={bodyH}
                rx={8}
                animate={{ fill }}
                transition={transition}
                initial={false}
                stroke="var(--viz-edge)"
                strokeWidth={1}
              />
              <motion.text
                x={x(i) + cellW / 2}
                y={topBand + bodyH / 2 + 5}
                textAnchor="middle"
                fontSize={15}
                fontFamily="var(--font-mono)"
                animate={{ fill: ink }}
                transition={transition}
                initial={false}
              >
                {String(value)}
              </motion.text>
              <text
                x={x(i) + cellW / 2}
                y={topBand - 4}
                textAnchor="middle"
                fontSize={9}
                fontFamily="var(--font-mono)"
                fill="var(--viz-idle-ink)"
              >
                {i}
              </text>
            </motion.g>
          );
        })}

        {/* pointers below */}
        {frame.pointers.map((pointer) => {
          const color = POINTER_COLOR[pointer.color ?? "accent"];
          const cx = x(Math.min(Math.max(pointer.index, 0), Math.max(0, n - 1))) + cellW / 2;
          const top = topBand + bodyH + (barMode ? 16 : 4);
          return (
            <motion.g
              key={pointer.name}
              layout={!reduced}
              transition={transition}
              animate={{ x: cx }}
              initial={false}
            >
              <path
                d={`M 0 ${top + 8} l -4 6 l 8 0 z`}
                fill={color}
                transform={`rotate(180 0 ${top + 11})`}
              />
              <text
                y={top + 26}
                textAnchor="middle"
                fontSize={11}
                fontFamily="var(--font-mono)"
                fill={color}
              >
                {pointer.name}
              </text>
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}

export default ArrayView;
