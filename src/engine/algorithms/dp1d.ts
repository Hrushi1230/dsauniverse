import { StepBuilder } from "@/engine/builder";
import { count, parseRow, showRow } from "@/engine/algorithms/rowInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  DpRowScene,
  ValidationResult,
} from "@/engine/types";

const MAX_VALUES = 8;

const PSEUDOCODE: string[] = [
  "function largestRun(a)",
  "  best[0] <- a[0]",
  "  for i from 1 to n - 1",
  "    extend <- best[i - 1] + a[i]",
  "    best[i] <- the larger of a[i] and extend",
  "  return the largest value in best",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function largestRun(a) {",
    "  const best = [a[0]];",
    "  for (let i = 1; i < a.length; i++) {",
    "    const extend = best[i - 1] + a[i];",
    "    best[i] = Math.max(a[i], extend);",
    "  }",
    "  return Math.max(...best);",
    "}",
  ],
  ts: [
    "function largestRun(a: number[]): number {",
    "  const best = [a[0]!];",
    "  for (let i = 1; i < a.length; i++) {",
    "    const extend = best[i - 1]! + a[i]!;",
    "    best[i] = Math.max(a[i]!, extend);",
    "  }",
    "  return Math.max(...best);",
    "}",
  ],
  py: [
    "def largest_run(a):",
    "    best = [a[0]]",
    "    for i in range(1, len(a)):",
    "        extend = best[i - 1] + a[i]",
    "        best.append(max(a[i], extend))",
    "    return max(best)",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 7],
  ts: [1, 2, 3, 4, 5, 7],
  py: [1, 2, 3, 4, 5, 6],
};

const plus = (x: number, y: number): string => (y < 0 ? `${x} - ${-y}` : `${x} + ${y}`);

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const a = parsed["values"] as number[];
  const n = a.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const best: number[] = [];
  /** did the best run ending here continue the one before it? */
  const joined: boolean[] = [];

  const frame = (
    stage: string,
    i: number | null,
    readout: string,
    pick: "fresh" | "extend" | null = null,
    answer: [number, number] | null = null,
  ): DpRowScene => {
    const states: Record<number, CellState> = {};
    for (let k = 0; k < n; k += 1)
      states[k] = answer
        ? k >= answer[0] && k <= answer[1]
          ? "found"
          : "excluded"
        : k === i
          ? "active"
          : i !== null && k === i - 1
            ? "frontier"
            : k < best.length
              ? "visited"
              : "idle";
    const card = (id: "fresh" | "extend"): CellState =>
      i === null ? "idle" : pick === null ? "frontier" : pick === id ? "active" : "excluded";
    const before = i !== null && i > 0 ? best[i - 1]! : null;
    return {
      kind: "scene",
      scene: "dp-row",
      stage,
      theme: "tiles",
      labels: a.map((_, k) => String(k)),
      inputs: a,
      rowLabel: "best",
      values: a.map((_, k) => (k < best.length ? String(best[k]) : null)),
      cards: answer
        ? []
        : [
            {
              id: "fresh",
              text: "start here",
              sub: i === null ? "" : String(a[i]),
              state: card("fresh"),
            },
            {
              id: "extend",
              text: "extend",
              sub: before === null ? "" : `${plus(before, a[i!]!)} = ${before + a[i!]!}`,
              state: i === 0 ? "excluded" : card("extend"),
            },
          ],
      links: i === null || i === 0 ? [] : [{ from: i - 1, to: i, strong: pick === "extend" }],
      linkRoom: 1,
      readout: [readout],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null, "best run ending here"),
    codeLine: 1,
    narration:
      "Find the neighbouring values with the largest sum. best[i] will hold the largest sum of a run that ends exactly at i.",
    detail:
      "Trying every start and every end repeats the same additions again and again. Asking for the best run ending here needs only the one answer before it. That is the idea of dynamic programming: solve a small question once, write it down, and build on it.",
    phase: "setup",
    isMilestone: true,
  });
  best.push(a[0]!);
  joined.push(false);
  b.bump("cells filled");
  b.emit({
    frame: frame("seed", 0, "best[0]", "fresh"),
    codeLine: 2,
    narration: `Nothing comes before index 0, so the run is ${a[0]} alone: best[0] = ${a[0]}.`,
    phase: "seed",
    isMilestone: true,
  });
  for (let i = 1; i < n; i += 1) {
    const x = a[i]!;
    const before = best[i - 1]!;
    const extend = before + x;
    b.emit({
      frame: frame("weigh", i, `best[${i}] = ?`),
      codeLine: 4,
      narration: `Index ${i}: start a new run with ${x}, or extend the run before it: ${plus(before, x)} = ${extend}.`,
      phase: "weigh",
    });
    const fresh = x > extend;
    best.push(Math.max(x, extend));
    joined.push(!fresh);
    b.bump("cells filled");
    b.emit({
      frame: frame("choose", i, `best[${i}] = ${best[i]}`, fresh ? "fresh" : "extend"),
      codeLine: 5,
      narration: fresh
        ? `${x} alone beats ${extend}, so drop the old run and start again: best[${i}] = ${x}.`
        : x === extend
          ? `Both give ${x}, so keep the old run going: best[${i}] = ${x}.`
          : `${extend} beats ${x} alone, so extending is better: best[${i}] = ${extend}.`,
      ...(fresh && before < 0
        ? {
            detail:
              "A run whose sum is below zero can only pull the next value down, so it is never worth keeping.",
          }
        : {}),
      phase: "choose",
      isMilestone: true,
    });
  }
  const answer = Math.max(...best);
  const end = best.indexOf(answer);
  let start = end;
  while (joined[start]) start -= 1;
  const used = a.slice(start, end + 1);
  b.emit({
    frame: frame("done", null, `largest sum ${answer}`, null, [start, end]),
    codeLine: 6,
    narration:
      used.length === 1
        ? `The largest number in the row best is ${answer}, and that run is the single value at index ${end}.`
        : `The largest number in the row best is ${answer}, at index ${end}. That run starts at index ${start}: ${used.reduce<string>(
            (s, v, k) => (k === 0 ? String(v) : v < 0 ? `${s} - ${-v}` : `${s} + ${v}`),
            "",
          )} = ${answer}.`,
    detail: `${count(n, "answer")}, each worked out once, instead of ${(n * (n + 1)) / 2} runs added up one by one.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("dp-1d", showRow(a), `Largest sum = ${answer}, indexes ${start} to ${end}`);
}

export const dp1dModule: AlgorithmModule = {
  slug: "dp-1d",
  inputs: [
    {
      name: "values",
      label: "Row of values",
      kind: "numbers",
      default: "4, -6, 3, -1, 5, -2",
      help: `1 to ${MAX_VALUES} whole numbers from -99 to 99. Negative values make it interesting.`,
      max: MAX_VALUES,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseRow(raw["values"] ?? "", { max: MAX_VALUES });
    return list.ok ? { ok: true, parsed: { values: list.values } } : list;
  },
  run,
  presets: [
    { label: "Start again once", values: { values: "4, -6, 3, -1, 5, -2" } },
    { label: "Eight values", values: { values: "-2, 1, -3, 4, -1, 2, 1, -5" } },
    { label: "All positive: take everything", values: { values: "2, 3, 1, 4" } },
    { label: "All negative", values: { values: "-8, -3, -6, -5" } },
    { label: "One value", values: { values: "7" } },
  ],
};

export default dp1dModule;
