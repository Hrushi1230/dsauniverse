import { count, parseRow, showRow } from "@/engine/algorithms/rowInput";
import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  ColumnsScene,
  ValidationResult,
} from "@/engine/types";

const PSEUDOCODE: string[] = [
  "function smallerNumbers(nums)",
  "  count <- a zero for every value",
  "  for each x in nums: count[x] <- count[x] + 1",
  "  below[0] <- 0",
  "  for v from 1 to the largest value",
  "    below[v] <- below[v - 1] + count[v - 1]",
  "  for each x in nums: the answer is below[x]",
  "  return the answers",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function smallerNumbers(nums) {",
    "  const count = new Array(101).fill(0);",
    "  for (const x of nums) count[x]++;",
    "  const below = [0];",
    "  for (let v = 1; v <= 100; v++) {",
    "    below[v] = below[v - 1] + count[v - 1];",
    "  }",
    "  const answer = nums.map((x) => below[x]);",
    "  return answer;",
    "}",
  ],
  ts: [
    "function smallerNumbers(nums: number[]): number[] {",
    "  const count: number[] = new Array(101).fill(0);",
    "  for (const x of nums) count[x]!++;",
    "  const below: number[] = [0];",
    "  for (let v = 1; v <= 100; v++) {",
    "    below[v] = below[v - 1]! + count[v - 1]!;",
    "  }",
    "  const answer = nums.map((x) => below[x]!);",
    "  return answer;",
    "}",
  ],
  py: [
    "def smaller_numbers(nums):",
    "    count = [0] * 101",
    "    for x in nums:",
    "        count[x] += 1",
    "    below = [0] * 101",
    "    for v in range(1, 101):",
    "        below[v] = below[v - 1] + count[v - 1]",
    "    answer = [below[x] for x in nums]",
    "    return answer",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 8, 9],
  ts: [1, 2, 3, 4, 5, 6, 8, 9],
  py: [1, 2, 4, 5, 6, 7, 8, 9],
};

