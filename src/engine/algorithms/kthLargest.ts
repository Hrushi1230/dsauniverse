import { StepBuilder } from "@/engine/builder";
import { parseNumberList } from "@/engine/algorithms/binarySearch";
import type {
  AlgorithmModule,
  AlgorithmRun,
  ArrayFrame,
  CellState,
  CodeLineMap,
  ValidationResult,
} from "@/engine/types";

const MAX_ITEMS = 16;

const PSEUDOCODE: string[] = [
  "function findKthLargest(nums, k)",
  "  target <- length(nums) - k",
  "  lo <- 0; hi <- length(nums) - 1",
  "  while lo <= hi",
  "    p <- partition(nums, lo, hi)",
  "    if p = target: return nums[p]",
  "    if p < target: lo <- p + 1",
  "    else: hi <- p - 1",
  "function partition(nums, lo, hi)",
  "  pivot <- nums[hi]; i <- lo",
  "  for j from lo to hi - 1",
  "    if nums[j] < pivot: swap nums[i], nums[j]; i <- i + 1",
  "  swap nums[i], nums[hi]",
  "  return i",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function findKthLargest(nums, k) {",
    "  const target = nums.length - k;",
    "  let lo = 0, hi = nums.length - 1;",
    "  while (lo <= hi) {",
    "    const p = partition(nums, lo, hi);",
    "    if (p === target) return nums[p];",
    "    if (p < target) lo = p + 1;",
    "    else hi = p - 1;",
    "  }",
    "}",
    "function partition(nums, lo, hi) {",
    "  const pivot = nums[hi];",
    "  let i = lo;",
    "  for (let j = lo; j < hi; j++) {",
    "    if (nums[j] < pivot) {",
    "      [nums[i], nums[j]] = [nums[j], nums[i]];",
    "      i++;",
    "    }",
    "  }",
    "  [nums[i], nums[hi]] = [nums[hi], nums[i]];",
    "  return i;",
    "}",
  ],
  ts: [
    "function findKthLargest(nums: number[], k: number): number {",
    "  const target = nums.length - k;",
    "  let lo = 0, hi = nums.length - 1;",
    "  while (lo <= hi) {",
    "    const p = partition(nums, lo, hi);",
    "    if (p === target) return nums[p];",
    "    if (p < target) lo = p + 1;",
    "    else hi = p - 1;",
    "  }",
    "  return -1;",
    "}",
    "function partition(nums: number[], lo: number, hi: number): number {",
    "  const pivot = nums[hi];",
    "  let i = lo;",
    "  for (let j = lo; j < hi; j++) {",
    "    if (nums[j] < pivot) {",
    "      [nums[i], nums[j]] = [nums[j], nums[i]];",
    "      i++;",
    "    }",
    "  }",
    "  [nums[i], nums[hi]] = [nums[hi], nums[i]];",
    "  return i;",
    "}",
  ],
  py: [
    "def find_kth_largest(nums, k):",
    "    target = len(nums) - k",
    "    lo, hi = 0, len(nums) - 1",
    "    while lo <= hi:",
    "        p = partition(nums, lo, hi)",
    "        if p == target:",
    "            return nums[p]",
    "        if p < target:",
    "            lo = p + 1",
    "        else:",
    "            hi = p - 1",
    "",
    "def partition(nums, lo, hi):",
    "    pivot = nums[hi]",
    "    i = lo",
    "    for j in range(lo, hi):",
    "        if nums[j] < pivot:",
    "            nums[i], nums[j] = nums[j], nums[i]",
    "            i += 1",
    "    nums[i], nums[hi] = nums[hi], nums[i]",
    "    return i",
  ],
};

/** Pseudocode line (by index) to the listing line that does it. */
const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 14, 15, 20, 21],
  ts: [1, 2, 3, 4, 5, 6, 7, 8, 12, 13, 15, 16, 21, 22],
  py: [1, 2, 3, 4, 5, 6, 8, 10, 13, 14, 16, 17, 20, 21],
};

