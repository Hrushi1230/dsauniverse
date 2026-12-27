import { describe, expect, it } from "vitest";
import {
  containerWithMostWaterModule as mod,
  MAX_HEIGHT,
  MAX_WALLS,
} from "@/engine/algorithms/containerWithMostWater";
import { resolveCodeLine } from "@/engine/builder";
import { legendLabel } from "@/components/viz/tokens";
import { getModuleForProblem } from "@/engine/registry";
import { layoutWaterTank } from "@/lib/scenes/waterTankLayout";
import type { AlgorithmRun, CellState, WaterTankScene } from "@/engine/types";

function runOn(heights: number[]): AlgorithmRun {
  const v = mod.validate({ heights: heights.join(", ") });
  if (!v.ok) throw new Error(v.error);
  return mod.run(v.parsed);
}

const areaOf = (h: number[], i: number, j: number): number => Math.min(h[i]!, h[j]!) * (j - i);

/** Independent oracle: every pair, O(n^2). */
function bruteBest(h: number[]): { area: number; pairs: Array<[number, number]> } {
  let area = 0;
  let pairs: Array<[number, number]> = [];
  for (let i = 0; i < h.length; i++) {
    for (let j = i + 1; j < h.length; j++) {
      const a = areaOf(h, i, j);
      if (a > area) {
        area = a;
        pairs = [[i, j]];
      } else if (a === area) pairs.push([i, j]);
    }
  }
  return { area, pairs };
}

const stats = {
  measure: 0,
  improved: 0,
  kept: 0,
  tie: 0,
  equalArea: 0,
  moveLeft: 0,
  moveRight: 0,
  first: 0,
};

/** Wall states expected for a pair, worked out from the heights alone. */
function expectedStates(
  h: number[],
  lo: number,
  hi: number,
  stage: string,
): Record<number, CellState> {
  const out: Record<number, CellState> = {};
  for (let i = 0; i < h.length; i++) {
    if (i < lo || i > hi) out[i] = "excluded";
    else if (i !== lo && i !== hi) out[i] = "idle";
    else {
      const other = h[i === lo ? hi : lo]!;
      // "shorter wall" is only painted while water is shown, and never on an equal pair
      const watered = stage === "measure" || stage === "record";
      out[i] = watered && h[i]! < other ? "frontier" : "active";
    }
  }
  return out;
}

const num = (s: string | undefined): number => Number(s);

/**
 * A cheap stand-in for `expect` on the hot path: the exhaustive sweep makes tens of millions of
 * assertions, and vitest's own `expect` makes that take minutes. Same failure behaviour: it
 * throws with both values, so a broken module still fails the test.
 */
function expectFast(actual: unknown, note?: string) {
  const show = (v: unknown): string => (typeof v === "object" ? JSON.stringify(v) : String(v));
  const fail = (what: string, expected: unknown): never => {
    throw new Error(`${note ? `${note}: ` : ""}expected ${show(actual)} ${what} ${show(expected)}`);
  };
  const same = (x: unknown, y: unknown): boolean =>
    typeof x === "object" && x !== null ? JSON.stringify(x) === JSON.stringify(y) : Object.is(x, y);
  const positive = {
    toBe: (e: unknown) => (same(actual, e) ? undefined : fail("to be", e)),
    toEqual: (e: unknown) => (same(actual, e) ? undefined : fail("to equal", e)),
    toContain: (e: string) => (String(actual).includes(e) ? undefined : fail("to contain", e)),
    toBeNull: () => (actual === null ? undefined : fail("to be", null)),
    toHaveLength: (e: number) =>
      (actual as { length: number }).length === e ? undefined : fail("to have length", e),
    toBeLessThan: (e: number) => ((actual as number) < e ? undefined : fail("to be <", e)),
    toBeLessThanOrEqual: (e: number) => ((actual as number) <= e ? undefined : fail("to be <=", e)),
    toBeGreaterThanOrEqual: (e: number) =>
      (actual as number) >= e ? undefined : fail("to be >=", e),
    not: {
      toBe: (e: unknown) => (!same(actual, e) ? undefined : fail("not to be", e)),
      toBeNull: () => (actual !== null ? undefined : fail("not to be", null)),
    },
  };
  return positive;
}

