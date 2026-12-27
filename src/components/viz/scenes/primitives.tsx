import * as React from "react";
import { MONO } from "@/components/viz/scenes/sceneUtils";
import { motion } from "framer-motion";
import type { Box } from "@/lib/scenes/rect";

/**
 * Small pure pieces every scene reuses. They paint boxes handed to them by a layout
 * function and never position anything themselves, so the layout property test stays
 * the single source of truth for "nothing overlaps".
 */

/** Text centred (or left-aligned) in a layout box. Never wraps; the layout sized the box for it. */
export function SceneText({
  box,
  text,
  fontPx,
  fill = "var(--ink)",
  align = "middle",
  weight,
  halo = false,
}: {
  box: Box;
  text: string;
  fontPx: number;
  fill?: string;
  align?: "start" | "middle";
  weight?: number;
  /** a card-coloured outline behind the glyphs, so a dashed line under the text does not cut it */
  halo?: boolean;
}): React.ReactElement {
  return (
    <text
      x={align === "middle" ? box.x + box.w / 2 : box.x}
      y={box.y + box.h / 2}
      textAnchor={align}
      dominantBaseline="central"
      fontSize={fontPx}
      fontFamily={MONO}
      fontWeight={weight}
      fill={fill}
      stroke={halo ? "var(--card)" : undefined}
      strokeWidth={halo ? 3 : undefined}
      strokeLinejoin="round"
      paintOrder={halo ? "stroke" : undefined}
      style={{ fontVariantNumeric: "tabular-nums" }}
    >
      {text}
    </text>
  );
}

/** Diagonal stripes, a shape cue that does not depend on colour. `id` must be unique per scene instance. */
export function HatchPattern({ id, stroke }: { id: string; stroke: string }): React.ReactElement {
  return (
    <pattern
      id={id}
      patternUnits="userSpaceOnUse"
      width={6}
      height={6}
      patternTransform="rotate(45)"
    >
      <line x1={0} y1={0} x2={0} y2={6} stroke={stroke} strokeWidth={2} />
    </pattern>
  );
}

/**
 * A numeric readout's bar: a fixed track with a fill that grows by `scaleX` from the left edge
 * (transform only), so the bar length is proportional to the number it stands for.
 */
export function GaugeBar({
  track,
  fraction,
  fill,
  trackFill = "var(--viz-idle)",
  transition,
  instant,
}: {
  track: Box;
  fraction: number;
  fill: string;
  trackFill?: string;
  transition: { duration: number; ease: [number, number, number, number] };
  instant: boolean;
}): React.ReactElement {
  const rx = track.h / 2;
  return (
    <g>
      <rect x={track.x} y={track.y} width={track.w} height={track.h} rx={rx} fill={trackFill} />
      <motion.rect
        x={track.x}
        y={track.y}
        width={track.w}
        height={track.h}
        rx={rx}
        fill={fill}
        style={{ originX: 0, originY: 0.5 }}
        initial={false}
        animate={{ scaleX: fraction }}
        transition={instant ? { duration: 0 } : transition}
      />
    </g>
  );
}
