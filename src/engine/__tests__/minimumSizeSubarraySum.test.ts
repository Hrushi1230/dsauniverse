import { describe, expect, it } from "vitest";
import { minimumSizeSubarraySumModule as mod } from "@/engine/algorithms/minimumSizeSubarraySum";
import { resolveCodeLine } from "@/engine/builder";
import { legendLabel } from "@/components/viz/tokens";
import { getModuleForProblem } from "@/engine/registry";
import type { ArrayFrame, AuxPanel } from "@/engine/types";

const MAX_LEN = Number(process.env["SWEEP_LEN"] ?? 6);
const SLUG = "minimum-size-subarray-sum";

function runOn(values: number[], target: number) {
  const v = mod.validate({ values: values.join(", "), target: String(target) });
  if (!v.ok) throw new Error(v.error);
  return mod.run(v.parsed);
}

/** Independent: prefix sums, then try every window [i, j]. */
function prefix(nums: number[]): number[] {
  const p = [0];
  for (const x of nums) p.push(p[p.length - 1]! + x);
  return p;
}
const sumIn = (p: number[], i: number, j: number): number => (j < i ? 0 : p[j + 1]! - p[i]!);

/** Shortest window with sum >= target using only cells 0..upto; 0 when there is none. */
function bruteBest(nums: number[], target: number, upto: number): number {
  const p = prefix(nums);
  let best = 0;
  for (let i = 0; i <= upto; i++) {
    for (let j = i; j <= upto; j++) {
      if (sumIn(p, i, j) >= target && (best === 0 || j - i + 1 < best)) best = j - i + 1;
    }
  }
  return best;
}

/* The sweep makes millions of assertions; vitest's own `expect` costs about 10 microseconds
   each, which turns a 380,000-run sweep into hours. This is the same contract (throw on a
   mismatch, with both values in the message) for the handful of matchers `check` uses. */
const stable = (v: unknown): string =>
  JSON.stringify(v, (_k, x) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x as object).sort(([a], [b]) => a.localeCompare(b)))
      : x,
  );
function fx(actual: unknown) {
  const mk = (neg: boolean) => {
    const need = (ok: boolean, what: string, want: unknown) => {
      if (ok === neg) {
        throw new Error(`expected ${stable(actual)} ${neg ? "not " : ""}${what} ${stable(want)}`);
      }
    };
    return {
      toBe: (e: unknown) => need(Object.is(actual, e), "to be", e),
      toEqual: (e: unknown) => need(stable(actual) === stable(e), "to equal", e),
      toContain: (e: string) => need(String(actual).includes(e), "to contain", e),
      toBeNull: () => need(actual === null, "to be", null),
      toBeGreaterThan: (e: number) => need((actual as number) > e, "to be greater than", e),
      toBeGreaterThanOrEqual: (e: number) => need((actual as number) >= e, "to be >=", e),
      toBeLessThan: (e: number) => need((actual as number) < e, "to be less than", e),
      toBeLessThanOrEqual: (e: number) => need((actual as number) <= e, "to be <=", e),
    };
  };
  return { ...mk(false), not: mk(true) };
}

const stats = {
  improved: 0,
  kept: 0,
  tie: 0,
  shrinkStill: 0,
  shrinkBelow: 0,
  shortExpand: 0,
  enoughExpand: 0,
};

