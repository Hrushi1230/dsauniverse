import * as React from "react";
import { useReducedMotionConfig } from "framer-motion";

/**
 * How long this step's movement may take, handed down by the player. Viz
 * components stay store-free: they read this context, never the prefs store.
 * The default keeps standalone uses (thumbnails, dev pages) on the old 350 ms.
 */
export interface VizTiming {
  motionMs: number;
  /** Jump straight to the finished state (scrub, First/Last, new run). */
  jump: boolean;
}

export const VizTimingContext = React.createContext<VizTiming>({ motionMs: 350, jump: false });

export const VIZ_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Transition for this step, plus whether it is instant (jump or reduced motion). */
export function useVizMotion(): {
  transition: { duration: number; ease: [number, number, number, number] };
  instant: boolean;
  motionMs: number;
} {
  const { motionMs, jump } = React.useContext(VizTimingContext);
  const reduced = useReducedMotionConfig() ?? false;
  const instant = reduced || jump;
  return {
    transition: { duration: instant ? 0 : motionMs / 1000, ease: VIZ_EASE },
    instant,
    motionMs: instant ? 0 : motionMs,
  };
}
