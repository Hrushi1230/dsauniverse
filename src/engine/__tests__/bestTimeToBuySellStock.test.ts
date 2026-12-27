import { describe, expect, it } from "vitest";
import { bestTimeToBuySellStockModule as mod } from "@/engine/algorithms/bestTimeToBuySellStock";
import { resolveCodeLine } from "@/engine/builder";
import { getModuleForProblem } from "@/engine/registry";
import { legendLabel } from "@/components/viz/tokens";
import { problems } from "@/data/problems";
import type { AlgorithmRun, PriceChartScene } from "@/engine/types";

const SLUG = "best-time-to-buy-and-sell-stock";

function runOn(prices: number[]): AlgorithmRun {
  const v = mod.validate({ prices: prices.join(", ") });
  if (!v.ok) throw new Error(v.error);
  return mod.run(v.parsed);
}

/** Independent oracle: every (buy, later sell) pair among the first `end` days. */
function brute(p: number[], end = p.length): number {
  let best = 0;
  for (let i = 0; i < end; i += 1)
    for (let j = i + 1; j < end; j += 1) best = Math.max(best, p[j]! - p[i]!);
  return best;
}

/** Everything wrong with a run, worked out from the prices alone. */
function problemsIn(p: number[]): string[] {
  const out: string[] = [];
  const run = runOn(p);
  const bad = (what: string, i: number): void => void out.push(`[${p}] step ${i + 1}: ${what}`);
  if (run.result !== `Max profit = ${brute(p)}`) out.push(`[${p}] result ${run.result}`);
  let counters: Record<string, number> = {};
  let expectedToday = 0;

  run.steps.forEach((st, i) => {
    const f = st.frame as PriceChartScene;
    const s = st.narration;
    if (JSON.stringify(f.prices) !== JSON.stringify(p)) bad("prices changed", i);
    if (st.phase !== f.stage) bad("phase is not the stage", i);
    for (const [k, v] of Object.entries(counters)) if ((st.counters[k] ?? 0) < v) bad(k, i);
    counters = st.counters;
    for (const lang of ["js", "ts", "py"] as const)
      if (resolveCodeLine(run, lang, st.codeLine) === null) bad(`no ${lang} line`, i);

    // days are read in order, one at a time
    if (f.stage === "new-low" || f.stage === "measure") expectedToday += 1;
    if (f.today !== expectedToday) bad(`today ${f.today}, expected ${expectedToday}`, i);
    const seen = p.slice(0, f.today + 1);
    const lowDay = seen.indexOf(Math.min(...seen));

    // the recorded best is the brute-force best of the days recorded so far
    const recorded = f.stage === "measure" ? f.today : f.today + 1;
    if ((f.best?.profit ?? 0) !== brute(p, recorded)) bad("best is not the best so far", i);
    for (const t of [f.best, f.trade]) {
      if (!t) continue;
      if (t.buy >= t.sell) bad("sells before buying", i);
      if (t.profit !== p[t.sell]! - p[t.buy]!) bad("profit is not sell - buy", i);
    }

    const numbers = (s.match(/\d+/g) ?? []).map(Number);
    const says = (...want: number[]): void => {
      if (JSON.stringify(numbers) !== JSON.stringify(want)) bad(`"${s}" should say ${want}`, i);
    };
    if (f.stage === "done") {
      if (f.today !== p.length - 1) bad("stopped early", i);
      if (JSON.stringify(f.trade) !== JSON.stringify(f.best)) bad("final trade is not best", i);
      if (f.best)
        says(p[f.best.buy]!, f.best.buy + 1, p[f.best.sell]!, f.best.sell + 1, f.best.profit);
      else says(0);
    } else {
      if (f.low !== lowDay) bad(`low day ${f.low}, expected ${lowDay}`, i);
      const selling = f.stage === "measure" || f.stage === "record";
      if (selling !== (f.trade !== null)) bad("trade shown on the wrong step", i);
      if (f.trade && (f.trade.buy !== lowDay || f.trade.sell !== f.today)) bad("wrong trade", i);
    }
    if (f.stage === "new-low") {
      const old = Math.min(...p.slice(0, f.today));
      if (!(p[f.today]! < old)) bad("not a new low", i);
      says(p[f.today]!, f.today + 1, old, f.today + 1);
    }
    if (f.stage === "measure") {
      const profit = p[f.today]! - p[lowDay]!;
      says(p[lowDay]!, lowDay + 1, p[f.today]!, f.today + 1, p[f.today]!, p[lowDay]!, profit);
    }
    if (f.stage === "record") {
      const improved = brute(p, f.today + 1) > brute(p, f.today);
      if (f.verdict !== (improved ? "new-best" : "kept")) bad("wrong verdict", i);
      if (improved !== /best so far\.|new best\./.test(s)) bad(`wrong claim: ${s}`, i);
      if (/less than/.test(s) && !(f.trade!.profit < f.best!.profit)) bad("not less", i);
      if (/only equals/.test(s) && f.trade!.profit !== f.best!.profit) bad("not equal", i);
      if (/first real gain/.test(s) && brute(p, f.today) !== 0) bad("not the first gain", i);
    } else if (f.verdict !== null) bad("verdict outside record", i);

    // colours mean what the legend says
    p.forEach((_, d) => {
      const want =
        f.stage === "done"
          ? f.best && (d === f.best.buy || d === f.best.sell)
            ? "found"
            : "visited"
          : d > f.today
            ? "idle"
            : d === lowDay
              ? "frontier"
              : d === f.today
                ? "active"
                : "visited";
      if (f.states[d] !== want) bad(`day ${d + 1} is ${f.states[d]}, expected ${want}`, i);
    });
  });
  return out;
}

