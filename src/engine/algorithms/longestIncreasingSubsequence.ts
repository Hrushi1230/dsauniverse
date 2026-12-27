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

export const MAX_ITEMS = 8;

const PSEUDOCODE: string[] = [
  "function lengthOfLIS(nums)",
  "  len <- a list of 1s",
  "  for i from 1 to n - 1",
  "    for each earlier j with nums[j] < nums[i]",
  "      len[i] <- max(len[i], len[j] + 1)",
  "  return the largest value in len",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function lengthOfLIS(nums) {",
    "  const len = nums.map(() => 1);",
    "  for (let i = 1; i < nums.length; i++) {",
    "    for (let j = 0; j < i; j++) {",
    "      if (nums[j] >= nums[i]) continue;",
    "      const run = len[j] + 1;",
    "      len[i] = Math.max(len[i], run);",
    "    }",
    "  }",
    "  return Math.max(...len);",
    "}",
  ],
  ts: [
    "function lengthOfLIS(nums: number[]): number {",
    "  const len = nums.map(() => 1);",
    "  nums.forEach((x, i) => {",
    "    for (let j = 0; j < i; j++) {",
    "      if (nums[j]! >= x) continue;",
    "      const run = len[j]! + 1;",
    "      len[i] = Math.max(len[i]!, run);",
    "    }",
    "  });",
    "  return Math.max(...len);",
    "}",
  ],
  py: [
    "def length_of_lis(nums):",
    "    best = [1] * len(nums)",
    "    for i in range(1, len(nums)):",
    "        for j in range(i):",
    "            if nums[j] < nums[i]:",
    "                run = best[j] + 1",
    "                best[i] = max(best[i], run)",
    "    return max(best)",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 5, 7, 10],
  ts: [1, 2, 3, 5, 7, 10],
  py: [1, 2, 3, 5, 7, 8],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const nums = parsed["nums"] as number[];
  const n = nums.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const len: Array<number | null> = nums.map(() => null);
  const prev: Array<number | null> = nums.map(() => null);

  const frame = (
    stage: string,
    i: number | null,
    readout: string,
    chain: number[] = [],
  ): DpRowScene => {
    const from = stage === "set" && i !== null ? prev[i]! : null;
    const states: Record<number, CellState> = {};
    for (let k = 0; k < n; k += 1) {
      if (stage === "done") states[k] = chain.includes(k) ? "found" : "excluded";
      else if (i === null || k > i) states[k] = "idle";
      else if (k === i) states[k] = "active";
      else states[k] = nums[k]! < nums[i]! ? "frontier" : "excluded";
    }
    return {
      kind: "scene",
      scene: "dp-row",
      stage,
      theme: "bars",
      labels: nums.map((_, k) => String(k)),
      inputs: nums,
      rowLabel: "len",
      values: len.map((v) => (v === null ? null : String(v))),
      links:
        stage === "done"
          ? chain.slice(1).map((k, at) => ({ from: chain[at]!, to: k, strong: true }))
          : from === null || i === null
            ? []
            : [{ from, to: i, strong: true }],
      linkRoom: 1,
      readout: [readout],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null, "len = run that ends here"),
    codeLine: 2,
    narration:
      "Under each bar goes the length of the longest rising run that ends exactly at that bar.",
    detail:
      "Bars are drawn in the order of their values: a taller bar is a larger number, equal bars are equal numbers. A run may skip bars, but it must always go up.",
    phase: "setup",
    isMilestone: true,
  });
  for (let i = 0; i < n; i += 1) {
    const x = nums[i]!;
    const smaller = nums.flatMap((v, j) => (j < i && v < x ? [j] : []));
    if (i > 0) {
      b.bump("pairs compared", i);
      b.emit({
        frame: frame("look", i, `${count(smaller.length, "smaller bar")}`),
        codeLine: 4,
        narration:
          smaller.length === 0
            ? `No earlier bar is smaller than ${x}, so nothing can come before it.`
            : `${x} can follow ${smaller.length === 1 ? "one earlier bar" : `any of ${smaller.length} earlier bars`}: ${smaller.map((j) => nums[j]).join(", ")}.`,
        phase: "look",
      });
    }
    let length = 1;
    for (const j of smaller)
      if (len[j]! + 1 > length) {
        length = len[j]! + 1;
        prev[i] = j;
      }
    len[i] = length;
    const j = prev[i];
    b.emit({
      frame: frame("set", i, `len[${i}] = ${length}`),
      codeLine: j == null ? 2 : 5,
      narration:
        j == null
          ? `${x} starts a run of its own, so its length is 1.`
          : `The longest of those runs ends at ${nums[j]} with length ${len[j]}, so ${x} makes it ${length}.`,
      phase: "set",
      isMilestone: true,
    });
  }
  const answer = Math.max(...len.map((v) => v!));
  const end = len.indexOf(answer);
  const chain: number[] = [];
  for (let k: number | null = end; k !== null; k = prev[k]!) chain.unshift(k);
  b.emit({
    frame: frame("done", null, `answer ${answer}`, chain),
    codeLine: 6,
    narration:
      answer === 1
        ? "No bar ever rises above an earlier one, so the longest run is a single bar."
        : `The largest length is ${answer}: ${chain.map((k) => nums[k]).join(" < ")}.`,
    ...(end < n - 1 && answer > 1
      ? {
          detail:
            "The best run does not have to end at the last bar. That is why the answer is the largest length, not the last one.",
        }
      : {}),
    phase: "done",
    isMilestone: true,
  });
  return b.finish("longest-increasing-subsequence", showRow(nums), `Length = ${answer}`);
}

export const longestIncreasingSubsequenceModule: AlgorithmModule = {
  slug: "longest-increasing-subsequence",
  inputs: [
    {
      name: "nums",
      label: "Numbers",
      kind: "numbers",
      default: "10, 9, 2, 5, 3, 7, 101, 18",
      help: `1 to ${MAX_ITEMS} whole numbers from -99 to 999.`,
      max: MAX_ITEMS,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["nums"] ?? "", { max: MAX_ITEMS, low: -99, high: 999 });
    return row.ok ? { ok: true, parsed: { nums: row.values } } : row;
  },
  run,
  cost: { time: "O(n²)", space: "O(n)" },
  presets: [
    { label: "Eight numbers", values: { nums: "10, 9, 2, 5, 3, 7, 101, 18" } },
    { label: "Best run ends early", values: { nums: "4, 5, 8, 9, 1, 2" } },
    { label: "Always falling", values: { nums: "5, 4, 3, 2, 1" } },
    { label: "All equal", values: { nums: "7, 7, 7, 7, 7" } },
  ],
};

export default longestIncreasingSubsequenceModule;
