import { StepBuilder } from "@/engine/builder";
import { parseNumberList } from "@/engine/algorithms/binarySearch";
import type {
  AlgorithmModule,
  AlgorithmRun,
  ArrayFrame,
  AuxPanel,
  CellState,
  CodeLineMap,
  ValidationResult,
} from "@/engine/types";

const MAX_ITEMS = 16;
const MAX_VALUE = 99;
const MAX_TARGET = 9999;

const PSEUDOCODE: string[] = [
  "function minSubArrayLen(target, nums)",
  "  left <- 0; sum <- 0; best <- infinity",
  "  for right from 0 to length(nums) - 1",
  "    sum <- sum + nums[right]",
  "    while sum >= target",
  "      best <- min(best, right - left + 1)",
  "      sum <- sum - nums[left]; left <- left + 1",
  "  return 0 if best is infinity, else best",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function minSubArrayLen(target, nums) {",
    "  let left = 0, sum = 0, best = Infinity;",
    "  for (let right = 0; right < nums.length; right++) {",
    "    sum += nums[right];",
    "    while (sum >= target) {",
    "      best = Math.min(best, right - left + 1);",
    "      sum -= nums[left++];",
    "    }",
    "  }",
    "  return best === Infinity ? 0 : best;",
    "}",
  ],
  ts: [
    "function minSubArrayLen(target: number, nums: number[]): number {",
    "  let left = 0, sum = 0, best = Infinity;",
    "  for (let right = 0; right < nums.length; right++) {",
    "    sum += nums[right];",
    "    while (sum >= target) {",
    "      best = Math.min(best, right - left + 1);",
    "      sum -= nums[left++];",
    "    }",
    "  }",
    "  return best === Infinity ? 0 : best;",
    "}",
  ],
  py: [
    "def min_sub_array_len(target, nums):",
    '    left, total, best = 0, 0, float("inf")',
    "    for right in range(len(nums)):",
    "        total += nums[right]",
    "        while total >= target:",
    "            best = min(best, right - left + 1)",
    "            total -= nums[left]",
    "            left += 1",
    '    return 0 if best == float("inf") else best',
  ],
};

/** Pseudocode line (by index) to the listing line that does it. */
const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 7, 10],
  ts: [1, 2, 3, 4, 5, 6, 7, 10],
  py: [1, 2, 3, 4, 5, 6, 7, 9],
};

const cells = (n: number): string => `${n} cell${n === 1 ? "" : "s"}`;

interface Best {
  from: number;
  to: number;
}

interface Board {
  nums: number[];
  target: number;
  /** first cell still in the window; cells before it have been left behind */
  left: number;
  /** last cell that has entered the window; -1 before the first step */
  right: number;
  sum: number;
  best: Best | null;
  /** last frame: the shortest window is lit */
  done: boolean;
}

const bestLength = (best: Best | null): number => (best ? best.to - best.from + 1 : 0);

function frameFor(bd: Board): ArrayFrame {
  const { nums, left, right } = bd;
  const enough = bd.sum >= bd.target;
  const states: Record<number, CellState> = {};
  for (let i = 0; i < nums.length; i += 1) {
    if (bd.done) {
      // Only the shortest window is lit; everything else is plain. Painting the rest as
      // "left behind" claimed L had passed cells it never reached (and, when no window
      // reaches the target, claimed it for every cell).
      states[i] = bd.best && i >= bd.best.from && i <= bd.best.to ? "found" : "idle";
    } else if (i < left) states[i] = "visited";
    else if (i > right) states[i] = "idle";
    // the window's colour is the verdict: yellow once its sum reaches the target
    else states[i] = enough ? "frontier" : "active";
  }

  const pointers: ArrayFrame["pointers"] = [];
  if (!bd.done) {
    if (left < nums.length) pointers.push({ name: "L", index: left });
    if (right >= 0) pointers.push({ name: "R", index: right, color: "warning" });
  }

  const ranges: ArrayFrame["ranges"] = [];
  if (bd.best) {
    ranges.push({
      from: bd.best.from,
      to: bd.best.to,
      label: bd.done ? "shortest window" : "shortest so far",
      tone: "warning",
    });
  }
  if (!bd.done && left <= right) {
    /* Two brackets: the lower one's caption would sit on the upper one's rule, so
       the window is labelled only while it is the sole bracket (L and R mark it). */
    ranges.push(bd.best ? { from: left, to: right } : { from: left, to: right, label: "window" });
  }

  return { kind: "array", values: [...nums], states, pointers, ranges, rangeRows: 2 };
}

