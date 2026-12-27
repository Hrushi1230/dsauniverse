import { count, parseRow, showRow } from "@/engine/algorithms/rowInput";
import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  BarSwapScene,
  ValidationResult,
} from "@/engine/types";

const PSEUDOCODE: string[] = [
  "function countSwaps(nums)",
  "  swaps <- 0",
  "  for each pass i from 0 to n - 2",
  "    for j from 0 to n - 2 - i",
  "      if nums[j] > nums[j + 1]",
  "        swap them; swaps <- swaps + 1",
  "  return swaps",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function countSwaps(nums) {",
    "  const n = nums.length;",
    "  let swaps = 0;",
    "  for (let i = 0; i < n - 1; i++) {",
    "    for (let j = 0; j < n - 1 - i; j++) {",
    "      if (nums[j] > nums[j + 1]) {",
    "        const left = nums[j];",
    "        nums[j] = nums[j + 1];",
    "        nums[j + 1] = left;",
    "        swaps++;",
    "      }",
    "    }",
    "  }",
    "  return swaps;",
    "}",
  ],
  ts: [
    "function countSwaps(nums: number[]): number {",
    "  const n = nums.length;",
    "  let swaps = 0;",
    "  for (let i = 0; i < n - 1; i++) {",
    "    for (let j = 0; j < n - 1 - i; j++) {",
    "      if (nums[j]! > nums[j + 1]!) {",
    "        const left = nums[j]!;",
    "        nums[j] = nums[j + 1]!;",
    "        nums[j + 1] = left;",
    "        swaps++;",
    "      }",
    "    }",
    "  }",
    "  return swaps;",
    "}",
  ],
  py: [
    "def count_swaps(nums):",
    "    n = len(nums)",
    "    swaps = 0",
    "    for i in range(n - 1):",
    "        for j in range(n - 1 - i):",
    "            if nums[j] > nums[j + 1]:",
    "                left = nums[j]",
    "                nums[j] = nums[j + 1]",
    "                nums[j + 1] = left",
    "                swaps += 1",
    "    return swaps",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 3, 4, 5, 6, 10, 14],
  ts: [1, 3, 4, 5, 6, 10, 14],
  py: [1, 3, 4, 5, 6, 10, 11],
};

export const MAX_ITEMS = 7;

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const input = parsed["nums"] as number[];
  const n = input.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const row = input.map((value, i) => ({ id: `bar-${i}`, value }));
  const tally: Array<number | null> = Array.from({ length: Math.max(1, n - 1) }, () => null);
  let swaps = 0;
  /** bars from here on have reached their final place */
  let settled = n;

  const frame = (stage: string, pass: number | null, pair: number | null): BarSwapScene => {
    const bars = row.map((x, slot) => ({
      ...x,
      slot,
      state: (stage === "done"
        ? "found"
        : slot === pair || slot - 1 === pair
          ? stage === "swap"
            ? "frontier"
            : "active"
          : slot >= settled
            ? "sorted"
            : "idle") as CellState,
    }));
    const states: Record<number, CellState> = {};
    // the bars trade places in the picture, so they are keyed by who they are
    bars.forEach((x) => (states[Number(x.id.slice(4))] = x.state));
    tally.forEach((v, i) => {
      if (v !== null)
        states[n + i] = stage === "done" ? "found" : i === pass ? "active" : "visited";
    });
    return {
      kind: "scene",
      scene: "bar-swap",
      stage,
      bars,
      tally: [...tally],
      pass,
      readout: [`swaps ${swaps}`],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null, null),
    codeLine: 2,
    narration:
      n === 1
        ? "A single number has no neighbour to swap with, so the count stays 0."
        : `Sort ${count(n, "number")} by swapping neighbours that stand the wrong way round, and count every swap.`,
    detail:
      "Each pass walks from left to right and carries the largest number left to its final place. The next pass can stop one place earlier.",
    phase: "setup",
    isMilestone: true,
  });
  for (let i = 0; i < n - 1; i += 1) {
    tally[i] = 0;
    for (let j = 0; j < n - 1 - i; j += 1) {
      const [x, y] = [row[j]!, row[j + 1]!];
      const wrong = x.value > y.value;
      b.bump("comparisons");
      b.emit({
        frame: frame("compare", i, j),
        codeLine: 5,
        narration: wrong
          ? `Pass ${i + 1}: ${x.value} stands before the smaller ${y.value}, so they must swap.`
          : `Pass ${i + 1}: ${x.value} and ${y.value} are ${x.value === y.value ? "equal" : "in order"}, so leave them.`,
        phase: "compare",
      });
      if (!wrong) continue;
      [row[j], row[j + 1]] = [y, x];
      swaps += 1;
      tally[i]! += 1;
      b.bump("swaps");
      b.emit({
        frame: frame("swap", i, j),
        codeLine: 6,
        narration: `Swap ${x.value} and ${y.value}: ${count(tally[i]!, "swap")} in this pass, ${swaps} in total.`,
        phase: "swap",
        isMilestone: true,
      });
    }
    settled = n - 1 - i;
    const top = row[settled]!.value;
    b.emit({
      frame: frame("pass", i, null),
      codeLine: 3,
      narration: `Pass ${i + 1} is over with ${count(tally[i]!, "swap")}, and ${top} has reached its final place.`,
      ...(tally[i] === 0
        ? {
            detail:
              "A pass without a swap means everything is in order. Many versions stop here; going on costs time but adds no swaps.",
          }
        : {}),
      phase: "pass",
    });
  }
  const sum = tally.map((v) => v ?? 0);
  b.emit({
    frame: frame("done", null, null),
    codeLine: 7,
    narration:
      sum.length === 1
        ? `The list is sorted, so return ${swaps}.`
        : `The list is sorted: ${sum.join(" + ")} = ${swaps}, so return ${swaps}.`,
    ...(swaps > 0
      ? {
          detail:
            "Every swap puts exactly one pair the right way round and touches no other pair. So the count equals the number of pairs that were in the wrong order at the start.",
        }
      : {}),
    phase: "done",
    isMilestone: true,
  });
  return b.finish("bubble-sort-steps", showRow(input), `Swaps = ${swaps}`);
}

export const countSwapsModule: AlgorithmModule = {
  slug: "bubble-sort-steps",
  inputs: [
    {
      name: "nums",
      label: "Numbers",
      kind: "numbers",
      default: "4, 3, 2, 1",
      help: `Up to ${MAX_ITEMS} whole numbers from -99 to 999.`,
      max: MAX_ITEMS,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["nums"] ?? "", { max: MAX_ITEMS, low: -99, high: 999 });
    return row.ok ? { ok: true, parsed: { nums: row.values } } : row;
  },
  run,
  cost: { time: "O(n²)", space: "O(1)" },
  presets: [
    { label: "Reversed: most swaps", values: { nums: "4, 3, 2, 1" } },
    { label: "Mixed", values: { nums: "5, 1, 4, 2, 8" } },
    { label: "Already sorted", values: { nums: "1, 2, 3" } },
    { label: "Equal numbers", values: { nums: "2, 2, 1, 1" } },
  ],
};

export default countSwapsModule;