function check(h: number[]): void {
  const n = h.length;
  const run = runOn(h);
  const oracle = bruteBest(h);
  expectFast(run.truncated ?? false).toBe(false);
  expectFast(run.result).toBe(`Most water = ${oracle.area}`);
  expectFast(run.steps.length).toBe(3 * n - 2);

  // frames never alias each other
  const first = run.steps[0]!.frame as WaterTankScene;
  expect(first.heights).not.toBe((run.steps[1]!.frame as WaterTankScene).heights);

  let prev: WaterTankScene | null = null;
  let prevPhase = "";
  let measured: Array<[number, number]> = [];
  let counters: Record<string, number> = {};
  let measures = 0;
  let moves = 0;

  for (const st of run.steps) {
    const f = st.frame as WaterTankScene;
    const s = st.narration;
    expectFast(f.kind).toBe("scene");
    expectFast(f.scene).toBe("water-tank");
    expectFast(f.heights).toEqual(h);
    expectFast(f.stage).toBe(st.phase);

    // code lines resolve in every language and point at the statement that does the work
    expectFast(st.codeLine).toBeGreaterThanOrEqual(1);
    expectFast(st.codeLine).toBeLessThanOrEqual(run.pseudocode.length);
    const text = (lang: "js" | "ts" | "py"): string =>
      run.codeByLang[lang][resolveCodeLine(run, lang, st.codeLine)! - 1]!;
    for (const lang of ["js", "ts", "py"] as const) {
      expectFast(resolveCodeLine(run, lang, st.codeLine)).not.toBeNull();
    }
    // counters only rise
    for (const [k, v] of Object.entries(counters))
      expectFast(st.counters[k] ?? 0).toBeGreaterThanOrEqual(v);
    counters = st.counters;

    if (st.phase === "done") {
      const m = /best container stands between positions (\d+) and (\d+), holding (\d+)\.$/.exec(
        s,
      )!;
      const [bl, br, ba] = [num(m[1]), num(m[2]), num(m[3])];
      expectFast(ba).toBe(oracle.area);
      expectFast(areaOf(h, bl, br)).toBe(oracle.area); // the named pair really holds that much
      expectFast(oracle.pairs.some(([i, j]) => i === bl && j === br)).toBe(true);
      expectFast(f.pair).toEqual({ left: bl, right: br });
      expectFast(f.level).toBe(Math.min(h[bl]!, h[br]!));
      expectFast(f.level! * (br - bl)).toBe(oracle.area);
      expectFast(f.best).toEqual({ left: bl, right: br, area: oracle.area });
      expectFast(f.pointers).toEqual([
        { name: "best", index: bl },
        { name: "best", index: br },
      ]);
      expectFast(f.verdict).toBeNull();
      // only walls a pointer really moved past are dropped (hatched); the last pair never was
      const lp = measured[measured.length - 1]!;
      for (let i = 0; i < n; i++) {
        const dropped = i < lp[0] || i > lp[1];
        const want = i === bl || i === br ? "found" : dropped ? "excluded" : "active";
        expectFast(f.states[i], `final wall ${i}`).toBe(want);
      }
      expectFast(f.drop).toBeNull();
      expectFast(text("js")).toContain("return best");
      expectFast(text("py")).toContain("return best");
      // the pointers had finished: the last measured pair was adjacent
      const lastPair = measured[measured.length - 1]!;
      expectFast(lastPair[1] - lastPair[0]).toBe(1);
      expectFast(s).toContain("side by side");
      // best is the strict first maximum over the pairs actually measured
      const firstMax = measured.reduce((b, p) =>
        areaOf(h, p[0], p[1]) > areaOf(h, b[0], b[1]) ? p : b,
      );
      expectFast([bl, br]).toEqual(firstMax);
      expectFast(st.counters["containers measured"]).toBe(n - 1);
      expectFast(st.counters["walls dropped"] ?? 0).toBe(n - 2);
      expectFast(measured.length).toBe(n - 1);
      prev = f;
      prevPhase = st.phase;
      continue;
    }

    // the pair the pointers stand on, read from the pointers themselves
    const L = f.pointers.find((p) => p.name === "L")!;
    const R = f.pointers.find((p) => p.name === "R")!;
    expectFast(f.pointers).toHaveLength(2);
    expectFast(f.pair).toEqual({ left: L.index, right: R.index });
    const lo = L.index;
    const hi = R.index;
    expectFast(lo).toBeLessThan(hi);
    expectFast(f.states).toEqual(expectedStates(h, lo, hi, st.phase));
    expectFast(f.drop === null).toBe(st.phase !== "move");
    const width = hi - lo;
    const level = Math.min(h[lo]!, h[hi]!);

    if (st.phase === "setup") {
      expectFast(prev).toBeNull();
      expectFast([lo, hi]).toEqual([0, n - 1]);
      expectFast(f.level).toBeNull();
      expectFast(f.best).toBeNull();
      expectFast(f.verdict).toBeNull();
      const m =
        /^L stands on position 0 \(height (\d+)\) and R on position (\d+) \(height (\d+)\)\. That is the widest container there is, (\d+) wide/.exec(
          s,
        )!;
      expectFast([num(m[1]), num(m[2]), num(m[3]), num(m[4])]).toEqual([
        h[0],
        n - 1,
        h[n - 1],
        n - 1,
      ]);
      expectFast(st.isMilestone).toBe(true);
    } else if (st.phase === "measure") {
      stats.measure++;
      measures++;
      expectFast(["setup", "move"]).toContain(prevPhase);
      // exactly the pair of the step before; only the water is new
      expectFast(f.pair).toEqual(prev!.pair);
      expectFast(prev!.level).toBeNull();
      expectFast(f.level).toBe(level);
      expectFast(f.verdict).toBeNull();
      expectFast(f.best).toEqual(prev!.best);
      // best so far = the best of the pairs measured before, re-computed here
      const bestBefore = measured.reduce((b, p) => Math.max(b, areaOf(h, p[0], p[1])), 0);
      expectFast(f.best?.area ?? 0).toBe(bestBefore);
      const tie =
        /^L and R are both (\d+) high, so the water rises to (\d+) and holds (\d+) × (\d+) = (\d+)\.$/.exec(
          s,
        );
      if (tie) {
        stats.tie++;
        expectFast(h[lo]).toBe(h[hi]);
        expectFast([num(tie[1]), num(tie[2]), num(tie[3]), num(tie[4]), num(tie[5])]).toEqual([
          level,
          level,
          width,
          level,
          width * level,
        ]);
      } else {
        const m =
          /^Between L \(height (\d+)\) and R \(height (\d+)\) the water can only rise to the shorter wall, (\d+), so it holds (\d+) × (\d+) = (\d+)\.$/.exec(
            s,
          )!;
        expectFast(h[lo]).not.toBe(h[hi]);
        expectFast([num(m[1]), num(m[2]), num(m[3]), num(m[4]), num(m[5]), num(m[6])]).toEqual([
          h[lo],
          h[hi],
          level,
          width,
          level,
          width * level,
        ]);
      }
      expectFast(text("js")).toContain("Math.min");
      expectFast(text("ts")).toContain("Math.min");
      expectFast(text("py")).toContain("min(");
      measured = [...measured, [lo, hi]];
      expectFast(st.counters["containers measured"] ?? 0).toBe(measures); // the step that measures counts itself
    } else if (st.phase === "record") {
      expectFast(prevPhase).toBe("measure");
      expectFast(f.pair).toEqual(prev!.pair);
      expectFast(f.level).toBe(level);
      const area = level * width;
      const before = prev!.best;
      const improves = before === null || area > before.area;
      expectFast(f.verdict).toBe(improves ? "new-best" : "kept");
      expectFast(st.isMilestone).toBe(improves);
      if (improves) {
        expectFast(f.best).toEqual({ left: lo, right: hi, area });
        const m1 = /^Area (\d+) is the first container measured, so it is the best so far\.$/.exec(
          s,
        );
        const m2 = /^Area (\d+) beats the best so far, so it becomes the new best\.$/.exec(s);
        if (before === null) {
          stats.first++;
          expectFast(num(m1![1])).toBe(area);
        } else {
          expectFast(num(m2![1])).toBe(area);
        }
        stats.improved++;
      } else {
        stats.kept++;
        expectFast(f.best).toEqual(before);
        if (area === before.area) {
          stats.equalArea++;
          const m =
            /^Area (\d+) only equals the best of (\d+), so we keep the earlier container\.$/.exec(
              s,
            )!;
          expectFast([num(m[1]), num(m[2])]).toEqual([area, before.area]);
        } else {
          const m = /^Area (\d+) is less than the best of (\d+), so we keep (\d+)\.$/.exec(s)!;
          expectFast([num(m[1]), num(m[2]), num(m[3])]).toEqual([area, before.area, before.area]);
        }
      }
      expectFast(text("js")).toContain("Math.max");
      expectFast(text("py")).toContain("max(");
    } else if (st.phase === "move") {
      moves++;
      expectFast(prevPhase).toBe("record");
      expectFast(f.level).toBeNull();
      expectFast(f.verdict).toBeNull();
      expectFast(f.best).toEqual(prev!.best);
      const p = prev!.pair!;
      const movedLeft = lo === p.left + 1 && hi === p.right;
      const movedRight = hi === p.right - 1 && lo === p.left;
      expectFast(movedLeft !== movedRight).toBe(true); // exactly one pointer, exactly one step inward
      // the rule: the strictly shorter wall moves; on a tie the left one does
      const shouldMoveLeft = h[p.left]! <= h[p.right]!;
      expectFast(movedLeft).toBe(shouldMoveLeft);
      // the frame says what was dropped and what was just measured (the ghost)
      expectFast(f.drop).toEqual({
        wall: movedLeft ? p.left : p.right,
        to: movedLeft ? lo : hi,
        ghost: { left: p.left, right: p.right, level: Math.min(h[p.left]!, h[p.right]!) },
      });
      expectFast(f.states[movedLeft ? p.left : p.right]).toBe("excluded");
      // safety, checked by brute force: every container the dropped wall could still make is no better
      const measuredArea = areaOf(h, p.left, p.right);
      const dropped = movedLeft ? p.left : p.right;
      for (let j = p.left; j <= p.right; j++) {
        if (j !== dropped)
          expectFast(areaOf(h, Math.min(dropped, j), Math.max(dropped, j))).toBeLessThanOrEqual(
            measuredArea,
          );
      }
      if (movedLeft) {
        stats.moveLeft++;
        expectFast(text("js")).toContain("lo++");
        expectFast(text("py")).toContain("lo += 1");
      } else {
        stats.moveRight++;
        expectFast(text("js")).toContain("hi--");
        expectFast(text("py")).toContain("hi -= 1");
      }
      if (h[p.left] === h[p.right]) {
        const m =
          /^Both walls are (\d+) high, so by our rule L moves inward to position (\d+)\.$/.exec(s)!;
        expectFast([num(m[1]), num(m[2])]).toEqual([h[p.left], lo]);
      } else if (movedLeft) {
        const m =
          /^L's wall \(height (\d+)\) is shorter than R's \(height (\d+)\), so L moves inward to position (\d+)\.$/.exec(
            s,
          )!;
        expectFast([num(m[1]), num(m[2]), num(m[3])]).toEqual([h[p.left], h[p.right], lo]);
      } else {
        const m =
          /^R's wall \(height (\d+)\) is shorter than L's \(height (\d+)\), so R moves inward to position (\d+)\.$/.exec(
            s,
          )!;
        expectFast([num(m[1]), num(m[2]), num(m[3])]).toEqual([h[p.right], h[p.left], hi]);
      }
      expectFast(st.counters["walls dropped"] ?? 0).toBe(moves); // the step that moves counts itself
    } else {
      throw new Error(`unexpected phase ${st.phase}`);
    }
    prev = f;
    prevPhase = st.phase;
  }
  expectFast(run.steps[run.steps.length - 1]!.phase).toBe("done");
  expectFast(measures).toBe(n - 1);
  expectFast(moves).toBe(n - 2);
}

