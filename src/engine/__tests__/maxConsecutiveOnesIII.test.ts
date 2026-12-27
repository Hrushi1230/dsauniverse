import { describe, expect, it } from "vitest";
import { maxConsecutiveOnesIIIModule as mod } from "@/engine/algorithms/maxConsecutiveOnesIII";
import { resolveCodeLine } from "@/engine/builder";
import { legendLabel } from "@/components/viz/tokens";
import { getModuleForProblem } from "@/engine/registry";
import type { ArrayFrame, AuxPanel } from "@/engine/types";

function runOn(values: number[], k: number) {
  const v = mod.validate({ values: values.join(", "), k: String(k) });
  if (!v.ok) throw new Error(v.error);
  return mod.run(v.parsed);
}

/** Independent: prefix sums of zeros, then try every [i, j] with at most k zeros. */
function zerosPrefix(nums: number[]): number[] {
  const p = [0];
  for (const x of nums) p.push(p[p.length - 1]! + (x === 0 ? 1 : 0));
  return p;
}
const zerosIn = (p: number[], i: number, j: number): number => (j < i ? 0 : p[j + 1]! - p[i]!);

/** Longest legal window using only cells 0..upto (brute force over every window). */
function bruteBest(nums: number[], k: number, upto: number): number {
  const p = zerosPrefix(nums);
  let best = 0;
  for (let i = 0; i <= upto; i++) {
    for (let j = i; j <= upto; j++) {
      if (zerosIn(p, i, j) <= k) best = Math.max(best, j - i + 1);
    }
  }
  return best;
}

const stats = { shrink: 0, improved: 0, kept: 0, over: 0, empty: 0, record: 0 };

