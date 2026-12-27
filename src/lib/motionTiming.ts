/**
 * Timing rules for step animations (docs/animation-language.md, section 6).
 *
 * - One step lasts BASE_MS_PER_STEP / speed during autoplay.
 * - A step's movement takes the shorter of 400 ms and 70 % of that interval,
 *   so it always finishes before the next step arrives (at 4x: 158 ms of 225).
 * - Movement is only shown for a single step forward or back. Scrubbing,
 *   First/Last and loading a new run jump straight to the finished state.
 */
export const BASE_MS_PER_STEP = 900;
export const MAX_STEP_MOTION_MS = 400;
export const MOTION_SHARE_OF_STEP = 0.7;

export function stepIntervalMs(speed: number): number {
  return BASE_MS_PER_STEP / Math.max(0.1, speed);
}

export function stepMotionMs(speed: number): number {
  return Math.min(MAX_STEP_MOTION_MS, MOTION_SHARE_OF_STEP * stepIntervalMs(speed));
}

/** True when moving from `prev` to `next` is one step either way. */
export function isSingleStep(prev: number | null, next: number): boolean {
  return prev !== null && Math.abs(next - prev) === 1;
}

/**
 * Delay and duration for one cell of a staggered effect (e.g. a discarded range
 * deflating nearest-the-cut first) so the whole effect still ends inside the
 * step's motion budget. `rank` 0 starts at once; the stagger tops out at 30 %
 * of the budget.
 */
export function staggered(rank: number, motionMs: number): { delayS: number; durationS: number } {
  const maxDelay = 0.3 * motionMs;
  const delay = Math.min(Math.max(0, rank) * (maxDelay / 5), maxDelay);
  return { delayS: delay / 1000, durationS: (motionMs - delay) / 1000 };
}