function panel(bd: Board): AuxPanel[] {
  // Same rows and total on the last frame as on every other (showing the winning
  // window), so the panel keeps its height and the drawing next to it does not jump.
  const view = bd.done && bd.best ? { from: bd.best.from, to: bd.best.to } : null;
  const length = view ? view.to - view.from + 1 : Math.max(0, bd.right - bd.left + 1);
  const sum = view
    ? bd.nums.slice(view.from, view.to + 1).reduce((a, c) => a + c, 0)
    : bd.done
      ? bd.nums.reduce((a, c) => a + c, 0)
      : bd.sum;
  const bestText = bd.best ? String(bestLength(bd.best)) : bd.done ? "0" : "none";
  const noWindow = bd.done && !bd.best;
  return [
    {
      kind: "cost",
      label: "Window sum",
      rows: [
        { id: "length", item: "window length", cost: noWindow ? "none" : String(length) },
        { id: "best", item: bd.done ? "shortest window" : "shortest so far", cost: bestText },
      ],
      total: {
        // With no answer there is no window to describe: say what the number is.
        label: noWindow ? "all cells together" : "window sum",
        value: String(sum),
        budget: String(bd.target),
        budgetLabel: "target",
        ok: sum >= bd.target,
        // a sum still below the target is normal progress, not an error
        progress: true,
      },
    },
  ];
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const nums = parsed["values"] as number[];
  const target = parsed["target"] as number;
  const n = nums.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const bd: Board = { nums, target, left: 0, right: -1, sum: 0, best: null, done: false };

  b.emit({
    frame: frameFor(bd),
    aux: panel(bd),
    codeLine: 2,
    narration: `We want the shortest run of cells whose sum is at least ${target}, so we grow a window, between pointers L and R, and shrink it from L while its sum stays enough.`,
    detail:
      "Every value is positive, so adding a cell can only raise the sum and removing one can only lower it. R adds one cell at a time; as soon as the sum reaches the target, L drops cells for as long as the sum stays enough, and each window seen on the way is a candidate. Every cell enters and leaves at most once: O(n).",
    phase: "setup",
    isMilestone: true,
  });

  for (let r = 0; r < n; r += 1) {
    const v = nums[r]!;
    bd.right = r;
    bd.sum += v;
    b.bump("expansions");
    const enough = bd.sum >= target;
    b.emit({
      frame: frameFor(bd),
      aux: panel(bd),
      codeLine: 4,
      narration: enough
        ? `R adds cell ${r}, which holds ${v}, so the window sum is ${bd.sum}, which reaches the target ${target}.`
        : `R adds cell ${r}, which holds ${v}, so the window sum is ${bd.sum}, still short of the target ${target}.`,
      phase: "expand",
      isMilestone: enough,
    });

    while (bd.sum >= target) {
      const size = bd.right - bd.left + 1;
      const before = bestLength(bd.best);
      b.bump("windows checked");
      let text: string;
      let improved = false;
      if (!bd.best) {
        improved = true;
        text = `The window is ${cells(size)} long with sum ${bd.sum}, enough, and nothing is recorded yet, so it becomes the shortest.`;
      } else if (size < before) {
        improved = true;
        text = `The window is ${cells(size)} long with sum ${bd.sum}, enough and shorter than the best of ${before}, so it becomes the new shortest.`;
      } else {
        text = `The window is ${cells(size)} long with sum ${bd.sum}, enough but no shorter than the best of ${before}, so we keep that one.`;
      }
      if (improved) bd.best = { from: bd.left, to: bd.right };
      b.emit({
        frame: frameFor(bd),
        aux: panel(bd),
        codeLine: 6,
        narration: text,
        phase: "record",
        isMilestone: improved,
      });

      const l = bd.left;
      const leaving = nums[l]!;
      bd.sum -= leaving;
      bd.left += 1;
      b.bump("shrinks");
      b.emit({
        frame: frameFor(bd),
        aux: panel(bd),
        codeLine: 7,
        narration:
          bd.sum >= target
            ? `L leaves cell ${l}, which holds ${leaving}, so the sum drops to ${bd.sum}, still at least the target ${target}.`
            : `L leaves cell ${l}, which holds ${leaving}, so the sum drops to ${bd.sum}, short of the target ${target} again.`,
        phase: "shrink",
      });
    }
  }

  bd.done = true;
  const answer = bestLength(bd.best);
  b.emit({
    frame: frameFor(bd),
    aux: panel(bd),
    codeLine: 8,
    narration: bd.best
      ? `R has reached the end. The shortest window with a sum of at least ${target} is cells ${bd.best.from} to ${bd.best.to}, ${cells(answer)}, so the answer is ${answer}.`
      : `R has reached the end and no window ever reached a sum of ${target}, so the answer is 0.`,
    phase: "done",
    isMilestone: true,
  });

  return b.finish(
    "minimum-size-subarray-sum",
    `[${nums.join(", ")}], target = ${target}`,
    `Shortest window = ${answer}`,
  );
}

