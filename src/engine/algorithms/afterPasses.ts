import { count, parseRow, showRow } from "@/engine/algorithms/rowInput";
import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  PickBarsScene,
  ValidationResult,
} from "@/engine/types";

const PSEUDOCODE: string[] = [
  "function afterPasses(nums, k)",
  "  for each pass i from 0 to k - 1",
  "    best <- i",
  "    for j from i + 1 to n - 1",
  "      if nums[j] < nums[best], best <- j",
  "    swap nums[i] and nums[best]",
  "  return nums",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function afterPasses(nums, k) {",
    "  for (let i = 0; i < k; i++) {",
    "    let best = i;",
    "    for (let j = i + 1; j < nums.length; j++) {",
    "      if (nums[j] < nums[best]) best = j;",
    "    }",
    "    const smallest = nums[best];",
    "    nums[best] = nums[i];",
    "    nums[i] = smallest;",
    "  }",
    "  return nums;",
    "}",
  ],
  ts: [
    "function afterPasses(nums: number[], k: number): number[] {",
    "  for (let i = 0; i < k; i++) {",
    "    let best = i;",
    "    for (let j = i + 1; j < nums.length; j++) {",
    "      if (nums[j]! < nums[best]!) best = j;",
    "    }",
    "    const smallest = nums[best]!;",
    "    nums[best] = nums[i]!;",
    "    nums[i] = smallest;",
    "  }",
    "  return nums;",
    "}",
  ],
  py: [
    "def after_passes(nums, k):",
    "    for i in range(k):",
    "        best = i",
    "        for j in range(i + 1, len(nums)):",
    "            if nums[j] < nums[best]:",
    "                best = j",
    "        nums[i], nums[best] = nums[best], nums[i]",
    "    return nums",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 9, 11],
  ts: [1, 2, 3, 4, 5, 9, 11],
  py: [1, 2, 3, 4, 5, 7, 8],
};

