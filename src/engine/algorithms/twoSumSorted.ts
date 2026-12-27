import { StepBuilder } from "@/engine/builder";
import { parseNumberList } from "@/engine/algorithms/binarySearch";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  StripScene,
  ValidationResult,
} from "@/engine/types";

/** 10 numbers of up to three characters fit a 290 px phone canvas. */
export const MAX_NUMBERS = 10;
const LIMIT = 99;

const PSEUDOCODE: string[] = [
  "function twoSum(numbers, target)",
  "  lo <- first position; hi <- last position",
  "  while lo < hi",
  "    sum <- numbers[lo] + numbers[hi]",
  "    if sum = target",
  "      return positions of lo and hi, counted from 1",
  "    if sum < target",
  "      lo <- lo + 1",
  "    else",
  "      hi <- hi - 1",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function twoSum(numbers, target) {",
    "  let lo = 0, hi = numbers.length - 1;",
    "  while (lo < hi) {",
    "    const sum = numbers[lo] + numbers[hi];",
    "    if (sum === target) {",
    "      return [lo + 1, hi + 1];",
    "    }",
    "    if (sum < target) {",
    "      lo++;",
    "    } else {",
    "      hi--;",
    "    }",
    "  }",
    "}",
  ],
  ts: [
    "function twoSum(numbers: number[], target: number): number[] {",
    "  let lo = 0, hi = numbers.length - 1;",
    "  while (lo < hi) {",
    "    const sum = numbers[lo] + numbers[hi];",
    "    if (sum === target) {",
    "      return [lo + 1, hi + 1];",
    "    }",
    "    if (sum < target) {",
    "      lo++;",
    "    } else {",
    "      hi--;",
    "    }",
    "  }",
    "  return [];",
    "}",
  ],
  py: [
    "def two_sum(numbers, target):",
    "    lo, hi = 0, len(numbers) - 1",
    "    while lo < hi:",
    "        total = numbers[lo] + numbers[hi]",
    "        if total == target:",
    "            return [lo + 1, hi + 1]",
    "        if total < target:",
    "            lo += 1",
    "        else:",
    "            hi -= 1",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 8, 9, 10, 11],
  ts: [1, 2, 3, 4, 5, 6, 8, 9, 10, 11],
  py: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
};

const plus = (a: number, b: number): string => `${a} + ${b < 0 ? `(${b})` : b} = ${a + b}`;

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const numbers = parsed["numbers"] as number[];
  const target = parsed["target"] as number;
  const n = numbers.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  let lo = 0;
  let hi = n - 1;

  const frame = (stage: string): StripScene => {
    const sum = numbers[lo]! + numbers[hi]!;
    const weighing = stage === "sum" || stage === "done";
    const states: Record<number, CellState> = {};
    for (let i = 0; i < n; i += 1) {
      if (i < lo || i > hi) states[i] = "excluded";
      else if (i === lo || i === hi) states[i] = stage === "done" ? "found" : "active";
      else states[i] = "idle";
    }
    const verdict = sum === target ? "=" : sum < target ? "<" : ">";
    return {
      kind: "scene",
      scene: "strip",
      stage,
      noun: "Sorted numbers",
      cells: numbers.map(String),
      indexBase: 1,
      lanes: ["lo", "hi"],
      pointers: [
        { name: "lo", index: lo },
        { name: "hi", index: hi },
      ],
      lens: null,
      bridge: weighing ? { from: lo, to: hi, label: plus(numbers[lo]!, numbers[hi]!) } : null,
      arcs: [],
      tray: null,
      readout: [{ text: weighing ? `${sum} ${verdict} target ${target}` : `target ${target}` }],
      states,
    };
  };

  b.emit({
    frame: frame("setup"),
    codeLine: 2,
    narration: `Put lo on the smallest number, ${numbers[0]}, and hi on the largest, ${numbers[n - 1]}: we need a pair that adds up to ${target}.`,
    detail:
      "The numbers are sorted. So moving lo right can only keep the sum or make it bigger, and moving hi left can only keep it or make it smaller. That gives us control over the sum.",
    phase: "setup",
    isMilestone: true,
  });

  while (lo < hi) {
    const a = numbers[lo]!;
    const z = numbers[hi]!;
    const sum = a + z;
    b.bump("pairs tried");
    if (sum === target) {
      b.emit({
        frame: frame("sum"),
        codeLine: 4,
        narration: `${plus(a, z)}, exactly the target.`,
        phase: "sum",
      });
      b.emit({
        frame: frame("done"),
        codeLine: 6,
        narration: `The answer is positions ${lo + 1} and ${hi + 1}, counting from 1 as the question asks.`,
        phase: "done",
        isMilestone: true,
      });
      return b.finish(
        "two-sum",
        `[${numbers.join(", ")}], target ${target}`,
        `Positions [${lo + 1}, ${hi + 1}]`,
      );
    }
    const small = sum < target;
    b.emit({
      frame: frame("sum"),
      codeLine: 4,
      narration: `${plus(a, z)}, which is ${small ? "below" : "above"} the target ${target}.`,
      phase: "sum",
    });
    if (small) lo += 1;
    else hi -= 1;
    b.emit({
      frame: frame("move"),
      codeLine: small ? 8 : 10,
      narration: small
        ? `The sum must grow, so rule out ${a} and move lo right to ${numbers[lo]}.`
        : `The sum must shrink, so rule out ${z} and move hi left to ${numbers[hi]}.`,
      detail: small
        ? `${a} was paired with the largest number left, ${z}, and still fell short. No other partner left can help it, so it is safe to drop.`
        : `${z} was paired with the smallest number left, ${a}, and was still too much. No other partner left can help it, so it is safe to drop.`,
      phase: "move",
      isMilestone: true,
    });
  }
  // validate() guarantees a pair exists, and dropping a number never loses one
  throw new Error("two-sum: no pair adds up to the target");
}

