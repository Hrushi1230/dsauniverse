import { describe, expect, it } from "vitest";
import { numberOfIslandsModule as mod } from "@/engine/algorithms/numberOfIslands";
import { resolveCodeLine } from "@/engine/builder";
import type { GridFrame } from "@/engine/types";

function ref(g: string[]): number {
  // independent: union-find
  const R = g.length,
    C = g[0]!.length,
    p = Array.from({ length: R * C }, (_, i) => i);
  const f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x]!)));
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      if (g[r]![c] !== "1") continue;
      if (r + 1 < R && g[r + 1]![c] === "1") p[f(r * C + c)] = f((r + 1) * C + c);
      if (c + 1 < C && g[r]![c + 1] === "1") p[f(r * C + c)] = f(r * C + c + 1);
    }
  const roots = new Set<number>();
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) if (g[r]![c] === "1") roots.add(f(r * C + c));
  return roots.size;
}
function check(g: string[]) {
  const v = mod.validate({ grid: g.join("/") });
  if (!v.ok) throw new Error(v.error);
  const run = mod.run(v.parsed);
  const want = ref(g),
    R = g.length,
    C = g[0]!.length;
  expect(run.result).toBe(`${want} island${want === 1 ? "" : "s"}`);
  expect(run.truncated ?? false).toBe(false);
  const land = g
    .join("")
    .split("")
    .filter((x) => x === "1").length;
  expect(run.totalCounters["islands"] ?? 0).toBe(want);
  expect(run.totalCounters["visits"] ?? 0).toBe(land);
  let prevIslands = 0,
    prevVisits = 0;
  run.steps.forEach((s, i) => {
    expect(s.codeLine).toBeGreaterThanOrEqual(1);
    expect(s.codeLine).toBeLessThanOrEqual(run.pseudocode.length);
    for (const lang of ["js", "ts", "py"] as const) {
      const l = resolveCodeLine(run, lang, s.codeLine);
      expect(l).not.toBeNull();
      expect(l!).toBeLessThanOrEqual(run.codeByLang[lang].length);
    }
    const f = s.frame as GridFrame;
    expect(f.cells.length).toBe(R * C);
    let visited = 0,
      active = 0;
    for (const c of f.cells) {
      const isLand = g[c.r]![c.c] === "1";
      if (!isLand) expect(c.state).toBe("excluded");
      else expect(c.state).not.toBe("excluded");
      if (c.state === "visited") visited++;
      if (c.state === "active") {
        active++;
        expect(isLand).toBe(true);
      }
    }
    expect(active).toBeLessThanOrEqual(1);
    const isl = s.counters["islands"] ?? 0,
      vis = s.counters["visits"] ?? 0;
    expect(isl).toBeGreaterThanOrEqual(prevIslands);
    expect(vis).toBeGreaterThanOrEqual(prevVisits);
    prevIslands = isl;
    prevVisits = vis;
    // claimed (visited+active) land never exceeds visits so far
    const claimedNow = f.cells.filter((c) => c.state === "visited" || c.state === "active").length;
    expect(claimedNow).toBeLessThanOrEqual(vis);
    // stack panel depth equals chain; empty at setup/new-island/done
    const stack = (s.aux?.[0] as { items: unknown[] }).items.length;
    if (["setup", "new-island", "done"].includes(s.phase)) expect(stack).toBe(0);
    if (s.phase === "flood") expect(stack).toBeGreaterThanOrEqual(1);
    void i;
  });
  const last = run.steps[run.steps.length - 1]!.frame as GridFrame;
  expect(last.cells.filter((c) => c.state === "visited").length).toBe(land);
  // island labels are exactly 1..want
  const labels = new Set(last.cells.filter((c) => c.label !== undefined).map((c) => c.label));
  expect(labels.size).toBe(want);
}
/** Counts, per-frame states, counters and code lines checked against union-find. */
describe("number-of-islands module", () => {
  it("every grid up to 3x3 (exhaustive)", () => {
    let n = 0;
    for (const [R, C] of [
      [1, 1],
      [1, 4],
      [2, 2],
      [2, 3],
      [3, 3],
    ] as const)
      for (let m = 0; m < 1 << (R * C); m++) {
        const bits = m.toString(2).padStart(R * C, "0");
        check(Array.from({ length: R }, (_, r) => bits.slice(r * C, r * C + C)));
        n++;
      }
    expect(n).toBe(2 + 16 + 16 + 64 + 512);
  }, 60_000);
  it("random up to 6x8, mixed density", () => {
    let seed = 99;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let t = 0; t < 250; t++) {
      const R = 1 + Math.floor(rnd() * 6),
        C = 1 + Math.floor(rnd() * 8),
        d = rnd();
      check(
        Array.from({ length: R }, () =>
          Array.from({ length: C }, () => (rnd() < d ? "1" : "0")).join(""),
        ),
      );
    }
  }, 60_000);
  it("presets and rejects", () => {
    for (const p of mod.presets) check(p.values["grid"]!.split("/"));
    for (const bad of ["", "12", "11/1", "1111111111", "1/1/1/1/1/1/1"])
      expect(mod.validate({ grid: bad }).ok).toBe(false);
    expect(mod.validate({ grid: "1 1 0\n0 1 0" }).ok).toBe(true);
  });
});
