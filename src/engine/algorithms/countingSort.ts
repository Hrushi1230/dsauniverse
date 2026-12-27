import { StepBuilder } from "@/engine/builder";
import { count, parseRow, showRow } from "@/engine/algorithms/rowInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  CountRowsScene,
  ValidationResult,
} from "@/engine/types";

const MAX_VALUES = 8;
const LARGEST = 7;

const PSEUDOCODE: string[] = [
  "function countingSort(a)",
  "  count <- a zero for every value 0 to max(a)",
  "  for each v in a",
  "    count[v] <- count[v] + 1",
  "  for v from 1 to max(a)",
  "    count[v] <- count[v] + count[v - 1]",
  "  for i from the last index down to 0",
  "    v <- a[i]; output[count[v] - 1] <- v",
  "    count[v] <- count[v] - 1",
  "  return output",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function countingSort(a) {",
    "  const count = Array(Math.max(...a) + 1).fill(0);",
    "  for (const v of a) {",
    "    count[v]++;",
    "  }",
    "  for (let v = 1; v < count.length; v++) {",
    "    count[v] += count[v - 1];",
    "  }",
    "  const output = Array(a.length);",
    "  for (let i = a.length - 1; i >= 0; i--) {",
    "    const v = a[i];",
    "    output[count[v] - 1] = v;",
    "    count[v]--;",
    "  }",
    "  return output;",
    "}",
  ],
  ts: [
    "function countingSort(a: number[]): number[] {",
    "  const size = Math.max(...a) + 1;",
    "  const count = new Array<number>(size).fill(0);",
    "  for (const v of a) {",
    "    count[v]!++;",
    "  }",
    "  for (let v = 1; v < size; v++) {",
    "    count[v]! += count[v - 1]!;",
    "  }",
    "  const output = new Array<number>(a.length);",
    "  for (let i = a.length - 1; i >= 0; i--) {",
    "    const v = a[i]!;",
    "    output[count[v]! - 1] = v;",
    "    count[v]!--;",
    "  }",
    "  return output;",
    "}",
  ],
  py: [
    "def counting_sort(a):",
    "    count = [0] * (max(a) + 1)",
    "    for v in a:",
    "        count[v] += 1",
    "    for v in range(1, len(count)):",
    "        count[v] += count[v - 1]",
    "    output = [0] * len(a)",
    "    for v in reversed(a):",
    "        output[count[v] - 1] = v",
    "        count[v] -= 1",
    "    return output",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 6, 7, 10, 12, 13, 15],
  ts: [1, 3, 4, 5, 7, 8, 11, 13, 14, 16],
  py: [1, 2, 3, 4, 5, 6, 8, 9, 10, 11],
};

