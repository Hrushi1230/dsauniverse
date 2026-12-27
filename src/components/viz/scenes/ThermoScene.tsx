import * as React from "react";
import { motion } from "framer-motion";
import type { ThermoScene as Frame } from "@/engine/types";
import { Board, tileEdge, tileFill } from "@/components/viz/scenes/Board";
import { layoutThermo } from "@/lib/scenes/thermoLayout";

function describe(f: Frame): string {
  return [
    ...f.temps.map((t, i) => `Day ${i}: ${t} degrees, wait ${f.waits[i] ?? "unknown"}.`),
    `Waiting days: ${f.waiting.join(", ") || "none"}.`,
    ...(f.measure ? [`Day ${f.measure.from} waited ${f.measure.label}.`] : []),
    ...f.readout.map((r) => `${r}.`),
  ].join(" ");
}

/** Thermometers in a row; a warmer day is measured back to every day it frees. */
export function ThermoScene({
  frame,
  className,
}: {
  frame: Frame;
  className?: string;
}): React.ReactElement {
  return (
    <Board
      label={describe(frame)}
      className={className}
      layout={(size) => layoutThermo(frame, size)}
      under={(l, { t, moves }) => (
        <>
          {l.tubes.map((b) => {
            const edge = tileEdge(b.state).stroke;
            const mid = b.x + b.w / 2;
            const base = b.y + b.h;
            const level = b.fill * (b.h - 3);
            return (
              <g key={b.key}>
                <rect
                  x={b.x}
                  y={b.y}
                  width={b.w}
                  height={b.h}
                  rx={b.w / 2}
                  fill="var(--card)"
                  stroke={edge}
                  strokeWidth={1.5}
                />
                <rect
                  x={b.x + 1.5}
                  y={base - level}
                  width={b.w - 3}
                  height={level}
                  rx={(b.w - 3) / 2}
                  fill={tileFill(b.state)}
                />
                <circle
                  cx={mid}
                  cy={base}
                  r={l.bulb - 1}
                  fill={tileFill(b.state)}
                  stroke={edge}
                  strokeWidth={1.5}
                />
              </g>
            );
          })}
          {l.measure ? (
            <motion.path
              key={`${l.measure.x1}-${l.measure.x2}`}
              d={`M ${l.measure.x2} ${l.measure.y + 6} V ${l.measure.y} H ${l.measure.x1} V ${l.measure.y + 6}`}
              fill="none"
              stroke="var(--accent-strong)"
              strokeWidth={2}
              strokeLinejoin="round"
              initial={moves ? { pathLength: 0 } : false}
              animate={{ pathLength: 1 }}
              transition={t}
            />
          ) : null}
        </>
      )}
    />
  );
}