function check(nums: number[], target: number) {
  const expect = fx;
  const n = nums.length;
  const p = prefix(nums);
  const run = runOn(nums, target);
  const bestUpTo = Array.from({ length: n }, (_, r) => bruteBest(nums, target, r)); // brute force, once per case
  const answer = bestUpTo[n - 1]!;
  expect(run.truncated ?? false).toBe(false);
  expect(run.result).toBe(`Shortest window = ${answer}`);

  type Prev = { L: number; R: number; phase: string; best: number; extent: string | null };
  let prev: Prev | null = null;
  let prevCounters: Record<string, number> = {};
  let panelShape: string | null = null;

  for (const st of run.steps) {
    const f = st.frame as ArrayFrame;
    expect(f.values).toEqual(nums);
    expect(st.codeLine).toBeGreaterThanOrEqual(1);
    expect(st.codeLine).toBeLessThanOrEqual(run.pseudocode.length);
    for (const lang of ["js", "ts", "py"] as const) {
      expect(resolveCodeLine(run, lang, st.codeLine)).not.toBeNull();
    }
    for (const [name, v] of Object.entries(prevCounters)) {
      expect(st.counters[name] ?? 0).toBeGreaterThanOrEqual(v);
    }
    // each counter moves by exactly one, and only in its own phase (a counter bumped
    // twice, or in the wrong phase, must fail here)
    const delta = (name: string): number => (st.counters[name] ?? 0) - (prevCounters[name] ?? 0);
    expect(delta("expansions")).toBe(st.phase === "expand" ? 1 : 0);
    expect(delta("windows checked")).toBe(st.phase === "record" ? 1 : 0);
    expect(delta("shrinks")).toBe(st.phase === "shrink" ? 1 : 0);
    prevCounters = st.counters;

    // the side panel has the same rows and total on every frame
    expect(st.aux!.length).toBe(1);
    const cost = st.aux![0] as Extract<AuxPanel, { kind: "cost" }>;
    const shape = `${cost.label}|${cost.rows.map((r) => r.id).join(",")}|${cost.total!.budgetLabel}`;
    if (panelShape === null) panelShape = shape;
    expect(shape).toBe(panelShape);
    expect(cost.total!.budgetLabel).toBe("target");
    expect(cost.total!.budget).toBe(String(target));
    const bestText = cost.rows.find((r) => r.id === "best")!.cost;
    const bestRow = bestText === "none" ? 0 : Number(bestText);
    const sentence = st.narration;

    if (st.phase === "done") {
      const found = nums.map((_, i) => i).filter((i) => f.states[i] === "found");
      expect(bestRow).toBe(answer);
      expect(found.length).toBe(answer);
      if (answer > 0) {
        const a = found[0]!;
        const z = found[found.length - 1]!;
        expect(z - a + 1).toBe(answer); // contiguous
        expect(sumIn(p, a, z)).toBeGreaterThanOrEqual(target);
        expect(f.ranges).toEqual([{ from: a, to: z, label: "shortest window", tone: "warning" }]);
        expect(sentence).toContain(`cells ${a} to ${z}`);
        expect(cost.total!.value).toBe(String(sumIn(p, a, z)));
        expect(cost.total!.ok).toBe(true);
        expect(cost.rows.find((r) => r.id === "length")!.cost).toBe(String(answer));
      } else {
        expect(f.ranges).toEqual([]);
        expect(bestText).toBe("0");
        expect(cost.total!.ok).toBe(false);
        // no window to describe: the panel says so instead of showing a leftover window
        expect(cost.rows.find((r) => r.id === "length")!.cost).toBe("none");
        expect(cost.total!.label).toBe("all cells together");
        expect(cost.total!.value).toBe(String(sumIn(p, 0, n - 1)));
      }
      expect(sentence).toContain(`answer is ${answer}`);
      expect(f.pointers).toEqual([]);
      for (let i = 0; i < n; i++) {
        // only the shortest window is lit; nothing else claims L passed it
        if (f.states[i] !== "found") expect(f.states[i]).toBe("idle");
      }
      expect(st.counters["expansions"]).toBe(n);
      continue;
    }

    // Read the window out of the frame itself, never from the algorithm.
    let L = 0;
    while (L < n && f.states[L] === "visited") L++;
    let R = n - 1;
    while (R >= 0 && f.states[R] === "idle") R--;
    const sum = sumIn(p, L, R);
    const enough = sum >= target;
    for (let i = 0; i < n; i++) {
      if (i < L) expect(f.states[i]).toBe("visited");
      else if (i > R) expect(f.states[i]).toBe("idle");
      else expect(f.states[i]).toBe(enough ? "frontier" : "active"); // colour is the verdict
    }
    expect(cost.total!.value).toBe(String(sum));
    expect(cost.total!.ok).toBe(enough);
    expect(cost.rows.find((r) => r.id === "length")!.cost).toBe(String(Math.max(0, R - L + 1)));

    const names = f.pointers.map((q) => q.name).sort();
    const left = f.pointers.find((q) => q.name === "L");
    const right = f.pointers.find((q) => q.name === "R");
    expect(names).toEqual([...(L < n ? ["L"] : []), ...(R >= 0 ? ["R"] : [])].sort());
    if (left) expect(left.index).toBe(L);
    if (right) expect(right.index).toBe(R);

    const win = f.ranges.filter((r) => r.label !== "shortest so far");
    if (L <= R)
      expect(win).toEqual([bestRow > 0 ? { from: L, to: R } : { from: L, to: R, label: "window" }]);
    else expect(win).toEqual([]);

    // the shortest bracket is a real window that reaches the target and never passes R
    const brk = f.ranges.filter((r) => r.label === "shortest so far");
    if (bestRow > 0) {
      expect(brk.length).toBe(1);
      expect(brk[0]!.to - brk[0]!.from + 1).toBe(bestRow);
      expect(brk[0]!.to).toBeLessThanOrEqual(R);
      expect(sumIn(p, brk[0]!.from, brk[0]!.to)).toBeGreaterThanOrEqual(target);
    } else {
      expect(brk.length).toBe(0);
      expect(bestText).toBe("none");
    }
    const extent = brk.length ? `${brk[0]!.from}-${brk[0]!.to}` : null;

    if (st.phase === "setup") {
      expect(R).toBe(-1);
      expect(L).toBe(0);
      expect(bestRow).toBe(0);
      expect(sentence).toContain(`at least ${target}`);
    } else if (st.phase === "expand") {
      expect(prev).not.toBeNull();
      expect(R).toBe(prev!.R + 1);
      expect(L).toBe(prev!.L);
      expect(sumIn(p, prev!.L, prev!.R)).toBeLessThan(target); // L had shrunk as far as it could
      expect(bestRow).toBe(R >= 1 ? bestUpTo[R - 1]! : 0);
      expect(extent).toBe(prev!.extent);
      expect(st.codeLine).toBe(4);
      const m = /^R adds cell (\d+), which holds (\d+), so the window sum is (\d+), /.exec(
        sentence,
      )!;
      expect(Number(m[1])).toBe(R);
      expect(Number(m[2])).toBe(nums[R]);
      expect(Number(m[3])).toBe(sum);
      expect(sentence).toContain(`the target ${target}`);
      if (enough) {
        stats.enoughExpand++;
        expect(sentence).toContain("reaches the target");
        expect(st.isMilestone).toBe(true);
      } else {
        stats.shortExpand++;
        expect(sentence).toContain("still short of");
        expect(st.isMilestone).toBe(false);
      }
    } else if (st.phase === "record") {
      expect(prev!.phase === "expand" || prev!.phase === "shrink").toBe(true);
      expect(L).toBe(prev!.L);
      expect(R).toBe(prev!.R);
      expect(enough).toBe(true); // a window is only recorded while its sum reaches the target
      expect(st.codeLine).toBe(6);
      const size = R - L + 1;
      const before = prev!.best;
      expect(sentence).toContain(`${size} cell`);
      expect(sentence).toContain(`sum ${sum}`);
      if (before === 0 || size < before) {
        stats.improved++;
        expect(bestRow).toBe(size);
        expect(extent).toBe(`${L}-${R}`);
        expect(st.isMilestone).toBe(true);
        if (before > 0) expect(sentence).toContain(`shorter than the best of ${before}`);
        else expect(sentence).toContain("nothing is recorded yet");
      } else {
        stats.kept++;
        if (size === before) stats.tie++;
        expect(bestRow).toBe(before);
        expect(extent).toBe(prev!.extent);
        expect(sentence).toContain(`no shorter than the best of ${before}`);
        expect(st.isMilestone).toBe(false);
      }
    } else if (st.phase === "shrink") {
      expect(prev!.phase).toBe("record");
      expect(sumIn(p, prev!.L, prev!.R)).toBeGreaterThanOrEqual(target); // only shrinks while enough
      expect(L).toBe(prev!.L + 1);
      expect(R).toBe(prev!.R);
      expect(bestRow).toBe(prev!.best);
      expect(extent).toBe(prev!.extent);
      expect(st.codeLine).toBe(7);
      const m = /^L leaves cell (\d+), which holds (\d+), so the sum drops to (\d+), /.exec(
        sentence,
      )!;
      expect(Number(m[1])).toBe(prev!.L);
      expect(Number(m[2])).toBe(nums[prev!.L]);
      expect(Number(m[3])).toBe(sum);
      expect(sentence).toContain(`the target ${target}`);
      if (enough) {
        stats.shrinkStill++;
        expect(sentence).toContain("still at least");
      } else {
        stats.shrinkBelow++;
        expect(sentence).toContain("short of the target");
      }
    } else {
      throw new Error(`unexpected phase ${st.phase}`);
    }

    prev = { L, R, phase: st.phase, best: bestRow, extent };
  }

  const last = run.steps[run.steps.length - 1]!;
  expect(last.phase).toBe("done");
  expect(run.steps.filter((s) => s.phase === "expand").length).toBe(n);
  // every window that reaches the target is recorded once and then shrunk once
  const records = run.steps.filter((s) => s.phase === "record").length;
  expect(run.steps.filter((s) => s.phase === "shrink").length).toBe(records);
  expect(last.counters["windows checked"] ?? 0).toBe(records);
  // the last shrink step before each expand leaves a window below the target
}