const MAX_ITEMS = 7;

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const input = parsed["nums"] as number[];
  const k = parsed["k"] as number;
  const n = input.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const row = input.map((value, i) => ({ id: `bar-${i}`, value }));
  const picks: Array<number | null> = Array.from({ length: k }, () => null);

  const frame = (
    stage: string,
    pass: number | null,
    smallest: number | null = null,
    lit: Record<number, CellState> = {},
  ): PickBarsScene => {
    const settled = picks.filter((v) => v !== null).length;
    const bars = row.map((x, slot) => ({
      ...x,
      slot,
      state: (stage === "done"
        ? "found"
        : (lit[slot] ?? (slot < settled ? "sorted" : "idle"))) as CellState,
    }));
    const states: Record<number, CellState> = {};
    // the bars trade places in the picture, so they are keyed by who they are
    bars.forEach((x) => (states[Number(x.id.slice(4))] = x.state));
    return {
      kind: "scene",
      scene: "pick-bars",
      stage,
      bars,
      picks: [...picks],
      pass,
      smallest,
      readout: [pass === null ? `k = ${k}` : `pass ${pass}, k = ${k}`],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null),
    codeLine: 1,
    narration:
      k === 0
        ? "k is 0, so no pass runs and the array stays as it is."
        : `Run ${count(k, "pass", "passes")} of selection sort on ${count(n, "number")}, then stop.`,
    ...(k === 0
      ? {}
      : {
          detail:
            "Every pass looks through all bars that are left, picks the smallest, and puts it at the front of them.",
        }),
    phase: "setup",
    isMilestone: true,
  });
  for (let i = 0; i < k; i += 1) {
    let best = i;
    b.emit({
      frame: frame("start", i, best, { [i]: "frontier" }),
      codeLine: 3,
      narration:
        i === n - 1
          ? `Pass ${i}: ${row[i]!.value} is the only number left, so it is the smallest.`
          : `Pass ${i}: begin with ${row[i]!.value} at index ${i} as the smallest so far.`,
      phase: "start",
    });
    for (let j = i + 1; j < n; j += 1) {
      const [x, low] = [row[j]!.value, row[best]!.value];
      const old = best;
      if (x < low) best = j;
      b.bump("comparisons");
      b.emit({
        frame: frame("compare", i, best, { [old]: "frontier", [j]: "active" }),
        codeLine: 5,
        narration:
          x < low
            ? `${x} is smaller than ${low}, so ${x} is the smallest so far.`
            : x === low
              ? `${x} is equal to ${low}, not smaller, so the one further left stays the smallest.`
              : `${x} is larger than ${low}, so ${low} stays the smallest.`,
        phase: "compare",
      });
    }
    const [mine, other] = [row[best]!, row[i]!];
    [row[i], row[best]] = [mine, other];
    picks[i] = mine.value;
    if (best !== i) b.bump("swaps");
    b.emit({
      frame: frame(
        best === i ? "stay" : "swap",
        i,
        null,
        best === i ? { [i]: "sorted" } : { [i]: "sorted", [best]: "active" },
      ),
      codeLine: 6,
      narration:
        best === i
          ? `${mine.value} already stands at index ${i}, so nothing moves.`
          : `Swap ${mine.value} with ${other.value}: ${mine.value} goes to index ${i} and ${other.value} to index ${best}.`,
      ...(best !== i && row.slice(i + 1, best).some((v) => v.value === other.value)
        ? {
            detail: `This ${other.value} jumped over an equal ${other.value}. That is why selection sort does not keep equal values in order.`,
          }
        : {}),
      phase: best === i ? "stay" : "swap",
      isMilestone: true,
    });
  }
  const out = row.map((x) => x.value);
  b.emit({
    frame: frame("done", null),
    codeLine: 7,
    narration: `${k === 0 ? "No pass was asked for" : k === 1 ? "The one pass is done" : `All ${k} passes are done`}, so return ${out.join(", ")}.`,
    ...(k > 0 && k < n - 1
      ? {
          detail: `The first ${count(k, "place")} ${k === 1 ? "holds the smallest number" : `hold the ${k} smallest numbers`} in order. Nothing is promised about the rest.`,
        }
      : {}),
    phase: "done",
    isMilestone: true,
  });
  return b.finish(
    "selection-sort-k-passes",
    `${showRow(input)}, k = ${k}`,
    `Array: ${showRow(out)}`,
  );
}

export const afterPassesModule: AlgorithmModule = {
  slug: "selection-sort-k-passes",
  inputs: [
    {
      name: "nums",
      label: "Numbers",
      kind: "numbers",
      default: "5, 2, 4, 1, 3",
      help: `Up to ${MAX_ITEMS} whole numbers from -99 to 999.`,
      max: MAX_ITEMS,
    },
    { name: "k", label: "k (passes)", kind: "number", default: 2, min: 0, max: MAX_ITEMS },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["nums"] ?? "", { max: MAX_ITEMS, low: -99, high: 999 });
    if (!row.ok) return row;
    const text = (raw["k"] ?? "").trim();
    const k = Number(text);
    const n = row.values.length;
    if (text === "" || !Number.isInteger(k) || k < 0 || k > n)
      return { ok: false, error: `k must be a whole number from 0 to ${n}, one pass per number.` };
    return { ok: true, parsed: { nums: row.values, k: k + 0 } };
  },
  run,
  cost: { time: "O(k · n)", space: "O(1)" },
  presets: [
    { label: "Stop after two", values: { nums: "5, 2, 4, 1, 3", k: "2" } },
    { label: "All passes", values: { nums: "4, 3, 2, 1", k: "4" } },
    { label: "Equal numbers", values: { nums: "4, 4, 1, 4, 1", k: "2" } },
    { label: "Already sorted", values: { nums: "1, 2, 3, 4", k: "3" } },
    { label: "No pass", values: { nums: "3, 1, 2", k: "0" } },
  ],
};

export default afterPassesModule;