describe("container-with-most-water module", () => {
  it("matches a brute-force oracle on every array of 1..5 up to length 7, plus random arrays up to 16", () => {
    let runs = 0;
    for (let len = 2; len <= 7; len++) {
      const total = 5 ** len;
      for (let code = 0; code < total; code++) {
        const h: number[] = [];
        let c = code;
        for (let t = 0; t < len; t++) {
          h.push((c % 5) + 1);
          c = Math.floor(c / 5);
        }
        check(h);
        runs++;
      }
    }
    expect(runs).toBe(97_650);
    let seed = 11;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let t = 0; t < 1500; t++) {
      const len = 8 + Math.floor(rnd() * 9);
      const top = 1 + Math.floor(rnd() * MAX_HEIGHT);
      check(Array.from({ length: len }, () => 1 + Math.floor(rnd() * top)));
      runs++;
    }
    // the sweep really reached every branch it claims to check
    expect(stats.measure).toBeGreaterThan(500_000);
    expect(stats.first).toBeGreaterThan(90_000);
    expect(stats.improved).toBeGreaterThan(100_000);
    expect(stats.kept).toBeGreaterThan(100_000);
    expect(stats.equalArea).toBeGreaterThan(1000);
    expect(stats.tie).toBeGreaterThan(10_000);
    expect(stats.moveLeft).toBeGreaterThan(100_000);
    expect(stats.moveRight).toBeGreaterThan(100_000);
  }, 600_000);

  it("gets the two statement examples right, and the textbook walk-through", () => {
    expect(runOn([1, 8, 6, 2, 5, 4, 8, 3, 7]).result).toBe("Most water = 49");
    expect(runOn([1, 1]).result).toBe("Most water = 1");
    const run = runOn([1, 8, 6, 2, 5, 4, 8, 3, 7]);
    // step 2: 8 x 1 = 8; step 3 new best; step 4 L moves (1 is the shorter wall)
    expect(run.steps[1]!.narration).toContain("8 × 1 = 8");
    expect(run.steps[3]!.narration).toBe(
      "L's wall (height 1) is shorter than R's (height 7), so L moves inward to position 1.",
    );
    expect(run.steps[run.steps.length - 1]!.narration).toContain("positions 1 and 8, holding 49");
  });

  it("breaks ties by moving the left pointer, and says so", () => {
    const run = runOn([6, 6, 6]);
    const moves = run.steps.filter((s) => s.phase === "move");
    expect(moves).toHaveLength(1);
    expect(moves[0]!.narration).toBe(
      "Both walls are 6 high, so by our rule L moves inward to position 1.",
    );
    expect(moves[0]!.codeLine).toBe(6);
    // equal walls are both plain "wall of the pair": neither is the limit
    const f = run.steps[1]!.frame as WaterTankScene;
    expect(f.states).toEqual({ 0: "active", 1: "idle", 2: "active" });
  });

  it("hatches only walls that were really dropped: the tall wall in the middle stays plain on the last frame", () => {
    const run = runOn([2, 3, 4, 30, 5, 3, 2]);
    const last = run.steps[run.steps.length - 1]!.frame as WaterTankScene;
    // it is never dropped, so it must not read "Dropped wall"
    expect(last.states[3]).not.toBe("excluded");
    const dropped = Object.keys(last.states).filter((i) => last.states[Number(i)] === "excluded");
    const droppedEarlier = new Set(
      run.steps
        .filter((s) => s.phase === "move")
        .map((s) => (s.frame as WaterTankScene).drop!.wall),
    );
    // a dropped wall that is also in the best pair reads "found", not "dropped"
    const bestWalls = [last.best!.left, last.best!.right];
    expect(new Set(dropped.map(Number))).toEqual(
      new Set([...droppedEarlier].filter((i) => !bestWalls.includes(i))),
    );
    // "shorter wall" is never painted where there is no water, nor on an equal pair
    for (const st of run.steps) {
      const f = st.frame as WaterTankScene;
      if (f.level === null) expect(Object.values(f.states)).not.toContain("frontier");
    }
  });

  it("draws every step of every preset without overlap at three canvas sizes (layout + engine together)", () => {
    for (const p of mod.presets) {
      const v = mod.validate(p.values);
      expect(v.ok).toBe(true);
      if (!v.ok) continue;
      const heights = v.parsed["heights"] as number[];
      check(heights);
      const run = mod.run(v.parsed);
      for (const size of [
        { width: 390, height: 340 },
        { width: 1280, height: 420 },
        { width: 924, height: 220 },
        { width: 1900, height: 640 },
      ]) {
        for (const st of run.steps) {
          const l = layoutWaterTank(st.frame as WaterTankScene, size);
          expect(l.scale).toBe(1);
          for (let i = 0; i < l.boxes.length; i++) {
            for (let j = i + 1; j < l.boxes.length; j++) {
              const a = l.boxes[i]!;
              const b = l.boxes[j]!;
              const hit =
                a.x < b.x + b.w - 1e-6 &&
                b.x < a.x + a.w - 1e-6 &&
                a.y < b.y + b.h - 1e-6 &&
                b.y < a.y + a.h - 1e-6;
              expect(hit, `${p.label} step ${st.i}: ${a.id} / ${b.id} at ${size.width}`).toBe(
                false,
              );
            }
          }
        }
      }
    }
  }, 120_000);

  it("validates input with messages that say what to fix", () => {
    const bad = (heights: string) => mod.validate({ heights });
    expect(bad("5")).toMatchObject({
      ok: false,
      error: expect.stringContaining("at least 2 walls"),
    });
    expect(bad("")).toMatchObject({ ok: false });
    expect(bad("3, x")).toMatchObject({
      ok: false,
      error: expect.stringContaining("not a number"),
    });
    expect(bad("3, 2.5")).toMatchObject({
      ok: false,
      error: expect.stringContaining("whole numbers"),
    });
    expect(bad("3, 0")).toMatchObject({
      ok: false,
      error: expect.stringContaining("from 1 to 30"),
    });
    expect(bad("3, 31")).toMatchObject({ ok: false, error: expect.stringContaining("31") });
    expect(bad("3, -2")).toMatchObject({ ok: false });
    expect(bad(Array(17).fill("4").join(", "))).toMatchObject({ ok: false });
    expect(bad(Array(MAX_WALLS).fill("4").join(", ")).ok).toBe(true);
    expect(bad("1 30").ok).toBe(true); // spaces work as separators
  });

  it("has presets for the textbook, a long run, ties, the minimum and a tall wall, all valid and checked", () => {
    expect(mod.presets.length).toBeGreaterThanOrEqual(5);
    for (const p of mod.presets) {
      const v = mod.validate(p.values);
      expect(v.ok, p.label).toBe(true);
      if (v.ok) check(v.parsed["heights"] as number[]);
    }
    expect(mod.presets.some((p) => p.values["heights"]!.split(",").length === 16)).toBe(true);
    expect(mod.presets.some((p) => p.values["heights"]!.split(",").length === 2)).toBe(true);
  });

  it("is registered for its own question and its legend is true in every phase", () => {
    expect(getModuleForProblem("container-with-most-water")).toBe(mod);
    const slug = "container-with-most-water";
    const seen = new Set<string>();
    for (const h of [
      [1, 8, 6, 2, 5, 4, 8, 3, 7],
      [6, 6, 6],
      [3, 9],
    ]) {
      for (const st of runOn(h).steps) {
        const f = st.frame as WaterTankScene;
        for (const s of Object.values(f.states)) seen.add(s);
      }
    }
    expect([...seen].sort()).toEqual(["active", "excluded", "found", "frontier", "idle"]);
    for (const s of seen) {
      expect(legendLabel(slug, s as CellState)).not.toBe(
        legendLabel("no-such-question", s as CellState),
      );
    }
    // the walls that make a state appear are exactly the ones the legend describes
    expect(legendLabel(slug, "frontier")).toContain("Shorter wall");
  });
});