/** Equal values get letters, so it shows that they never change order: 3a stays before 3b. */
function names(a: number[]): string[] {
  return a.map((v, i) => {
    if (a.filter((w) => w === v).length === 1) return String(v);
    return `${v}${"abcdefgh"[a.slice(0, i).filter((w) => w === v).length]}`;
  });
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const a = parsed["values"] as number[];
  const n = a.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const name = names(a);
  const counts: number[] = Array<number>(Math.max(...a) + 1).fill(0);
  const output: Array<{ from: number; slot: number }> = [];

  const frame = (
    stage: string,
    readout: string,
    at: { i?: number; v?: number; slot?: number; counted?: number } = {},
  ): CountRowsScene => {
    const done = stage === "done";
    const placed = new Set(output.map((o) => o.from));
    const input = a.map((_, i) => ({
      text: name[i]!,
      state: (i === at.i
        ? "active"
        : done || placed.has(i) || i < (at.counted ?? 0)
          ? "visited"
          : "idle") as CellState,
    }));
    const row = counts.map((value, v) => ({
      value,
      state: (v === at.v
        ? "active"
        : stage === "add" && v === at.v! - 1
          ? "frontier"
          : "idle") as CellState,
    }));
    const out = output.map((o) => ({
      text: name[o.from]!,
      slot: o.slot,
      from: o.from,
      state: (done ? "found" : o.slot === at.slot ? "active" : "sorted") as CellState,
    }));
    const states: Record<number, CellState> = {};
    [...input, ...row, ...out].forEach((x, i) => (states[i] = x.state));
    return {
      kind: "scene",
      scene: "count-rows",
      stage,
      input,
      counts: row,
      output: out,
      read: at.i !== undefined && at.v !== undefined ? { from: at.i, to: at.v } : null,
      write: at.slot !== undefined && at.v !== undefined ? { from: at.v, to: at.slot } : null,
      carry: stage === "add" ? at.v! - 1 : null,
      readout: [readout],
      states,
    };
  };

  b.emit({
    frame: frame("setup", "count = how many of each"),
    codeLine: 2,
    narration: `Make one counter for every value from 0 to ${counts.length - 1}, all at zero.`,
    detail: name.some((t) => t.length > 1)
      ? "This sort never compares two values. It uses each value as an address. Equal values carry a letter here so you can check at the end that they kept their order."
      : "This sort never compares two values. It uses each value as an address.",
    phase: "setup",
    isMilestone: true,
  });
  a.forEach((v, i) => {
    counts[v]! += 1;
    b.bump("values counted");
    b.emit({
      frame: frame("count", "count = how many of each", { i, v, counted: i }),
      codeLine: 4,
      narration: `Read ${name[i]}: counter ${v} goes up to ${counts[v]}.`,
      phase: "count",
      isMilestone: i === n - 1,
    });
  });
  for (let v = 1; v < counts.length; v += 1) {
    const own = counts[v]!;
    counts[v]! += counts[v - 1]!;
    b.emit({
      frame: frame("add", "count = how many up to here", { v, counted: n }),
      codeLine: 6,
      narration: `Add the counter before it: ${counts[v - 1]} + ${own} = ${counts[v]}, so ${
        counts[v] === 1 ? "1 value is" : `${counts[v]} values are`
      } ${v} or smaller.`,
      ...(v === 1
        ? {
            detail:
              "A running total turns how many into where. If 5 values are 3 or smaller, the last 3 belongs in the fifth place, which has index 4.",
          }
        : {}),
      phase: "add",
      isMilestone: v === counts.length - 1,
    });
  }
  for (let i = n - 1; i >= 0; i -= 1) {
    const v = a[i]!;
    const slot = counts[v]! - 1;
    output.push({ from: i, slot });
    b.bump("values placed");
    b.emit({
      frame: frame("place", "place = count - 1", { i, v, slot }),
      codeLine: 8,
      narration: `Take ${name[i]} from the back: counter ${v} says ${counts[v]}, so it goes to index ${slot}.`,
      phase: "place",
      isMilestone: true,
    });
    counts[v] = slot;
    b.emit({
      frame: frame("lower", "place = count - 1", { v }),
      codeLine: 9,
      narration: a.slice(0, i).includes(v)
        ? `Lower counter ${v} to ${slot}, so the next ${v} goes one place earlier.`
        : `Lower counter ${v} to ${slot}. No other ${v} is left to place.`,
      ...(i === n - 1
        ? {
            detail:
              "Reading from the back while filling from the back keeps equal values in their original order. That is what makes the sort stable.",
          }
        : {}),
      phase: "lower",
    });
  }
  const sorted = [...output].sort((x, y) => x.slot - y.slot).map((o) => a[o.from]!);
  b.emit({
    frame: frame("done", `${count(n, "value")} placed`),
    codeLine: 10,
    narration: `Every value went straight to its place, without one comparison: ${sorted.join(", ")}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("counting-sort", showRow(a), `Sorted: ${showRow(sorted)}`);
}

export const countingSortModule: AlgorithmModule = {
  slug: "counting-sort",
  inputs: [
    {
      name: "values",
      label: "Values",
      kind: "numbers",
      default: "3, 1, 3, 0, 2, 1",
      help: `1 to ${MAX_VALUES} whole numbers from 0 to ${LARGEST}. Counting sort needs a small range.`,
      max: MAX_VALUES,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseRow(raw["values"] ?? "", { max: MAX_VALUES, low: 0, high: LARGEST });
    return list.ok ? { ok: true, parsed: { values: list.values } } : list;
  },
  run,
  presets: [
    { label: "Equal values keep their order", values: { values: "3, 1, 3, 0, 2, 1" } },
    { label: "Widest range", values: { values: "7, 0, 5, 2, 7, 1, 4, 5" } },
    { label: "Already sorted", values: { values: "0, 1, 2, 3, 4" } },
    { label: "All the same", values: { values: "2, 2, 2, 2" } },
    { label: "One value", values: { values: "4" } },
  ],
};

export default countingSortModule;