describe("best-time-to-buy-and-sell-stock module", () => {
  it("matches an all-pairs oracle, frame by frame, on every list of 0..4 up to 6 days", () => {
    const failures: string[] = [];
    let runs = 0;
    const walk = (p: number[]): void => {
      if (p.length > 0) {
        failures.push(...problemsIn(p));
        runs += 1;
      }
      if (p.length < 6) for (let v = 0; v <= 4; v += 1) walk([...p, v]);
    };
    walk([]);
    expect(failures.slice(0, 5)).toEqual([]);
    expect(runs).toBe(5 + 25 + 125 + 625 + 3125 + 15625);
  }, 120_000);

  it("matches it on random lists up to 12 days and prices up to 99", () => {
    let s = 17;
    const next = (): number => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    const failures: string[] = [];
    for (let t = 0; t < 1500; t += 1) {
      const n = 1 + Math.floor(next() * 12);
      failures.push(...problemsIn(Array.from({ length: n }, () => Math.floor(next() * 100))));
    }
    expect(failures.slice(0, 5)).toEqual([]);
  }, 60_000);

  it("agrees with every test case of the question", () => {
    const question = problems.find((p) => p.slug === SLUG)!;
    for (const t of question.tests) {
      expect(runOn((t.input as number[][])[0]!).result).toBe(`Max profit = ${t.expected}`);
    }
  });

  it("highlights the statement that does the work", () => {
    const run = runOn([7, 1, 5]);
    const line = (i: number, lang: "js" | "py"): string =>
      run.codeByLang[lang][resolveCodeLine(run, lang, run.steps[i]!.codeLine)! - 1]!.trim();
    expect(run.steps.map((s) => s.phase)).toEqual([
      "setup",
      "new-low",
      "measure",
      "record",
      "done",
    ]);
    expect(run.steps.map((_, i) => line(i, "js"))).toEqual([
      "let low = prices[0], best = 0;",
      "low = price;",
      "const profit = price - low;",
      "best = Math.max(best, profit);",
      "return best;",
    ]);
    expect(run.steps.map((_, i) => line(i, "py"))).toEqual([
      "low, best = prices[0], 0",
      "low = price",
      "profit = price - low",
      "best = max(best, profit)",
      "return best",
    ]);
  });

  it("its JavaScript listing really solves the question", () => {
    const listing = runOn([1]).codeByLang.js.join("\n");
    const maxProfit = new Function(`${listing}; return maxProfit;`)() as (p: number[]) => number;
    for (const p of [[7, 1, 5, 3, 6, 4], [7, 6, 4, 3, 1], [2], [2, 4, 1, 7], [3, 3]])
      expect(maxProfit(p)).toBe(brute(p));
  });

  it("validates input, has valid presets, and is wired to the question with its own legend", () => {
    for (const raw of ["", "1, 2.5", "-1, 3", "100", "x", Array(13).fill(1).join(",")])
      expect(mod.validate({ prices: raw }).ok, raw).toBe(false);
    for (const p of mod.presets) expect(mod.validate(p.values).ok, p.label).toBe(true);
    expect(getModuleForProblem(SLUG)).toBe(mod);
    expect(legendLabel(SLUG, "frontier")).toBe("Cheapest so far");
  });
});
