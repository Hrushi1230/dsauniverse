import { describe, expect, it } from "vitest";
import { kthLargestModule as mod } from "@/engine/algorithms/kthLargest";
import { resolveCodeLine } from "@/engine/builder";
import type { ArrayFrame } from "@/engine/types";

function runOn(values: number[], k: number) {
  const v = mod.validate({ values: values.join(", "), k: String(k) });
  if (!v.ok) throw new Error(v.error);
  return mod.run(v.parsed);
}

function check(input: number[], k: number) {
  const n = input.length;
  const run = runOn(input, k);
  const asc = [...input].sort((a, b) => a - b);
  const want = [...input].sort((a, b) => b - a)[k - 1]!; // independent: a full sort
  const target = n - k;
  expect(run.truncated ?? false).toBe(false);
  expect(run.result).toContain(`= ${want}`);

  const last = run.steps[run.steps.length - 1]!;
  const lf = last.frame as ArrayFrame;
  const foundIdx = Object.entries(lf.states).find(([, st]) => st === "found");
  expect(foundIdx, "the last frame marks the answer").toBeTruthy();
  expect(Number(foundIdx![0])).toBe(target);
  expect((lf.values as number[])[target]).toBe(want);

  let prev = { lo: 0, hi: n - 1 };
  const frozen = new Map<number, number>(); // cell -> value, once thrown away
  let c0 = { c: 0, s: 0, p: 0 };
  for (const st of run.steps) {
    const f = st.frame as ArrayFrame;
    const nums = f.values as number[];
    expect([...nums].sort((a, b) => a - b)).toEqual(asc); // always a permutation
    expect(st.codeLine).toBeGreaterThanOrEqual(1);
    expect(st.codeLine).toBeLessThanOrEqual(run.pseudocode.length);
    for (const lang of ["js", "ts", "py"] as const) {
      const l = resolveCodeLine(run, lang, st.codeLine);
      expect(l).not.toBeNull();
      expect(l!).toBeLessThanOrEqual(run.codeByLang[lang].length);
    }
    const cnt = {
      c: st.counters["comparisons"] ?? 0,
      s: st.counters["swaps"] ?? 0,
      p: st.counters["partitions"] ?? 0,
    };
    expect(cnt.c).toBeGreaterThanOrEqual(c0.c);
    expect(cnt.s).toBeGreaterThanOrEqual(c0.s);
    expect(cnt.p).toBeGreaterThanOrEqual(c0.p);
    c0 = cnt;

    const r = f.ranges[0]!;
    const { from: lo, to: hi } = r;
    expect(lo).toBeLessThanOrEqual(target);
    expect(hi).toBeGreaterThanOrEqual(target); // the answer's slot is never thrown away
    expect(lo).toBeGreaterThanOrEqual(prev.lo); // the window only shrinks
    expect(hi).toBeLessThanOrEqual(prev.hi);
    const tp = f.pointers.find((p) => p.name === "target")!;
    expect(tp.index).toBe(target);

    for (let c = 0; c < n; c++) {
      const state = f.states[c];
      if (c < lo || c > hi) {
        if (state !== "sorted") expect(state).toBe("excluded");
        if (!frozen.has(c)) frozen.set(c, nums[c]!);
        expect(nums[c]).toBe(frozen.get(c)); // thrown-away cells never change again
      } else if (state === "excluded") {
        throw new Error("a cell inside the window is drawn as thrown away");
      }
      // a pivot shown as in its final slot really is the value of that sorted slot
      if (state === "sorted") expect(nums[c]).toBe(asc[c]);
    }

    if (st.phase === "discard") {
      // the pivot that just landed: left strictly smaller, right not smaller
      const p = lo === prev.lo && hi < prev.hi ? hi + 1 : lo - 1;
      const pv = nums[p]!;
      for (let c = prev.lo; c < p; c++) expect(nums[c]!).toBeLessThan(pv);
      for (let c = p + 1; c <= prev.hi; c++) expect(nums[c]!).toBeGreaterThanOrEqual(pv);
      expect(st.narration.startsWith(`${pv} landed in slot ${p},`)).toBe(true);
      expect(st.narration.includes(p < target ? "left of the target" : "right of the target")).toBe(
        true,
      );
    }
    if (st.phase === "choose-pivot") {
      const pi = f.pointers.find((p) => p.name === "pivot")!;
      expect(st.narration).toContain(`value, ${nums[pi.index]},`);
    }
    prev = { lo, hi };
  }
}

describe("kth-largest-element module", () => {
  it("quickselect agrees with a full sort: every permutation up to 6 with every k, plus random lists with repeats", () => {
    const perm = (arr: number[]): number[][] =>
      arr.length <= 1
        ? [arr]
        : arr.flatMap((x, i) =>
            perm([...arr.slice(0, i), ...arr.slice(i + 1)]).map((q) => [x, ...q]),
          );
    for (let n = 1; n <= 5; n++) {
      for (const p of perm(Array.from({ length: n }, (_, i) => i * 3 - 4))) {
        for (let k = 1; k <= n; k++) check(p, k);
      }
    }
    let seed = 11;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let t = 0; t < 300; t++) {
      const n = 1 + Math.floor(rnd() * 14);
      const vals = Array.from({ length: n }, () => Math.floor(rnd() * 7) - 3);
      check(vals, 1 + Math.floor(rnd() * n));
    }
  }, 180_000);

  it("presets run and bad k is rejected", () => {
    for (const p of mod.presets) {
      const v = mod.validate(p.values);
      expect(v.ok).toBe(true);
      if (v.ok) check(v.parsed["values"] as number[], v.parsed["k"] as number);
    }
    expect(mod.validate({ values: "1, 2, 3", k: "4" }).ok).toBe(false);
    expect(mod.validate({ values: "1, 2, 3", k: "0" }).ok).toBe(false);
    expect(mod.validate({ values: "1, 2, 3", k: "1.5" }).ok).toBe(false);
  });
});