function check(nums: number[], k: number) {
  const n = nums.length;
  const p = zerosPrefix(nums);
  const run = runOn(nums, k);
  const answer = bruteBest(nums, k, n - 1);
  expect(run.truncated ?? false).toBe(false);
  expect(run.result).toBe(`Longest run = ${answer}`);

  let prev: { L: number; R: number; phase: string; best: number } | null = null;
  let prevCounters: Record<string, number> = {};
  let bestExtent: string | null = null;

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
    prevCounters = st.counters;

    const cost = st.aux![0] as Extract<AuxPanel, { kind: "cost" }>;
    const bestRow = Number(cost.rows.find((r) => r.id === "best")!.cost);
    const sentence = st.narration;

    if (st.phase === "done") {
      const found = nums.map((_, i) => i).filter((i) => f.states[i] === "found");
      expect(bestRow).toBe(answer);
      expect(found.length).toBe(answer);
      if (answer > 0) {
        expect(found[found.length - 1]! - found[0]! + 1).toBe(answer); // contiguous
        expect(zerosIn(p, found[0]!, found[found.length - 1]!)).toBeLessThanOrEqual(k);
        expect(f.ranges).toEqual([
          { from: found[0], to: found[found.length - 1], label: "longest window", tone: "warning" },
        ]);
        expect(sentence).toContain(`cells ${found[0]} to ${found[found.length - 1]}`);
      } else {
        expect(f.ranges).toEqual([]);
      }
      expect(sentence).toContain(`answer is ${answer}`);
      expect(f.pointers).toEqual([]);
      for (let i = 0; i < n; i++) {
        if (f.states[i] !== "found") expect(f.states[i]).toBe("visited");
      }
      expect(st.counters["expansions"]).toBe(n);
      continue;
    }

    // Read the window out of the frame itself, never from the algorithm.
    let L = 0;
    while (L < n && f.states[L] === "visited") L++;
    let R = n - 1;
    while (R >= 0 && f.states[R] === "idle") R--;
    const over = zerosIn(p, L, R) > k;
    for (let i = 0; i < n; i++) {
      if (i < L) expect(f.states[i]).toBe("visited");
      else if (i > R) expect(f.states[i]).toBe("idle");
      else if (over && i === R)
        expect(f.states[i]).toBe("compare"); // the zero that broke the allowance
      else expect(f.states[i]).toBe(nums[i] === 0 ? "frontier" : "active");
    }
    const z = zerosIn(p, L, R);
    expect(cost.total!.value).toBe(String(z));
    expect(cost.total!.budget).toBe(String(k));
    expect(cost.total!.ok).toBe(z <= k);
    expect(cost.rows.find((r) => r.id === "length")!.cost).toBe(String(Math.max(0, R - L + 1)));

    const names = f.pointers.map((q) => q.name).sort();
    const left = f.pointers.find((q) => q.name === "L");
    const right = f.pointers.find((q) => q.name === "R");
    expect(names).toEqual([...(L < n ? ["L"] : []), ...(R >= 0 ? ["R"] : [])].sort());
    if (left) expect(left.index).toBe(L);
    if (right) expect(right.index).toBe(R);

    const win = f.ranges.filter((r) => r.label !== "best so far");
    // labelled only while it is the sole bracket (a caption on the lower row would hit the upper rule)
    if (L <= R)
      expect(win).toEqual([bestRow > 0 ? { from: L, to: R } : { from: L, to: R, label: "window" }]);
    else expect(win).toEqual([]);

    // the best bracket is a real, legal window that never extends past `right`
    const brk = f.ranges.filter((r) => r.label === "best so far");
    if (bestRow > 0) {
      expect(brk.length).toBe(1);
      expect(brk[0]!.to - brk[0]!.from + 1).toBe(bestRow);
      expect(brk[0]!.to).toBeLessThanOrEqual(R);
      expect(zerosIn(p, brk[0]!.from, brk[0]!.to)).toBeLessThanOrEqual(k);
    } else {
      expect(brk.length).toBe(0);
    }
    const extent = brk.length ? `${brk[0]!.from}-${brk[0]!.to}` : null;

    if (st.phase === "setup") {
      expect(R).toBe(-1);
      expect(L).toBe(0);
      expect(bestRow).toBe(0);
    } else if (st.phase === "expand") {
      expect(prev).not.toBeNull();
      expect(R).toBe(prev!.R + 1);
      expect(L).toBe(prev!.L);
      expect(zerosIn(p, prev!.L, prev!.R)).toBeLessThanOrEqual(k); // was legal before
      expect(bestRow).toBe(bruteBest(nums, k, R - 1));
      const m = /^R moves to cell (\d+), an? ([01])/.exec(sentence)!;
      expect(Number(m[1])).toBe(R);
      expect(Number(m[2])).toBe(nums[R]);
      expect(st.codeLine).toBe(nums[R] === 0 ? 4 : 3);
      if (nums[R] === 1) {
        expect(sentence).toContain(`grows to ${R - L + 1} cell`);
        expect(sentence).toContain(`holds ${z} zero`);
      } else if (z <= k) {
        expect(sentence).toContain(`${z} of ${k} used`);
      } else {
        stats.over++;
        expect(sentence).toContain(`makes ${z} zero`);
        expect(sentence).toContain(`only ${k} `);
        expect(st.isMilestone).toBe(true);
      }
    } else if (st.phase === "shrink") {
      stats.shrink++;
      expect(prev!.phase === "expand" || prev!.phase === "shrink").toBe(true);
      expect(zerosIn(p, prev!.L, prev!.R)).toBeGreaterThan(k); // only shrinks when illegal
      expect(L).toBe(prev!.L + 1);
      expect(R).toBe(prev!.R);
      expect(bestRow).toBe(bruteBest(nums, k, R - 1));
      const m = /^L leaves cell (\d+), a ([01])/.exec(sentence)!;
      expect(Number(m[1])).toBe(prev!.L);
      expect(Number(m[2])).toBe(nums[prev!.L]);
      expect(st.codeLine).toBe(nums[prev!.L] === 0 ? 6 : 7);
      expect(sentence).toMatch(new RegExp(`the ${k} allowed|within the ${k} allowed`));
      const size = /shrinks to (\d+) cell/.exec(sentence);
      if (size) expect(Number(size[1])).toBe(R - L + 1);
      const drop = /drop to (\d+)/.exec(sentence);
      if (drop) expect(Number(drop[1])).toBe(z);
      const holds = /still holds (\d+) zero/.exec(sentence);
      if (holds) expect(Number(holds[1])).toBe(z);
      expect(sentence.includes("legal again")).toBe(z <= k);
      if (nums[prev!.L] === 1) expect(z).toBeGreaterThan(k);
    } else if (st.phase === "record") {
      stats.record++;
      expect(L).toBe(prev!.L);
      expect(R).toBe(prev!.R);
      expect(z).toBeLessThanOrEqual(k);
      // left only moved as far as needed: one cell further left would be illegal
      if (L > 0) expect(zerosIn(p, L - 1, R)).toBeGreaterThan(k);
      expect(bestRow).toBe(bruteBest(nums, k, R));
      const size = R - L + 1;
      const before = prev!.best;
      if (size === 0) {
        stats.empty++;
        expect(sentence).toContain("empty");
        expect(bestRow).toBe(before);
      } else if (size > before) {
        stats.improved++;
        expect(bestRow).toBe(size);
        expect(extent).toBe(`${L}-${R}`);
        expect(st.isMilestone).toBe(true);
        expect(sentence).toContain(`${size} cell`);
        if (before > 0) expect(sentence).toContain(`best of ${before}`);
      } else {
        stats.kept++;
        expect(bestRow).toBe(before);
        expect(extent).toBe(bestExtent);
        expect(sentence).toContain(`${size} cell`);
        expect(sentence).toContain(`best of ${before}`);
        expect(st.isMilestone).toBe(false);
      }
    } else {
      throw new Error(`unexpected phase ${st.phase}`);
    }

    // The best bracket only moves on an improving record step.
    if (st.phase !== "record" && prev) expect(extent).toBe(bestExtent);
    bestExtent = extent;
    prev = { L, R, phase: st.phase, best: bestRow };
  }

  const last = run.steps[run.steps.length - 1]!;
  expect(last.phase).toBe("done");
  // one record step per cell, and every cell entered exactly once
  expect(run.steps.filter((s) => s.phase === "expand").length).toBe(n);
  expect(run.steps.filter((s) => s.phase === "record").length).toBe(n);
  expect(last.counters["windows checked"]).toBe(n);
}