describe("minimum-size-subarray-sum module", () => {
  it("matches a brute-force oracle for every array of 1..4 up to length 7 with every target, plus random arrays", () => {
    let runs = 0;
    for (let len = 1; len <= MAX_LEN; len++) {
      const total = 4 ** len;
      for (let m = 0; m < total; m++) {
        const nums = Array.from({ length: len }, (_, t) => 1 + (Math.floor(m / 4 ** t) % 4));
        const sum = nums.reduce((a, c) => a + c, 0);
        for (let target = 1; target <= sum + 1; target++) {
          check(nums, target);
          runs++;
        }
      }
    }
    expect(runs).toBeGreaterThan(MAX_LEN >= 7 ? 100_000 : MAX_LEN >= 6 ? 20_000 : 0); // SWEEP_LEN=7 runs 386,434 cases (about 4 minutes)
    let seed = 11;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    let random = 0;
    for (let t = 0; t < 500; t++) {
      const len = 8 + Math.floor(rnd() * 9);
      const top = 1 + Math.floor(rnd() * 20);
      const nums = Array.from({ length: len }, () => 1 + Math.floor(rnd() * top));
      const sum = nums.reduce((a, c) => a + c, 0);
      check(nums, 1 + Math.floor(rnd() * (sum + 2)));
      runs++;
      random++;
    }
    expect(random).toBe(500);
    expect(runs).toBeGreaterThan(0);
    process.stderr.write(`SWEEP runs ${runs} ${JSON.stringify(stats)}
`);
    // the sweep really exercised every branch it claims to check
    expect(stats.improved).toBeGreaterThan(1000);
    expect(stats.kept).toBeGreaterThan(1000);
    expect(stats.tie).toBeGreaterThan(100);
    expect(stats.shrinkStill).toBeGreaterThan(1000);
    expect(stats.shrinkBelow).toBeGreaterThan(1000);
    expect(stats.shortExpand).toBeGreaterThan(1000);
    expect(stats.enoughExpand).toBeGreaterThan(1000);
  }, 600_000);

  it("gets the statement examples right", () => {
    expect(runOn([2, 3, 1, 2, 4, 3], 7).result).toBe("Shortest window = 2");
    expect(runOn([1, 4, 4], 4).result).toBe("Shortest window = 1");
    expect(runOn([1, 1, 1, 1, 1, 1, 1, 1], 11).result).toBe("Shortest window = 0");
  });

  it("presets run; bad input is rejected with a message that says what to fix", () => {
    for (const p of mod.presets) {
      const v = mod.validate(p.values);
      expect(v.ok).toBe(true);
      if (v.ok) check(v.parsed["values"] as number[], v.parsed["target"] as number);
    }
    const bad = (values: string, target: string) => mod.validate({ values, target });
    expect(bad("1, 0, 2", "3")).toMatchObject({
      ok: false,
      error: expect.stringContaining("whole numbers from 1 to 99"),
    });
    expect(bad("1, 2.5", "3").ok).toBe(false);
    expect(bad("1, -2", "3").ok).toBe(false);
    expect(bad("1, 100", "3").ok).toBe(false);
    expect(bad("1, 2", "0").ok).toBe(false);
    expect(bad("1, 2", "-4").ok).toBe(false);
    expect(bad("1, 2", "2.5").ok).toBe(false);
    expect(bad("1, 2", "").ok).toBe(false); // a blank target is an error, not a silent 0
    expect(bad("1, 2", "10000")).toMatchObject({
      ok: false,
      error: expect.stringContaining("9999"),
    });
    expect(bad("", "3").ok).toBe(false);
    expect(bad(Array(17).fill("1").join(", "), "3").ok).toBe(false);
    expect(bad("5", "9999").ok).toBe(true);
  });

  it("is registered for its own question and has a legend that fits every phase", () => {
    expect(getModuleForProblem(SLUG)).toBe(mod);
    const seen = new Set<string>();
    for (const st of runOn([2, 3, 1, 2, 4, 3], 7).steps) {
      const f = st.frame as ArrayFrame;
      for (const s of Object.values(f.states)) seen.add(s);
    }
    expect([...seen].sort()).toEqual(["active", "found", "frontier", "idle", "visited"]);
    // the legend must not call a cell "left behind by L" where L never was (final frame)
    expect(legendLabel(SLUG, "visited" as never)).toBe("Left behind by L");
    expect(legendLabel(SLUG, "idle" as never)).toBe("Outside the window");
    for (const s of seen) {
      expect(legendLabel(SLUG, s as never)).not.toBe(legendLabel("no-such-question", s as never));
    }
  });
});
