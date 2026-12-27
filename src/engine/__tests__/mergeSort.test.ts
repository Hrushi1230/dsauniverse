import { describe, expect, it } from "vitest";
import { mergeSortModule as mod } from "@/engine/algorithms/mergeSort";
import { resolveCodeLine } from "@/engine/builder";
import type { ArrayFrame } from "@/engine/types";

function runOn(values: number[]) {
  const v = mod.validate({ values: values.join(", ") });
  if (!v.ok) throw new Error(v.error);
  return mod.run(v.parsed);
}

/** Independent: a plain stable merge of two sorted arrays. */
function refMerge(a: number[], b: number[]): number[] {
  const out: number[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (j >= b.length || (i < a.length && a[i]! <= b[j]!)) out.push(a[i++]!);
    else out.push(b[j++]!);
  }
  return out;
}

function check(input: number[]) {
  // (refChecks asserted at the end of this function)
  const run = runOn(input);
  const last = run.steps[run.steps.length - 1]!.frame as ArrayFrame;
  expect(last.values).toEqual([...input].sort((x, y) => x - y));
  expect(run.truncated ?? false).toBe(false);

  let prev = { w: 0, c: 0, m: 0 };
  let knownMid: number | null = null;
  let refChecks = 0;
  for (const s of run.steps) {
    const f = s.frame as ArrayFrame;
    const nums = f.values as number[];
    expect(s.codeLine).toBeGreaterThanOrEqual(1);
    expect(s.codeLine).toBeLessThanOrEqual(run.pseudocode.length);
    for (const lang of ["js", "ts", "py"] as const) {
      const l = resolveCodeLine(run, lang, s.codeLine);
      expect(l).not.toBeNull();
    }
    expect(f.reserveBuffer).toBe(true);
    const c = s.counters;
    expect(c["writes"] ?? 0).toBeGreaterThanOrEqual(prev.w);
    expect(c["comparisons"] ?? 0).toBeGreaterThanOrEqual(prev.c);
    expect(c["merges"] ?? 0).toBeGreaterThanOrEqual(prev.m);
    prev = { w: c["writes"] ?? 0, c: c["comparisons"] ?? 0, m: c["merges"] ?? 0 };

    const buf = f.buffer;
    if (!buf) continue;
    expect(buf.values.length).toBeLessThanOrEqual(buf.slots);
    expect(buf.sources!.length).toBe(buf.values.length);
    // every output value really came from the main-row cell it says (runs are intact)
    const finished = Object.values(f.states).some((st) => st === "sorted");
    if (!finished) {
      buf.values.forEach((v, slot) => expect(nums[buf.sources![slot]!]).toBe(v));
      expect(new Set(buf.sources).size).toBe(buf.sources!.length);
    }
    // the output so far is the true merge so far
    const lo = buf.from;
    const hi = lo + buf.slots - 1;
    // the split point is only drawn on the first frame of a merge; carry it forward
    if (f.ranges.length === 2) knownMid = f.ranges[0]!.to;
    const mid = knownMid;
    let checkedRef = false;
    if (mid !== null && !finished) {
      const full = refMerge(nums.slice(lo, mid + 1), nums.slice(mid + 1, hi + 1));
      expect(buf.values).toEqual(full.slice(0, buf.values.length));
      // stability: on a tie the left run's cell is the one copied (index-wise reference)
      const li = Array.from({ length: mid - lo + 1 }, (_, t) => lo + t);
      const ri = Array.from({ length: hi - mid }, (_, t) => mid + 1 + t);
      const srcs: number[] = [];
      let x = 0;
      let y = 0;
      while (x < li.length || y < ri.length) {
        if (y >= ri.length || (x < li.length && nums[li[x]!]! <= nums[ri[y]!]!))
          srcs.push(li[x++]!);
        else srcs.push(ri[y++]!);
      }
      expect(buf.sources).toEqual(srcs.slice(0, buf.values.length));
      checkedRef = true;
      refChecks += 1;
    }
    void checkedRef;
    if (finished) expect(nums.slice(lo, hi + 1)).toEqual(buf.values);

    // a copy step's narration names the value that is really in the taken cell
    if (s.phase === "merge") {
      const takenIdx = Object.entries(f.states).find(([, st]) => st === "active");
      if (takenIdx && !finished) {
        const value = nums[Number(takenIdx[0])]!;
        expect(
          s.narration.startsWith(`${value} `) || s.narration.includes(`leftover ${value} `),
        ).toBe(true);
        expect(buf.values[buf.values.length - 1]).toBe(value);
      }
      const cmp = Object.entries(f.states).find(([, st]) => st === "compare");
      if (cmp && takenIdx) {
        const loser = nums[Number(cmp[0])]!;
        expect(s.narration).toContain(`than ${loser},`);
      }
    }
  }
  if (input.length > 1) expect(refChecks).toBeGreaterThan(0);
}

describe("merge-sort module", () => {
  it("narration, cells and output agree on every frame (all permutations to 6, plus random)", () => {
    const perm = (arr: number[]): number[][] =>
      arr.length <= 1
        ? [arr]
        : arr.flatMap((x, i) =>
            perm([...arr.slice(0, i), ...arr.slice(i + 1)]).map((p) => [x, ...p]),
          );
    for (let n = 1; n <= 6; n++) {
      for (const p of perm(Array.from({ length: n }, (_, i) => i))) check(p);
    }
    let seed = 5;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let t = 0; t < 300; t++) {
      const n = 1 + Math.floor(rnd() * 12);
      check(Array.from({ length: n }, () => Math.floor(rnd() * 6))); // many duplicates
    }
  }, 120_000);

  it("first merge of the textbook list matches the screen the student sees", () => {
    const run = runOn([38, 27, 43, 3, 9, 82, 10]);
    const m = run.steps.find((s) => (s.frame as ArrayFrame).buffer?.values.length === 1)!;
    const f = m.frame as ArrayFrame;
    expect(f.buffer!.values).toEqual([27]);
    expect(f.values.slice(0, 2)).toEqual([38, 27]); // main row untouched
  });
});