const MAX_ITEMS = 8;
const LARGEST = 9;

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const nums = parsed["nums"] as number[];
  const n = nums.length;
  const columns = Math.max(...nums) + 1;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const heights: number[] = Array.from({ length: columns }, () => 0);
  const blocks: Array<{ from: number; column: number; level: number }> = [];
  const below: number[] = [];
  const answers: number[] = [];
  const peak = Math.max(...nums.map((v) => nums.filter((w) => w === v).length));

  interface Lit {
    num?: number;
    /** blocks in these columns are the smaller ones */
    smaller?: (column: number) => boolean;
    block?: number;
    total?: number;
    /** the total that is added to */
    before?: number;
  }
  const frame = (stage: string, readout: string, lit: Lit = {}): ColumnsScene => {
    const done = stage === "done";
    const input = nums.map((value, i) => ({
      value,
      state: (i === lit.num
        ? "active"
        : i < (stage === "count" || stage === "setup" ? blocks.length : answers.length)
          ? "visited"
          : "idle") as CellState,
    }));
    const drawn = blocks.map((x) => ({
      ...x,
      state: (x.from === lit.block
        ? "active"
        : lit.smaller?.(x.column)
          ? "frontier"
          : "visited") as CellState,
    }));
    const totals = heights.map((_, v) =>
      v < below.length
        ? {
            value: below[v]!,
            state: (v === lit.total
              ? "active"
              : v === lit.before
                ? "frontier"
                : "visited") as CellState,
          }
        : null,
    );
    const replies = nums.map((_, i) =>
      i < answers.length
        ? {
            value: answers[i]!,
            state: (done ? "found" : i === lit.num ? "active" : "visited") as CellState,
          }
        : null,
    );
    const states: Record<number, CellState> = {};
    [...input, ...replies, ...drawn, ...totals].forEach((x, i) => {
      if (x) states[i] = x.state;
    });
    return {
      kind: "scene",
      scene: "columns",
      stage,
      input,
      answers: replies,
      columns,
      peak,
      blocks: drawn,
      below: totals,
      readout: [readout],
      states,
    };
  };

  b.emit({
    frame: frame("setup", count(n, "number")),
    codeLine: 2,
    narration: `Give every value from 0 to ${columns - 1} its own column.`,
    detail:
      "Comparing each number with all others takes n × n looks. Sorting the numbers into columns takes one look each.",
    phase: "setup",
    isMilestone: true,
  });
  nums.forEach((x, i) => {
    blocks.push({ from: i, column: x, level: heights[x]! });
    heights[x]! += 1;
    b.bump("numbers counted");
    b.emit({
      frame: frame("count", `count[${x}] = ${heights[x]}`, { num: i, block: i }),
      codeLine: 3,
      narration: `Drop ${x} into column ${x}. That column now holds ${count(heights[x]!, "block")}.`,
      phase: "count",
      isMilestone: i === n - 1,
    });
  });
  below.push(0);
  b.emit({
    frame: frame("zero", "below[0] = 0", { total: 0 }),
    codeLine: 4,
    narration: "Nothing stands left of column 0, so 0 numbers are smaller than 0.",
    phase: "zero",
    isMilestone: true,
  });
  for (let v = 1; v < columns; v += 1) {
    const [before, more] = [below[v - 1]!, heights[v - 1]!];
    below.push(before + more);
    b.emit({
      frame: frame("total", `below[${v}] = ${before} + ${more}`, {
        total: v,
        before: v - 1,
        smaller: (c) => c === v - 1,
      }),
      codeLine: 6,
      narration: `Smaller than ${v}: the ${before} from before plus ${count(more, "block")} in column ${v - 1} make ${before + more}.`,
      ...(v === 1
        ? {
            detail:
              "A number smaller than v is either smaller than v - 1, which is already counted, or equal to v - 1.",
          }
        : {}),
      phase: "total",
      isMilestone: v === columns - 1,
    });
  }
  nums.forEach((x, i) => {
    answers.push(below[x]!);
    b.bump("answers read");
    b.emit({
      frame: frame("answer", `below[${x}] = ${below[x]}`, {
        num: i,
        total: x,
        smaller: (c) => c < x,
      }),
      codeLine: 7,
      narration: `For ${x}, read the total under column ${x}: ${count(below[x]!, "number is", "numbers are")} smaller.`,
      phase: "answer",
      isMilestone: i === 0,
    });
  });
  b.emit({
    frame: frame("done", "finished"),
    codeLine: 8,
    narration: `Every number has its answer, so return ${answers.join(", ")}.`,
    detail:
      "Counting sort uses the same totals: the smaller numbers fill the places in front, so the total is also where a value starts in the sorted array.",
    phase: "done",
    isMilestone: true,
  });
  return b.finish("count-smaller-numbers", showRow(nums), `Smaller: ${showRow(answers)}`);
}

export const smallerNumbersModule: AlgorithmModule = {
  slug: "count-smaller-numbers",
  inputs: [
    {
      name: "nums",
      label: "Numbers",
      kind: "numbers",
      default: "6, 2, 4, 2, 3",
      help: `Up to ${MAX_ITEMS} whole numbers from 0 to ${LARGEST}, so every value gets a column.`,
      max: MAX_ITEMS,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["nums"] ?? "", { max: MAX_ITEMS, low: 0, high: LARGEST });
    return row.ok ? { ok: true, parsed: { nums: row.values } } : row;
  },
  run,
  cost: { time: "O(n + range)", space: "O(range)" },
  presets: [
    { label: "Mixed", values: { nums: "6, 2, 4, 2, 3" } },
    { label: "All equal", values: { nums: "7, 7, 7" } },
    { label: "All different", values: { nums: "3, 0, 4, 1, 2" } },
    { label: "Wide gap", values: { nums: "9, 0, 9, 1" } },
    { label: "One number", values: { nums: "3" } },
  ],
};

export default smallerNumbersModule;
