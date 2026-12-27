import * as React from "react";
import { motion } from "framer-motion";
import type { TowersScene as Frame } from "@/engine/types";
import { Board } from "@/components/viz/scenes/Board";
import { SceneText } from "@/components/viz/scenes/primitives";
import { layoutTowers } from "@/lib/scenes/towersLayout";

function describe(f: Frame): string {
  const parts = [`Input: ${f.track.map((t) => t.text).join(", ")}.`];
  if (f.current !== null) {
    const now = f.track[f.current]!;
    parts.push(`Now at ${now.text}${now.shown && now.sub ? `, which returns ${now.sub}` : ""}.`);
  }
  f.towers.forEach((t, k) => {
    const plates = f.plates.filter((p) => p.tower === k).sort((a, z) => a.level - z.level);
    parts.push(`${t.label}, bottom to top: ${plates.map((p) => p.text).join(", ") || "empty"}.`);
  });
  return [...parts, ...f.readout.map((r) => `${r}.`)].join(" ");
}

/** Stacks as towers: plates drop in from the track, leave from the top, or pour across. */
export function TowersScene({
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
      layout={(size) => layoutTowers(frame, size)}
      under={(l, { t, moves }) => (
        <>
          {l.racks.map((r, i) => (
            <path
              key={i}
              d={`M ${r.x} ${r.y} V ${r.y + r.h} H ${r.x + r.w} V ${r.y}`}
              fill="none"
              stroke="var(--slate-soft)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
          {l.mark ? (
            <motion.g
              initial={moves ? { y: l.mark.box.y, opacity: 0 } : false}
              animate={{ y: l.mark.box.y, opacity: 1 }}
              transition={t}
            >
              <SceneText
                box={{ ...l.mark.box, y: 0 }}
                text={l.mark.box.text!}
                fontPx={l.fontPx}
                weight={700}
                fill="var(--accent-strong)"
              />
              <path
                d={`M${l.mark.box.x + l.mark.box.w + 5} ${l.mark.box.h / 2}H${l.mark.to}m-4 -4l4 4l-4 4`}
                fill="none"
                stroke="var(--accent-strong)"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </motion.g>
          ) : null}
        </>
      )}
    />
  );
}
