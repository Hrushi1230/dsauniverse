import { describe, expect, it } from "vitest";
import {
  isSingleStep,
  MAX_STEP_MOTION_MS,
  stepIntervalMs,
  stepMotionMs,
  staggered,
} from "@/lib/motionTiming";

const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 4];

describe("stepMotionMs", () => {
  it("never exceeds 400 ms and always ends before the next autoplay step", () => {
    for (const s of SPEEDS) {
      expect(stepMotionMs(s)).toBeLessThanOrEqual(MAX_STEP_MOTION_MS);
      expect(stepMotionMs(s)).toBeLessThan(stepIntervalMs(s));
    }
  });
  it("matches the documented values", () => {
    expect(stepMotionMs(1)).toBe(400);
    expect(stepMotionMs(1.5)).toBe(400);
    expect(stepMotionMs(2)).toBeCloseTo(315);
    expect(stepMotionMs(4)).toBeCloseTo(157.5);
  });
  it("shrinks (never grows) as speed goes up", () => {
    for (let i = 1; i < SPEEDS.length; i++) {
      expect(stepMotionMs(SPEEDS[i]!)).toBeLessThanOrEqual(stepMotionMs(SPEEDS[i - 1]!));
    }
  });
});

describe("isSingleStep", () => {
  it("is true only for a move of exactly one step", () => {
    expect(isSingleStep(3, 4)).toBe(true);
    expect(isSingleStep(4, 3)).toBe(true);
    expect(isSingleStep(3, 3)).toBe(false);
    expect(isSingleStep(0, 9)).toBe(false);
    expect(isSingleStep(null, 0)).toBe(false);
  });
});

describe("staggered", () => {
  it("every cell finishes inside the budget at every speed", () => {
    for (const s of SPEEDS) {
      const budget = stepMotionMs(s);
      for (let rank = 0; rank < 40; rank++) {
        const { delayS, durationS } = staggered(rank, budget);
        expect((delayS + durationS) * 1000).toBeCloseTo(budget, 6);
        expect(durationS).toBeGreaterThan(0);
      }
    }
  });
  it("starts nearest-first and caps the delay", () => {
    expect(staggered(0, 400).delayS).toBe(0);
    expect(staggered(1, 400).delayS).toBeLessThan(staggered(2, 400).delayS);
    expect(staggered(99, 400).delayS).toBeCloseTo(0.12);
  });
});
