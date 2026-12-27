import { describe, expect, it } from "vitest";
import { mergeSortedArraysModule as mod } from "@/engine/algorithms/mergeSortedArrays";
import { resolveCodeLine } from "@/engine/builder";
import type { ArrayFrame } from "@/engine/types";

function runOn(a: number[], c: number[]) {
  const v = mod.validate({ first: a.join(", "), second: c.join(", ") });
  if (!v.ok) throw new Error(v.error);
  return mod.run(v.parsed);
}

const ptr = (f: ArrayFrame, name: string): number | undefined =>
  f.pointers.find((p) => p.name === name)?.index;

function check(a: number[], c: number[]) {
  const run = runOn(a, c);
  const m = a.length;
  const n = c.length;
  // independent oracle: concatenate and sort
  const want = [...a, ...c].sort((x, y) => x - y);
  const nums1Start = [...a, ...Array.from({ length: n }, () => 0)];
  expect(run.truncated ?? false).toBe(false);
  expect(run.result).toBe(`nums1 = [${want.join(", ")}]`);
  // nums1 values that never move are exactly those <= nums2's smallest, so every
  // other slot is written once (derived from sorted order, not from the algorithm)
  const stays = n === 0 ? m : a.filter((x) => x <= c[0]!).length;
  expect(run.totalCounters["writes"] ?? 0).toBe(m + n - stays);

  let compares = 0;
  let prevW = 0;
  let prevC = 0;
  let sawTie = false;
  for (const st of run.steps) {
    const f = st.frame as ArrayFrame;
    const nums = f.values as number[];
    expect(nums.length).toBe(m + n);
    expect(st.codeLine).toBeGreaterThanOrEqual(1);
    expect(st.codeLine).toBeLessThanOrEqual(run.pseudocode.length);
    for (const lang of ["js", "ts", "py"] as const) {
      expect(resolveCodeLine(run, lang, st.codeLine)).not.toBeNull();
    }
    expect(st.counters["writes"] ?? 0).toBeGreaterThanOrEqual(prevW);
    expect(st.counters["comparisons"] ?? 0).toBeGreaterThanOrEqual(prevC);
    prevW = st.counters["writes"] ?? 0;
    prevC = st.counters["comparisons"] ?? 0;
    expect(f.buffer!.values).toEqual(c); // nums2 itself never changes

    const p1 = ptr(f, "p1") ?? -1;
    const buf = f.buffer!.states!;
    const unread2 = Object.values(buf).filter((s) => s !== "visited").length;
    const p2 = unread2 - 1;

    // the safety property: unread nums1 values are never overwritten
    for (let i = 0; i <= p1; i++) expect(nums[i]).toBe(a[i]);

    if (p2 >= 0) {
      const w = ptr(f, "write")!;
      // free slots (between p1 and write) always equal the unread nums2 values
      expect(w - p1).toBe(p2 + 1);
      // everything after `write` is final: the largest values, in order
      for (let i = w + 1; i < m + n; i++) {
        expect(nums[i]).toBe(want[i]);
        expect(f.states[i]).toBe(i === w + 1 && st.phase === "place" ? "sorted" : "sorted");
      }
      // free cells are drawn as free; unread cells as unread
      for (let i = p1 + 1; i <= w; i++) {
        if (f.states[i] !== "active") expect(f.states[i]).toBe("excluded");
      }
      for (let i = 0; i <= p1; i++) {
        expect(["idle", "compare"]).toContain(f.states[i]);
      }
    }

    if (st.phase === "compare") {
      compares += 1;
      const x = nums[p1];
      const y = c[p2];
      expect(f.states[p1]).toBe("compare");
      expect(buf[p2]).toBe("compare");
      expect(st.narration).toContain(`${x} in nums1 and ${y} in nums2`);
    }
    if (st.phase === "place") {
      const w = ptr(f, "write")!;
      const active = Object.entries(f.states).filter(([, s]) => s === "active");
      expect(active).toHaveLength(1);
      expect(Number(active[0]![0])).toBe(w);
      const y = c[p2];
      const x = p1 >= 0 ? a[p1] : undefined;
      const fromNums1 = x !== undefined && x > y!;
      // the value written is the bigger one, with ties going to nums2
      expect(nums[w]).toBe(fromNums1 ? x : y);
      expect(want[w]).toBe(nums[w]); // and it is already the final value for that slot
      if (fromNums1) {
        expect(f.states[p1]).toBe("compare");
        expect(buf[p2]).not.toBe("compare");
        expect(st.narration).toBe(
          `${x} is bigger than ${y}, so ${x} is copied from slot ${p1} of nums1 into slot ${w}.`,
        );
      } else {
        expect(buf[p2]).toBe("compare");
        if (p1 >= 0) expect(f.states[p1]).not.toBe("compare");
        if (x !== undefined && x === y) sawTie = true;
        expect(st.narration).toContain(`${y}`);
        expect(st.narration).toContain(`slot ${w}`);
      }
    }
  }
  expect(compares).toBe(run.totalCounters["comparisons"] ?? 0);

  // final frame: nums1 holds the merged result
  const last = run.steps[run.steps.length - 1]!.frame as ArrayFrame;
  expect(last.values).toEqual(want);
  void nums1Start;
  return sawTie;
}

describe("merge-sorted-arrays module", () => {
  it("matches sort(concat) for every pair of sorted arrays over 0..3 up to length 4 each, plus random", () => {
    const sortedArrays = (maxLen: number, maxV: number): number[][] => {
      const out: number[][] = [[]];
      const rec = (cur: number[]): void => {
        if (cur.length === maxLen) return;
        for (let v = cur.length ? cur[cur.length - 1]! : 0; v <= maxV; v++) {
          const next = [...cur, v];
          out.push(next);
          rec(next);
        }
      };
      rec([]);
      return out;
    };
    const arrays = sortedArrays(4, 3);
    let runs = 0;
    let ties = 0;
    for (const a of arrays) {
      for (const c of arrays) {
        if (a.length + c.length === 0) continue;
        if (check(a, c)) ties++;
        runs++;
      }
    }
    expect(runs).toBeGreaterThan(1000);
    expect(ties).toBeGreaterThan(100); // the tie branch really ran
    let seed = 5;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let t = 0; t < 200; t++) {
      const mk = (len: number) =>
        Array.from({ length: len }, () => Math.floor(rnd() * 20) - 5).sort((x, y) => x - y);
      const a = mk(Math.floor(rnd() * 9));
      const c = mk(Math.floor(rnd() * 9));
      if (a.length + c.length > 0) check(a, c);
    }
  }, 300_000);

  it("presets run; bad input is rejected with a message", () => {
    for (const p of mod.presets) {
      const v = mod.validate(p.values);
      expect(v.ok).toBe(true);
      if (v.ok) check(v.parsed["first"] as number[], v.parsed["second"] as number[]);
    }
    expect(mod.validate({ first: "3, 1", second: "2" }).ok).toBe(false); // unsorted
    expect(mod.validate({ first: "", second: "" }).ok).toBe(false); // nothing to merge
    expect(mod.validate({ first: "1.5", second: "2" }).ok).toBe(false); // not whole
    expect(mod.validate({ first: "1,2,3,4,5,6,7,8,9", second: "" }).ok).toBe(false); // too long
  });
});