const plural = (n: number, w: string): string => `${n} ${w}${n === 1 ? "" : "s"}`;

interface Marks {
  pivot?: number;
  i?: number;
  j?: number;
  swap?: [number, number];
  found?: number;
}

interface Search {
  lo: number;
  hi: number;
  /** pivots already in their final sorted slot */
  placed: Set<number>;
  target: number;
  k: number;
}

function frameFor(values: number[], s: Search, marks: Marks | null): ArrayFrame {
  const states: Record<number, CellState> = {};
  for (let c = 0; c < values.length; c += 1) {
    states[c] = c < s.lo || c > s.hi ? "excluded" : "idle";
    if (s.placed.has(c)) states[c] = "sorted";
  }
  if (marks?.j !== undefined) states[marks.j] = "compare";
  if (marks?.pivot !== undefined) states[marks.pivot] = "active";
  if (marks?.found !== undefined) states[marks.found] = "found";

  const pointers: ArrayFrame["pointers"] = [];
  if (marks?.pivot !== undefined) {
    pointers.push({ name: "pivot", index: marks.pivot, color: "warning" });
  }
  if (marks?.i !== undefined) pointers.push({ name: "i", index: marks.i, color: "accent" });
  if (marks?.j !== undefined) pointers.push({ name: "j", index: marks.j });
  pointers.push({
    name: "target",
    index: s.target,
    color: "error",
    note: `${values.length} - ${s.k} = ${s.target}`,
  });

  const frame: ArrayFrame = {
    kind: "array",
    values: [...values],
    states,
    pointers,
    pointerNotes: true,
    ranges: [
      {
        from: s.lo,
        to: s.hi,
        label: `answer is in here · ${plural(s.hi - s.lo + 1, "cell")}`,
        tone: "tint",
      },
    ],
  };
  if (marks?.swap) frame.swapPair = marks.swap;
  return frame;
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const original = parsed["values"] as number[];
  const k = parsed["k"] as number;
  const values = [...original];
  const n = values.length;
  const target = n - k;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const s: Search = { lo: 0, hi: n - 1, placed: new Set<number>(), target, k };

  b.emit({
    frame: frameFor(values, s, null),
    codeLine: 2,
    narration: `The ${k}${ordinal(k)} largest of ${n} values is the one that would sit at slot ${target} if the list were sorted, so that is the slot we hunt for.`,
    detail:
      "Sorting everything costs O(n log n). Quickselect only follows the side that can hold the target slot, so on average it does O(n) work.",
    phase: "setup",
    isMilestone: true,
  });

  let answer = values[0]!;
  while (s.lo <= s.hi) {
    if (s.lo === s.hi) {
      // Only one cell is left, and the target slot is always inside the window.
      answer = values[s.lo]!;
      s.placed.add(s.lo);
      b.emit({
        frame: frameFor(values, s, { found: s.lo }),
        codeLine: 6,
        narration: `Only slot ${s.lo} is left and it is the target slot, so ${answer} is the ${k}${ordinal(k)} largest.`,
        phase: "found",
        isMilestone: true,
      });
      break;
    }

    const { lo, hi } = s;
    const pivot = values[hi]!;
    b.bump("partitions");
    b.emit({
      frame: frameFor(values, s, { pivot: hi }),
      codeLine: 10,
      narration: `We take the last value, ${pivot}, as the pivot for slots ${lo} to ${hi}.`,
      phase: "choose-pivot",
      isMilestone: true,
    });

    let i = lo;
    for (let j = lo; j < hi; j += 1) {
      b.bump("comparisons");
      b.emit({
        frame: frameFor(values, s, { pivot: hi, i, j }),
        codeLine: 12,
        narration: `Is ${values[j]!} smaller than the pivot ${pivot}?`,
        phase: "partition",
      });
      if (values[j]! < pivot) {
        if (i !== j) {
          b.bump("swaps");
          b.emit({
            frame: frameFor(values, s, { pivot: hi, i, j, swap: [i, j] }),
            codeLine: 12,
            narration: `${values[j]!} is smaller, so it swaps to the front of the small side.`,
            phase: "partition",
          });
          const tmp = values[i]!;
          values[i] = values[j]!;
          values[j] = tmp;
        }
        i += 1;
      }
    }

    b.bump("swaps");
    b.emit({
      frame: frameFor(values, s, { pivot: hi, i, swap: [i, hi] }),
      codeLine: 13,
      narration: `The pivot ${pivot} swaps into slot ${i}, the boundary between the smaller values and the rest.`,
      phase: "partition",
    });
    const tmp = values[i]!;
    values[i] = values[hi]!;
    values[hi] = tmp;
    const p = i;
    s.placed.add(p);

    if (p === target) {
      answer = values[p]!;
      b.emit({
        frame: frameFor(values, s, { found: p }),
        codeLine: 6,
        narration: `${pivot} landed in slot ${p}, which is exactly the target slot, so ${pivot} is the ${k}${ordinal(k)} largest.`,
        detail:
          "Nothing else needed sorting: everything left of it is smaller, everything right is not.",
        phase: "found",
        isMilestone: true,
      });
      break;
    }

    if (p < target) {
      s.lo = p + 1;
      b.emit({
        frame: frameFor(values, s, null),
        codeLine: 7,
        narration: `${pivot} landed in slot ${p}, left of the target slot ${target}. Slots ${lo} to ${p} cannot hold the answer, so we throw them away.`,
        phase: "discard",
        isMilestone: true,
      });
    } else {
      s.hi = p - 1;
      b.emit({
        frame: frameFor(values, s, null),
        codeLine: 8,
        narration: `${pivot} landed in slot ${p}, right of the target slot ${target}. Slots ${p} to ${hi} cannot hold the answer, so we throw them away.`,
        phase: "discard",
        isMilestone: true,
      });
    }
  }

  return b.finish(
    "kth-largest-element",
    `[${original.join(", ")}], k = ${k}`,
    `${k}${ordinal(k)} largest = ${answer}`,
  );
}