export const twoSumSortedModule: AlgorithmModule = {
  slug: "two-sum",
  inputs: [
    {
      name: "numbers",
      label: "Sorted numbers",
      kind: "numbers",
      default: "2, 7, 11, 15",
      help: `2 to ${MAX_NUMBERS} whole numbers from -${LIMIT} to ${LIMIT}, smallest first.`,
      max: MAX_NUMBERS,
    },
    {
      name: "target",
      label: "Target sum",
      kind: "number",
      default: 9,
      min: -2 * LIMIT,
      max: 2 * LIMIT,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseNumberList(raw["numbers"] ?? "");
    if (!list.ok) return { ok: false, error: list.error };
    const { values } = list;
    if (values.length < 2 || values.length > MAX_NUMBERS) {
      return { ok: false, error: `Enter 2 to ${MAX_NUMBERS} numbers.` };
    }
    if (!values.every((v) => Number.isInteger(v) && Math.abs(v) <= LIMIT)) {
      return { ok: false, error: `Use whole numbers from -${LIMIT} to ${LIMIT}.` };
    }
    const drop = values.findIndex((v, i) => i > 0 && v < values[i - 1]!);
    if (drop !== -1) {
      return {
        ok: false,
        error: `The numbers must be sorted, but ${values[drop]} comes after ${values[drop - 1]}.`,
      };
    }
    const text = (raw["target"] ?? "").trim();
    const target = Number(text);
    if (text === "" || !Number.isInteger(target)) {
      return { ok: false, error: "Enter the target sum as a whole number." };
    }
    const possible = values.some((v, i) => values.indexOf(target - v, i + 1) !== -1);
    if (!possible) {
      return {
        ok: false,
        error: `No two of these numbers add up to ${target}. The question promises that a pair exists.`,
      };
    }
    return { ok: true, parsed: { numbers: values.map((v) => v + 0), target } };
  },
  run,
  presets: [
    { label: "Textbook", values: { numbers: "2, 7, 11, 15", target: "9" } },
    {
      label: "Both pointers move",
      values: { numbers: "1, 3, 4, 6, 9, 14, 20, 31", target: "15" },
    },
    { label: "Same number twice", values: { numbers: "1, 2, 3, 4, 4, 9, 56, 90", target: "8" } },
    { label: "Negative numbers", values: { numbers: "-20, -8, -3, 1, 5, 12", target: "-7" } },
    { label: "Smallest input", values: { numbers: "-1, 0", target: "-1" } },
  ],
};

export default twoSumSortedModule;
