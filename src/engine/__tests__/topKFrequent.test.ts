import { describe, expect, it } from "vitest";
import { topKFrequentModule as mod } from "@/engine/algorithms/topKFrequent";
import { resolveCodeLine } from "@/engine/builder";
import type { ArrayFrame } from "@/engine/types";

function runOn(values: number[], k: number) {
  const v = mod.validate({ values: values.join(", "), k: String(k) });
  if (!v.ok) throw new Error(v.error);
  return mod.run(v.parsed);
}

/** Independent: tally with a plain object, rank by count desc then first appearance. */
function reference(nums: number[], k: number): number[] {
  const tally: Record<string, number> = {};
  const first: Record<string, number> = {};
  nums.forEach((x, i) => {
    tally[x] = (tally[x] ?? 0) + 1;
    if (first[x] === undefined) first[x] = i;
  });
  return Object.keys(tally)
    .sort((a, b) => tally[b]! - tally[a]! || first[a]! - first[b]!)
    .slice(0, k)
    .map(Number);
}

function check(nums: number[], k: number) {
  const run = runOn(nums, k);
  const want = reference(nums, k);
  expect(run.truncated ?? false).toBe(false);
  expect(run.result).toBe(`Top ${k}: [${want.join(", ")}]`);

  const total: Record<number, number> = {};
  for (const x of nums) total[x] = (total[x] ?? 0) + 1;

  let seenSoFar = 0;
  let prevLookups = 0;
  let prevCmp = 0;
  const lastFound = new Set<number>();
  for (const st of run.steps) {
    const f = st.frame as ArrayFrame;
    expect(f.values).toEqual(nums); // the input row never changes
    expect(st.codeLine).toBeGreaterThanOrEqual(1);
    expect(st.codeLine).toBeLessThanOrEqual(run.pseudocode.length);
    for (const lang of ["js", "ts", "py"] as const) {
      expect(resolveCodeLine(run, lang, st.codeLine)).not.toBeNull();
    }
    expect(f.reserveBuffer).toBe(true);
    expect(f.buffer!.slots).toBe(nums.length);
    expect(st.counters["lookups"] ?? 0).toBeGreaterThanOrEqual(prevLookups);
    expect(st.counters["comparisons"] ?? 0).toBeGreaterThanOrEqual(prevCmp);
    prevLookups = st.counters["lookups"] ?? 0;
    prevCmp = st.counters["comparisons"] ?? 0;

    const panel = st.aux![0]! as { rows: { item: string; cost: string }[] };
    if (st.phase === "count") {
      // the number under each counted cell is that value's occurrence number so far
      const under = f.buffer!.values as number[];
      expect(under.length).toBe(seenSoFar + 1);
      under.forEach((c, i) => {
        expect(c).toBe(nums.slice(0, i + 1).filter((x) => x === nums[i]).length);
      });
      // and the panel agrees with a recount of the prefix
      const prefix = nums.slice(0, seenSoFar + 1);
      const rows = Object.fromEntries(
        panel.rows.map((r) => [r.item.replace("value ", ""), r.cost]),
      );
      expect(panel.rows.length).toBe(new Set(prefix).size);
      for (const v of new Set(prefix)) {
        const c = prefix.filter((x) => x === v).length;
        expect(rows[String(v)]).toBe(c === 1 ? "once" : c === 2 ? "twice" : `${c} times`);
      }
      seenSoFar += 1;
    }
    if (st.phase === "pick" || st.phase === "done" || st.phase === "counted") {
      // totals under every cell are the real totals
      expect(f.buffer!.values).toEqual(nums.map((x) => total[x]));
      // a value drawn as "in the answer" is drawn on EVERY one of its cells
      const found = new Set(nums.filter((_, i) => f.states[i] === "found"));
      for (const v of found) {
        nums.forEach((x, i) => {
          if (x === v) expect(f.states[i]).toBe("found");
        });
      }
      for (const v of lastFound) expect(found.has(v)).toBe(true); // winners stay winners
      lastFound.clear();
      for (const v of found) lastFound.add(v);
      // a winner is never worse than any value that is not a winner (in every frame)
      for (const v of found) {
        for (const u of Object.keys(total).map(Number)) {
          if (!found.has(u)) expect(total[v]!).toBeGreaterThanOrEqual(total[u]!);
        }
      }
      // narration numbers are the real counts
      for (const m of st.narration.matchAll(/(-?\d+) appears (once|twice|(\d+) times)/g)) {
        const v = Number(m[1]);
        const c = m[2] === "once" ? 1 : m[2] === "twice" ? 2 : Number(m[3]);
        expect(total[v]).toBe(c);
      }
    }
    if (st.phase === "pick" && st.isMilestone && st.narration.includes("joins the answer")) {
      const found = nums.filter((_, i) => f.states[i] === "found");
      const picked = [...new Set(found)];
      const idx = picked.length;
      expect(picked[picked.length - 1] !== undefined).toBe(true);
      expect(new Set(want.slice(0, idx))).toEqual(new Set(picked));
    }
  }
  const lf = run.steps[run.steps.length - 1]!.frame as ArrayFrame;
  const winners = new Set(nums.filter((_, i) => lf.states[i] === "found"));
  expect(winners).toEqual(new Set(want));
}

describe("top-k-frequent-elements module", () => {
  it("matches an independent tally for every list over 4 values up to length 6 and every k, plus random lists", () => {
    let n = 0;
    for (let len = 1; len <= 6; len++) {
      const total = 4 ** len;
      for (let m = 0; m < total; m++) {
        const nums: number[] = [];
        for (let t = 0, v = m; t < len; t++, v = Math.floor(v / 4)) nums.push((v % 4) - 1);
        const distinct = new Set(nums).size;
        for (let k = 1; k <= distinct; k++) {
          check(nums, k);
          n++;
        }
      }
    }
    expect(n).toBeGreaterThan(5000);
    let seed = 21;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let t = 0; t < 200; t++) {
      const len = 1 + Math.floor(rnd() * 16);
      const nums = Array.from({ length: len }, () => Math.floor(rnd() * 6) - 2);
      check(nums, 1 + Math.floor(rnd() * new Set(nums).size));
    }
  }, 300_000);

  it("presets run; bad input is rejected", () => {
    for (const p of mod.presets) {
      const v = mod.validate(p.values);
      expect(v.ok).toBe(true);
      if (v.ok) check(v.parsed["values"] as number[], v.parsed["k"] as number);
    }
    expect(mod.validate({ values: "1, 1, 2", k: "3" }).ok).toBe(false); // only 2 distinct
    expect(mod.validate({ values: "1, 1, 2", k: "0" }).ok).toBe(false);
    expect(mod.validate({ values: "1.5, 2", k: "1" }).ok).toBe(false);
  });
});