describe("max-consecutive-ones-iii module", () => {
  it("matches a brute-force oracle for every binary array up to length 8 and every k, plus random arrays", () => {
    let runs = 0;
    for (let len = 1; len <= 8; len++) {
      for (let m = 0; m < 1 << len; m++) {
        const nums = Array.from({ length: len }, (_, t) => (m >> t) & 1);
        for (let k = 0; k <= len; k++) {
          check(nums, k);
          runs++;
        }
      }
    }
    expect(runs).toBeGreaterThan(4000);
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let t = 0; t < 500; t++) {
      const len = 9 + Math.floor(rnd() * 12);
      const density = rnd();
      const nums = Array.from({ length: len }, () => (rnd() < density ? 1 : 0));
      check(nums, Math.floor(rnd() * 7));
      runs++;
    }
    // the sweep really exercised every branch it claims to check
    expect(stats.shrink).toBeGreaterThan(1000);
    expect(stats.over).toBeGreaterThan(1000);
    expect(stats.improved).toBeGreaterThan(1000);
    expect(stats.kept).toBeGreaterThan(1000);
    expect(stats.empty).toBeGreaterThan(10);
  }, 300_000);

  it("gets the two statement examples right", () => {
    expect(runOn([1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0], 2).result).toBe("Longest run = 6");
    expect(runOn([0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1], 3).result).toBe(
      "Longest run = 10",
    );
  });

  it("presets run; bad input is rejected with a message that says what to fix", () => {
    for (const p of mod.presets) {
      const v = mod.validate(p.values);
      expect(v.ok).toBe(true);
      if (v.ok) check(v.parsed["values"] as number[], v.parsed["k"] as number);
    }
    const bad = (values: string, k: string) => mod.validate({ values, k });
    expect(bad("1, 2, 0", "1")).toMatchObject({
      ok: false,
      error: expect.stringContaining("0s and 1s"),
    });
    expect(bad("1, 0", "-1").ok).toBe(false);
    expect(bad("1, 0", "1.5").ok).toBe(false);
    expect(bad("1, 0", "3")).toMatchObject({
      ok: false,
      error: expect.stringContaining("only 2 values"),
    });
    expect(bad("", "1").ok).toBe(false);
    expect(bad(Array(21).fill("1").join(", "), "1").ok).toBe(false);
    expect(bad("0", "0").ok).toBe(true);
    expect(bad("1, 0", "").ok).toBe(false); // a blank k is an error, not a silent 0
  });

  it("is registered for its own question and has a legend that fits every phase", () => {
    expect(getModuleForProblem("max-consecutive-ones-iii")).toBe(mod);
    const slug = "max-consecutive-ones-iii";
    const seen = new Set<string>();
    for (const st of runOn([1, 0, 0, 1, 1, 0, 1], 1).steps) {
      const f = st.frame as ArrayFrame;
      for (const s of Object.values(f.states)) seen.add(s);
    }
    expect([...seen].sort()).toEqual(["active", "compare", "found", "frontier", "idle", "visited"]);
    for (const s of seen) {
      expect(legendLabel(slug, s as never)).not.toBe(legendLabel("no-such-question", s as never));
    }
  });
});
