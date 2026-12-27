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

const MAX_ITEMS = 20;

const PSEUDOCODE: string[] = [
  "function longestOnes(nums, k)",
  "  left <- 0; zeros <- 0; best <- 0",
  "  for right from 0 to length(nums) - 1",
  "    if nums[right] = 0: zeros <- zeros + 1",
  "    while zeros > k",
  "      if nums[left] = 0: zeros <- zeros - 1",
  "      left <- left + 1",
  "    best <- max(best, right - left + 1)",
  "  return best",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function longestOnes(nums, k) {",
    "  let left = 0, zeros = 0, best = 0;",
    "  for (let right = 0; right < nums.length; right++) {",
    "    if (nums[right] === 0) zeros++;",
    "    while (zeros > k) {",
    "      if (nums[left] === 0) zeros--;",
    "      left++;",
    "    }",
    "    best = Math.max(best, right - left + 1);",
    "  }",
    "  return best;",
    "}",
  ],
  ts: [
    "function longestOnes(nums: number[], k: number): number {",
    "  let left = 0, zeros = 0, best = 0;",
    "  for (let right = 0; right < nums.length; right++) {",
    "    if (nums[right] === 0) zeros++;",
    "    while (zeros > k) {",
    "      if (nums[left] === 0) zeros--;",
    "      left++;",
    "    }",
    "    best = Math.max(best, right - left + 1);",
    "  }",
    "  return best;",
    "}",
  ],
  py: [
    "def longest_ones(nums, k):",
    "    left = zeros = best = 0",
    "    for right in range(len(nums)):",
    "        if nums[right] == 0:",
    "            zeros += 1",
    "        while zeros > k:",
    "            if nums[left] == 0:",
    "                zeros -= 1",
    "            left += 1",
    "        best = max(best, right - left + 1)",
    "    return best",
  ],
};

/** Pseudocode line (by index) to the listing line that does it. */
const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 7, 9, 11],
  ts: [1, 2, 3, 4, 5, 6, 7, 9, 11],
  py: [1, 2, 3, 4, 6, 7, 9, 10, 11],
};

const cells = (n: number): string => `${n} cell${n === 1 ? "" : "s"}`;
const zerosWord = (n: number): string => `${n} zero${n === 1 ? "" : "s"}`;

interface Best {
  from: number;
  to: number;
}

interface Board {
  nums: number[];
  k: number;
  /** first cell still in the window; cells before it have been left behind */
  left: number;
  /** last cell that has entered the window; -1 before the first step */
  right: number;
  zeros: number;
  best: Best | null;
  /** last frame: the winning window is lit */
  done: boolean;
}

const bestLength = (best: Best | null): number => (best ? best.to - best.from + 1 : 0);

function frameFor(bd: Board): ArrayFrame {
  const { nums, left, right } = bd;
  const states: Record<number, CellState> = {};
  for (let i = 0; i < nums.length; i += 1) {
    if (bd.done) {
      states[i] = bd.best && i >= bd.best.from && i <= bd.best.to ? "found" : "visited";
    } else if (i < left) states[i] = "visited";
    else if (i > right) states[i] = "idle";
    else states[i] = nums[i] === 0 ? "frontier" : "active";
  }
  /* The window is over the allowance only on the zero R just added (or is still
     shrinking from it): that cell turns red until L makes the window legal, so the
     picture says "too many zeros" and not only the sentence. */
  if (!bd.done && bd.zeros > bd.k && right >= 0 && nums[right] === 0) states[right] = "compare";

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
      label: bd.done ? "longest window" : "best so far",
      tone: "warning",
    });
  }
  if (!bd.done && left <= right) {
    /* The view draws a range's caption just above its own rule, so on the lower of
       two rows it would sit on the upper row's rule. With a best bracket present
       the window is told apart by the L/R pointers under it instead. */
    ranges.push(bd.best ? { from: left, to: right } : { from: left, to: right, label: "window" });
  }

  return { kind: "array", values: [...nums], states, pointers, ranges, rangeRows: 2 };
}

