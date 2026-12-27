import { count, parseRow, showRow } from "@/engine/algorithms/rowInput";
import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  HalvingScene,
  ValidationResult,
} from "@/engine/types";

const PSEUDOCODE: string[] = [
  "function search(nums, target)",
  "  lo <- 0; hi <- n - 1",
  "  while lo <= hi",
  "    mid <- the middle of lo and hi",
  "    if nums[mid] = target, return mid",
  "    if nums[mid] < target, lo <- mid + 1",
  "    else hi <- mid - 1",
  "  return -1",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function search(nums, target) {",
    "  let lo = 0;",
    "  let hi = nums.length - 1;",
    "  while (lo <= hi) {",
    "    const mid = Math.floor((lo + hi) / 2);",
    "    if (nums[mid] === target) return mid;",
    "    if (nums[mid] < target) lo = mid + 1;",
    "    else hi = mid - 1;",
    "  }",
    "  return -1;",
    "}",
  ],
  ts: [
    "function search(",
    "  nums: number[],",
    "  target: number,",
    "): number {",
    "  let lo = 0;",
    "  let hi = nums.length - 1;",
    "  while (lo <= hi) {",
    "    const mid = Math.floor((lo + hi) / 2);",
    "    if (nums[mid] === target) return mid;",
    "    if (nums[mid]! < target) lo = mid + 1;",
    "    else hi = mid - 1;",
    "  }",
    "  return -1;",
    "}",
  ],
  py: [
    "def search(nums, target):",
    "    lo = 0",
    "    hi = len(nums) - 1",
    "    while lo <= hi:",
    "        mid = (lo + hi) // 2",
    "        if nums[mid] == target:",
    "            return mid",
    "        if nums[mid] < target:",
    "            lo = mid + 1",
    "        else:",
    "            hi = mid - 1",
    "    return -1",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 3, 4, 5, 6, 7, 8, 10],
  ts: [4, 6, 7, 8, 9, 10, 11, 13],
  py: [1, 3, 4, 5, 7, 9, 11, 12],
};

/** More would leave no room for two characters per cell on a phone. */
export const MAX_ITEMS = 12;

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const nums = parsed["nums"] as number[];
  const target = parsed["target"] as number;
  const n = nums.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const rows: HalvingScene["rows"] = [{ lo: 0, cells: nums.map((): CellState => "frontier") }];
  const frame = (stage: string, readout: string[]): HalvingScene => {
    const states: Record<number, CellState> = {};
    rows.forEach((row, r) => row.cells.forEach((s, k) => (states[r * n + row.lo + k] = s)));
    return {
      kind: "scene",
      scene: "halving",
      stage,
      values: nums,
      rows: rows.map((row) => ({ lo: row.lo, cells: [...row.cells] })),
      capacity: Math.floor(Math.log2(n)) + 1,
      readout: [`target ${target}`, ...readout],
      states,
    };
  };

  b.emit({
    frame: frame("setup", [`${count(n, "number")} left`]),
    codeLine: 2,
    narration: `Is ${target} among these ${count(n, "sorted number")}? At the start every one of them could be it.`,
    detail:
      "Because the numbers are sorted, one look at the middle tells you about a whole half. That is why this needs so few looks: doubling the list adds only one more.",
    phase: "setup",
    isMilestone: true,
  });

  let lo = 0;
  let hi = n - 1;
  let answer = -1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const value = nums[mid]!;
    const row = rows[rows.length - 1]!;
    row.cells[mid - lo] = "active";
    b.bump("looks");
    b.emit({
      frame: frame("look", [`${count(hi - lo + 1, "number")} left`]),
      codeLine: 4,
      narration:
        lo === hi
          ? `Look ${rows.length}: only index ${mid} is left, and it holds ${value}.`
          : `Look ${rows.length}: the middle of index ${lo} to ${hi} is index ${mid}, which holds ${value}.`,
      ...((hi - lo) % 2 === 1 && rows.length === 1
        ? { detail: "With an even count there are two middles. This version takes the left one." }
        : {}),
      phase: "look",
    });
    if (value === target) {
      row.cells[mid - lo] = "found";
      answer = mid;
      b.emit({
        frame: frame("found", [`answer ${mid}`]),
        codeLine: 5,
        narration: `${value} is the target, so return its index, ${mid}.`,
        phase: "found",
        isMilestone: true,
      });
      break;
    }
    const small = value < target;
    row.cells = row.cells.map((s, k) => {
      const i = lo + k;
      if (i === mid) return "visited";
      return (small ? i < mid : i > mid) ? "excluded" : s;
    });
    if (small) lo = mid + 1;
    else hi = mid - 1;
    const left = hi - lo + 1;
    // what is still possible moves on; the old row only remembers it
    if (left > 0) row.cells = row.cells.map((s) => (s === "frontier" ? "idle" : s));
    if (left > 0) rows.push({ lo, cells: Array.from({ length: left }, () => "frontier" as const) });
    b.emit({
      frame: frame("cut", [`${count(left, "number")} left`]),
      codeLine: small ? 6 : 7,
      narration: `${value} is too ${small ? "small" : "large"}, so index ${mid} and everything ${small ? "before" : "after"} it is ruled out: ${left === 0 ? "nothing is left" : `${left} left`}.`,
      phase: "cut",
      isMilestone: true,
    });
  }
  if (answer < 0)
    b.emit({
      frame: frame("missing", ["answer -1"]),
      codeLine: 8,
      narration: `Every number is ruled out, so ${target} is not in the list: return -1.`,
      phase: "missing",
      isMilestone: true,
    });
  return b.finish(
    "binary-search-classic",
    `${showRow(nums)}, target ${target}`,
    `Index = ${answer}`,
  );
}

export const binarySearchClassicModule: AlgorithmModule = {
  slug: "binary-search-classic",
  inputs: [
    {
      name: "nums",
      label: "Sorted numbers",
      kind: "numbers",
      default: "-1, 0, 3, 5, 9, 12, 15, 20, 24, 31, 40",
      help: `Smallest first, no repeats, up to ${MAX_ITEMS} whole numbers from -9 to 99.`,
      max: MAX_ITEMS,
    },
    { name: "target", label: "Target", kind: "number", default: 9, min: -99, max: 999 },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["nums"] ?? "", { max: MAX_ITEMS, low: -9, high: 99 });
    if (!row.ok) return row;
    const at = row.values.findIndex((v, i) => i > 0 && v <= row.values[i - 1]!);
    if (at > 0)
      return {
        ok: false,
        error: `The numbers must rise, but ${row.values[at]} comes after ${row.values[at - 1]}.`,
      };
    const text = (raw["target"] ?? "").trim();
    const target = Number(text);
    if (text === "" || !Number.isInteger(target) || target < -99 || target > 999)
      return { ok: false, error: "The target must be a whole number from -99 to 999." };
    return { ok: true, parsed: { nums: row.values, target: target + 0 } };
  },
  run,
  cost: { time: "O(log n)", space: "O(1)" },
  presets: [
    { label: "Found", values: { nums: "-1, 0, 3, 5, 9, 12, 15, 20, 24, 31, 40", target: "9" } },
    { label: "Not in the list", values: { nums: "-1, 0, 3, 5, 9, 12", target: "2" } },
    { label: "Found at first look", values: { nums: "1, 3, 5, 7, 9", target: "5" } },
    { label: "Larger than all", values: { nums: "1, 3, 5, 7, 9, 11, 13, 15", target: "50" } },
    { label: "One number", values: { nums: "5", target: "5" } },
  ],
};

export default binarySearchClassicModule;
