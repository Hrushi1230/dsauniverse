import { describe, expect, it } from "vitest";
import { trappingRainWaterModule as mod } from "@/engine/algorithms/trappingRainWater";
import type { RainBasinScene } from "@/engine/types";

/** Oracle straight from the definition: the lower of the tallest walls on each side. */
const oracle = (h: number[]): number[] =>
  h.map((v, i) => Math.min(Math.max(...h.slice(0, i + 1)), Math.max(...h.slice(i))) - v);
const sum = (v: number[]): number => v.reduce((a, c) => a + c, 0);

function problemsIn(h: number[]): string[] {
  const out: string[] = [];
  const v = mod.validate({ height: h.join(",") });
  if (!v.ok) return [`[${h}] ${v.error}`];
  const run = mod.run(v.parsed);
  const water = oracle(h);
  if (run.result !== `Trapped water = ${sum(water)}`) out.push(`[${h}] ${run.result}`);
  let settled = 0;
  for (const st of run.steps) {
    const f = st.frame as RainBasinScene;
    const s = st.narration;
    const bad = (what: string): void => void out.push(`[${h}] step ${st.i + 1}: ${what} | ${s}`);
    f.water.forEach((w, i) => {
      if (w !== null && w !== water[i]) bad(`index ${i} shows ${w}, truth ${water[i]}`);
      if (
        (w === null) !== (f.states[i] === "idle") &&
        !["active", "frontier"].includes(f.states[i]!)
      )
        bad(`index ${i} is ${f.states[i]}`);
    });
    const known = f.water.filter((w) => w !== null) as number[];
    if (f.total !== sum(known)) bad("total is not the water on screen");
    if (f.stage === "fill" || f.stage === "raise") settled += 1;
    if (known.length !== settled) bad("settled more than one column");
    const now = f.side === "left" ? f.left! : f.side === "right" ? f.right! : null;
    if (f.stage === "choose") {
      if (f.leftMax !== Math.max(0, ...h.slice(0, f.left!))) bad("leftMax");
      if (f.rightMax !== Math.max(0, ...h.slice(f.right! + 1))) bad("rightMax");
      if (f.side === "left" ? f.leftMax > f.rightMax : f.rightMax >= f.leftMax) bad("wrong side");
      if (!s.endsWith(`check index ${now}.`)) bad("index");
      if (s.includes("Both walls") !== (f.leftMax === f.rightMax)) bad("equal walls");
    }
    if (f.stage === "fill") {
      const level = f.side === "left" ? f.leftMax : f.rightMax;
      if (!s.endsWith(`holds ${level} − ${h[now!]} = ${water[now!]}.`)) bad("arithmetic");
      if (water[now!] === 0) bad("fill without water");
    }
    if (f.stage === "raise") {
      if (water[now!] !== 0) bad("water missed");
      const wall = f.side === "left" ? f.leftMax : f.rightMax;
      if (wall !== h[now!]) bad("wall is not this ground");
    }
  }
  return out;
}

describe("trapping-rain-water module", () => {
  it("matches the definition, frame by frame, on every ground of 0..3 up to 6 columns", () => {
    const failures: string[] = [];
    let runs = 0;
    const walk = (h: number[]): void => {
      if (h.length > 0) {
        failures.push(...problemsIn(h));
        runs += 1;
      }
      if (h.length < 6) for (let v = 0; v <= 3; v += 1) walk([...h, v]);
    };
    walk([]);
    expect(failures.slice(0, 5)).toEqual([]);
    expect(runs).toBe((4 ** 7 - 4) / 3);
  }, 60_000);

  it("matches it on random grounds up to 12 columns and 12 high", () => {
    let seed = 7;
    const next = (): number => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const failures: string[] = [];
    for (let t = 0; t < 1500; t += 1)
      failures.push(
        ...problemsIn(
          Array.from({ length: 1 + Math.floor(next() * 12) }, () => Math.floor(next() * 13)),
        ),
      );
    expect(failures.slice(0, 5)).toEqual([]);
  }, 60_000);
});