function panel(bd: Board): AuxPanel[] {
  const best = {
    id: "best",
    item: bd.done ? "longest window" : "best so far",
    cost: String(bestLength(bd.best)),
  };
  // Same rows and total on the last frame as on every other (showing the winning
  // window), so the panel keeps its height and the drawing next to it does not jump.
  const view = bd.done && bd.best ? { from: bd.best.from, to: bd.best.to } : null;
  const length = view ? view.to - view.from + 1 : Math.max(0, bd.right - bd.left + 1);
  const zeros = view
    ? bd.nums.slice(view.from, view.to + 1).filter((v) => v === 0).length
    : bd.zeros;
  return [
    {
      kind: "cost",
      label: "Flip allowance",
      rows: [{ id: "length", item: "window length", cost: String(length) }, best],
      total: {
        label: "zeros in window",
        value: String(zeros),
        budget: String(bd.k),
        ok: zeros <= bd.k,
      },
    },
  ];
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const nums = parsed["values"] as number[];
  const k = parsed["k"] as number;
  const n = nums.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const bd: Board = { nums, k, left: 0, right: -1, zeros: 0, best: null, done: false };

  b.emit({
    frame: frameFor(bd),
    aux: panel(bd),
    codeLine: 2,
    narration: `We want the longest run of 1s if up to ${zerosWord(k)} may be flipped to 1, so we grow a window, between pointers L and R, that may hold at most ${zerosWord(k)}.`,
    detail:
      "Flipping every zero inside a window makes it all 1s, so the answer is the longest window with at most k zeros. R adds one cell at a time and L only moves when the window has too many zeros, so every cell enters and leaves at most once: O(n).",
    phase: "setup",
    isMilestone: true,
  });

  for (let r = 0; r < n; r += 1) {
    const v = nums[r]!;
    bd.right = r;
    if (v === 0) bd.zeros += 1;
    b.bump("expansions");
    const length = r - bd.left + 1;
    const over = bd.zeros > k;
    let narration: string;
    if (v === 1) {
      narration = `R moves to cell ${r}, a 1, so the window grows to ${cells(length)} and still holds ${zerosWord(bd.zeros)}.`;
    } else if (!over) {
      narration = `R moves to cell ${r}, a 0, so it takes one of the flips: ${bd.zeros} of ${k} used.`;
    } else {
      narration = `R moves to cell ${r}, a 0, which makes ${zerosWord(bd.zeros)} when only ${k} ${k === 1 ? "is" : "are"} allowed, so L has to move.`;
    }
    b.emit({
      frame: frameFor(bd),
      aux: panel(bd),
      codeLine: v === 0 ? 4 : 3,
      narration,
      phase: "expand",
      isMilestone: over && v === 0 && bd.zeros === k + 1,
    });

    while (bd.zeros > k) {
      const l = bd.left;
      const leaving = nums[l]!;
      if (leaving === 0) bd.zeros -= 1;
      bd.left += 1;
      b.bump("shrinks");
      const legal = bd.zeros <= k;
      const size = Math.max(0, bd.right - bd.left + 1);
      let text: string;
      if (leaving === 1) {
        text = `L leaves cell ${l}, a 1, so the window shrinks to ${cells(size)} but still holds ${zerosWord(bd.zeros)}, more than the ${k} allowed.`;
      } else if (legal) {
        text = `L leaves cell ${l}, a 0, so the zeros drop to ${bd.zeros}, within the ${k} allowed, and the window is legal again.`;
      } else {
        text = `L leaves cell ${l}, a 0, so the zeros drop to ${bd.zeros}, but that is still more than the ${k} allowed.`;
      }
      b.emit({
        frame: frameFor(bd),
        aux: panel(bd),
        codeLine: leaving === 0 ? 6 : 7,
        narration: text,
        phase: "shrink",
      });
    }

    const size = bd.right - bd.left + 1;
    const before = bestLength(bd.best);
    b.bump("windows checked");
    let text: string;
    let improved = false;
    if (size === 0) {
      text = "The window is empty, so there is nothing to record.";
    } else if (size > before) {
      improved = true;
      bd.best = { from: bd.left, to: bd.right };
      text =
        before === 0
          ? `The window is ${cells(size)} long and nothing is recorded yet, so it becomes the best.`
          : `The window is ${cells(size)} long, longer than the best of ${before}, so it becomes the new best.`;
    } else {
      text = `The window is ${cells(size)} long, no longer than the best of ${before}, so we keep that one.`;
    }
    b.emit({
      frame: frameFor(bd),
      aux: panel(bd),
      codeLine: 8,
      narration: text,
      phase: "record",
      isMilestone: improved,
    });
  }

  bd.done = true;
  const answer = bestLength(bd.best);
  b.emit({
    frame: frameFor(bd),
    aux: panel(bd),
    codeLine: 9,
    narration: bd.best
      ? `R has reached the end. The longest window is cells ${bd.best.from} to ${bd.best.to}, ${cells(answer)}, so the answer is ${answer}.`
      : "R has reached the end and no cell could be kept in a window, so the answer is 0.",
    phase: "done",
    isMilestone: true,
  });

  return b.finish(
    "max-consecutive-ones-iii",
    `[${nums.join(", ")}], k = ${k}`,
    `Longest run = ${answer}`,
  );
}

export const maxConsecutiveOnesIIIModule: AlgorithmModule = {
  slug: "max-consecutive-ones-iii",
  inputs: [
    {
      name: "values",
      label: "Binary array",
      kind: "numbers",
      default: "1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0",
      help: `Up to ${MAX_ITEMS} values, each 0 or 1.`,
      max: MAX_ITEMS,
    },
    {
      name: "k",
      label: "k (zeros you may flip)",
      kind: "number",
      default: 2,
      min: 0,
      max: MAX_ITEMS,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const parsed = parseNumberList(raw["values"] ?? "");
    if (!parsed.ok) return { ok: false, error: parsed.error };
    if (parsed.values.length > MAX_ITEMS) {
      return { ok: false, error: `Use at most ${MAX_ITEMS} values so every step stays readable.` };
    }
    if (!parsed.values.every((v) => v === 0 || v === 1)) {
      return { ok: false, error: "Use only 0s and 1s, like 1, 0, 1, 1." };
    }
    const kText = (raw["k"] ?? "").trim();
    if (kText === "")
      return { ok: false, error: "Enter k, how many zeros may be flipped (0 or more)." };
    const k = Number(kText);
    if (!Number.isInteger(k) || k < 0) {
      return { ok: false, error: "k must be a whole number, 0 or more." };
    }
    if (k > parsed.values.length) {
      return {
        ok: false,
        error: `k is ${k} but there are only ${parsed.values.length} values; use ${parsed.values.length} or less.`,
      };
    }
    return { ok: true, parsed: { values: parsed.values, k } };
  },
  run,
  cost: { time: "O(n)", space: "O(1)" },
  presets: [
    { label: "Textbook (k = 2)", values: { values: "1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0", k: "2" } },
    {
      label: "Longer example (k = 3)",
      values: { values: "0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1", k: "3" },
    },
    { label: "No flips (k = 0)", values: { values: "1, 1, 0, 1, 1, 1, 0, 1", k: "0" } },
    { label: "Everything flips (k = n)", values: { values: "0, 1, 0, 0, 1", k: "5" } },
    { label: "All zeros, no flips (k = 0)", values: { values: "0, 0, 0", k: "0" } },
  ],
};

export default maxConsecutiveOnesIIIModule;