export const minimumSizeSubarraySumModule: AlgorithmModule = {
  slug: "minimum-size-subarray-sum",
  inputs: [
    {
      name: "values",
      label: "Positive integers",
      kind: "numbers",
      default: "2, 3, 1, 2, 4, 3",
      help: `Up to ${MAX_ITEMS} whole numbers, each from 1 to ${MAX_VALUE}.`,
      max: MAX_ITEMS,
    },
    {
      name: "target",
      label: "Target sum",
      kind: "number",
      default: 7,
      min: 1,
      max: MAX_TARGET,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const parsed = parseNumberList(raw["values"] ?? "");
    if (!parsed.ok) return { ok: false, error: parsed.error };
    if (parsed.values.length > MAX_ITEMS) {
      return { ok: false, error: `Use at most ${MAX_ITEMS} values so every step stays readable.` };
    }
    if (!parsed.values.every((v) => Number.isInteger(v) && v >= 1 && v <= MAX_VALUE)) {
      return {
        ok: false,
        error: `Use only whole numbers from 1 to ${MAX_VALUE}, like 2, 3, 1, 2.`,
      };
    }
    const text = (raw["target"] ?? "").trim();
    if (text === "")
      return { ok: false, error: "Enter the target sum (a whole number, 1 or more)." };
    const target = Number(text);
    if (!Number.isInteger(target) || target < 1) {
      return { ok: false, error: "The target must be a whole number, 1 or more." };
    }
    if (target > MAX_TARGET) {
      return { ok: false, error: `Use a target of ${MAX_TARGET} or less.` };
    }
    return { ok: true, parsed: { values: parsed.values, target } };
  },
  run,
  cost: { time: "O(n)", space: "O(1)" },
  presets: [
    { label: "Textbook (target 7)", values: { values: "2, 3, 1, 2, 4, 3", target: "7" } },
    {
      label: "Shrinks several times (target 15)",
      values: { values: "5, 1, 3, 5, 10, 7, 4, 9, 2, 8", target: "15" },
    },
    {
      label: "Needs every cell (target 8)",
      values: { values: "1, 1, 1, 1, 1, 1, 1, 1", target: "8" },
    },
    { label: "One cell is enough (target 4)", values: { values: "1, 4, 4", target: "4" } },
    {
      label: "Never reached (target 11)",
      values: { values: "1, 1, 1, 1, 1, 1, 1, 1", target: "11" },
    },
  ],
};

export default minimumSizeSubarraySumModule;