function ordinal(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return "th";
  return n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th";
}

export const kthLargestModule: AlgorithmModule = {
  slug: "kth-largest-element",
  inputs: [
    {
      name: "values",
      label: "Numbers",
      kind: "numbers",
      default: "3, 2, 1, 5, 6, 4",
      help: `Up to ${MAX_ITEMS} numbers. Repeats are fine: the kth largest counts them.`,
      max: MAX_ITEMS,
    },
    { name: "k", label: "k (1 = largest)", kind: "number", default: 2, min: 1, max: MAX_ITEMS },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const parsed = parseNumberList(raw["values"] ?? "");
    if (!parsed.ok) return { ok: false, error: parsed.error };
    if (parsed.values.length > MAX_ITEMS) {
      return { ok: false, error: `Use at most ${MAX_ITEMS} numbers so every step stays readable.` };
    }
    const k = Number((raw["k"] ?? "").trim());
    if (!Number.isInteger(k) || k < 1) {
      return { ok: false, error: "k must be a whole number, 1 or more." };
    }
    if (k > parsed.values.length) {
      return {
        ok: false,
        error: `k is ${k} but there are only ${parsed.values.length} numbers, so there is no ${k}${ordinal(k)} largest.`,
      };
    }
    return { ok: true, parsed: { values: parsed.values, k } };
  },
  run,
  presets: [
    { label: "Textbook (k = 2)", values: { values: "3, 2, 1, 5, 6, 4", k: "2" } },
    { label: "Repeats count (k = 4)", values: { values: "3, 2, 3, 1, 2, 4, 5, 5, 6", k: "4" } },
    { label: "The largest (k = 1)", values: { values: "7, 10, 4, 3, 20, 15", k: "1" } },
    { label: "The smallest (k = n)", values: { values: "7, 10, 4, 3, 20, 15", k: "6" } },
  ],
};

export default kthLargestModule;
