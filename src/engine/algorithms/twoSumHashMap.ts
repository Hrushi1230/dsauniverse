import { StepBuilder } from "@/engine/builder";
import { parseRow, showRow } from "@/engine/algorithms/rowInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  LedgerScene,
  ValidationResult,
} from "@/engine/types";

export const MAX_ITEMS = 7;

const PSEUDOCODE: string[] = [
  "function twoSum(nums, target)",
  "  seen <- empty map (value -> index)",
  "  for i from 0 to n - 1",
  "    need <- target - nums[i]",
  "    if need is in seen, return [seen[need], i]",
  "    seen[nums[i]] <- i",
  "  return an empty list",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function twoSum(nums, target) {",
    "  const seen = new Map();",
    "  for (let i = 0; i < nums.length; i++) {",
    "    const need = target - nums[i];",
    "    if (seen.has(need))",
    "      return [seen.get(need), i];",
    "    seen.set(nums[i], i);",
    "  }",
    "  return [];",
    "}",
  ],
  ts: [
    "function twoSum(nums: number[], target: number) {",
    "  const seen = new Map<number, number>();",
    "  for (const [i, x] of nums.entries()) {",
    "    const need = target - x;",
    "    if (seen.has(need))",
    "      return [seen.get(need)!, i];",
    "    seen.set(x, i);",
    "  }",
    "  return [];",
    "}",
  ],
  py: [
    "def two_sum(nums, target):",
    "    seen = {}",
    "    for i, x in enumerate(nums):",
    "        need = target - x",
    "        if need in seen:",
    "            return [seen[need], i]",
    "        seen[x] = i",
    "    return []",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 7, 9],
  ts: [1, 2, 3, 4, 5, 7, 9],
  py: [1, 2, 3, 4, 5, 7, 8],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const nums = parsed["nums"] as number[];
  const target = parsed["target"] as number;
  const n = nums.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const rows: Array<{ value: number; at: number }> = [];

  const frame = (
    stage: string,
    i: number | null,
    need: LedgerScene["need"],
    sum: string,
  ): LedgerScene => {
    const pair = need && need.hit !== null && i !== null ? [rows[need.hit]!.at, i] : null;
    const states: Record<number, CellState> = {};
    for (let k = 0; k < n; k += 1) {
      if (pair?.includes(k)) states[k] = "found";
      else if (k === i) states[k] = "active";
      else
        states[k] =
          i === null ? (stage === "done" ? "visited" : "idle") : k < i ? "visited" : "idle";
    }
    // the needed value has its own colour beside the ledger, and the legend must explain it
    if (need && need.hit === null) states[n] = "frontier";
    return {
      kind: "scene",
      scene: "ledger",
      stage,
      nums,
      current: i,
      rows: rows.map((r) => ({ ...r })),
      capacity: new Set(nums).size,
      need,
      readout: [`target ${target}`, ...(sum === "" ? [] : [sum])],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null, null, ""),
    codeLine: 2,
    narration: "Keep a ledger of the values already seen, each with its index.",
    detail:
      "Instead of trying every pair, ask one question per value: has the partner I need been here before? A hash map answers that in constant time.",
    phase: "setup",
    isMilestone: true,
  });
  let answer: [number, number] | null = null;
  for (let i = 0; i < n && !answer; i += 1) {
    const x = nums[i]!;
    const need = target - x + 0;
    const sum = `${target} - ${x < 0 ? `(${x})` : x} = ${need}`;
    b.emit({
      frame: frame("need", i, { value: need, hit: null, checked: false }, sum),
      codeLine: 4,
      narration: `${x} at index ${i} needs a partner of ${need} to reach ${target}.`,
      phase: "need",
    });
    const hit = rows.findIndex((r) => r.value === need);
    b.bump("look-ups");
    if (hit >= 0) {
      answer = [rows[hit]!.at, i];
      b.emit({
        frame: frame("hit", i, { value: need, hit, checked: true }, sum),
        codeLine: 5,
        narration: `${need} is in the ledger at index ${answer[0]}: return [${answer[0]}, ${i}].`,
        phase: "hit",
        isMilestone: true,
      });
      break;
    }
    b.emit({
      frame: frame("miss", i, { value: need, hit: null, checked: true }, sum),
      codeLine: 5,
      narration:
        rows.length === 0
          ? `The ledger is still empty, so ${need} is not there.`
          : `${need} is not in the ledger, so ${x} has no partner yet.`,
      phase: "miss",
    });
    const old = rows.find((r) => r.value === x);
    const before = old?.at;
    if (old) old.at = i;
    else rows.push({ value: x, at: i });
    b.bump("values stored");
    b.emit({
      frame: frame("store", i, null, ""),
      codeLine: 6,
      narration:
        before === undefined
          ? `Write ${x} with index ${i} into the ledger for the values that follow.`
          : `${x} is already written with index ${before}, so update it to index ${i}.`,
      ...(i === 0
        ? {
            detail:
              "Look first, store second. Storing first could pair a value with itself, for example 3 with 3 when the target is 6.",
          }
        : {}),
      phase: "store",
      isMilestone: true,
    });
  }
  if (!answer) {
    b.emit({
      frame: frame("done", null, null, "no pair"),
      codeLine: 7,
      narration: `Every value has been checked and no two of them add up to ${target}: return an empty list.`,
      phase: "done",
      isMilestone: true,
    });
  }
  return b.finish(
    "two-sum-hash-map",
    `${showRow(nums)}, target ${target}`,
    answer ? `Indices ${showRow(answer)}` : "No pair",
  );
}

export const twoSumHashMapModule: AlgorithmModule = {
  slug: "two-sum-hash-map",
  inputs: [
    {
      name: "nums",
      label: "Numbers",
      kind: "numbers",
      default: "8, 3, 11, 5, 6",
      help: `2 to ${MAX_ITEMS} whole numbers from -99 to 99.`,
      max: MAX_ITEMS,
    },
    { name: "target", label: "Target", kind: "number", default: 9, min: -198, max: 198 },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["nums"] ?? "", { max: MAX_ITEMS });
    if (!row.ok) return row;
    if (row.values.length < 2) return { ok: false, error: "Use at least two numbers." };
    const text = (raw["target"] ?? "").trim();
    const target = Number(text);
    if (text === "" || !Number.isInteger(target) || Math.abs(target) > 198)
      return { ok: false, error: "The target must be a whole number from -198 to 198." };
    return { ok: true, parsed: { nums: row.values, target: target + 0 } };
  },
  run,
  cost: { time: "O(n)", space: "O(n)" },
  presets: [
    { label: "Partner comes later", values: { nums: "8, 3, 11, 5, 6", target: "9" } },
    { label: "First two", values: { nums: "2, 7, 11, 15", target: "9" } },
    { label: "Not with itself", values: { nums: "3, 2, 4", target: "6" } },
    { label: "Equal values", values: { nums: "5, 3, 3", target: "6" } },
    { label: "No pair", values: { nums: "1, 2, 3", target: "50" } },
  ],
};

export default twoSumHashMapModule;
