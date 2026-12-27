import { StepBuilder } from "@/engine/builder";
import { parseRow, showRow } from "@/engine/algorithms/rowInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  TileRowScene,
  ValidationResult,
} from "@/engine/types";

export const MAX_ITEMS = 10;

const PSEUDOCODE: string[] = [
  "function sortColors(nums)",
  "  low <- 0; mid <- 0; high <- n - 1",
  "  while mid <= high",
  "    if nums[mid] = 0, swap it with nums[low]; low++, mid++",
  "    else if nums[mid] = 1, mid++",
  "    else swap it with nums[high]; high--",
  "  return nums",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function sortColors(nums) {",
    "  let low = 0, mid = 0;",
    "  let high = nums.length - 1;",
    "  const swap = (a, b) => {",
    "    [nums[a], nums[b]] = [nums[b], nums[a]];",
    "  };",
    "  while (mid <= high) {",
    "    if (nums[mid] === 0) swap(low++, mid++);",
    "    else if (nums[mid] === 1) mid++;",
    "    else swap(mid, high--);",
    "  }",
    "  return nums;",
    "}",
  ],
  ts: [
    "function sortColors(nums: number[]): number[] {",
    "  let low = 0, mid = 0;",
    "  let high = nums.length - 1;",
    "  const swap = (a: number, b: number) => {",
    "    [nums[a], nums[b]] = [nums[b]!, nums[a]!];",
    "  };",
    "  while (mid <= high) {",
    "    if (nums[mid] === 0) swap(low++, mid++);",
    "    else if (nums[mid] === 1) mid++;",
    "    else swap(mid, high--);",
    "  }",
    "  return nums;",
    "}",
  ],
  py: [
    "def sort_colors(nums):",
    "    low, mid, high = 0, 0, len(nums) - 1",
    "    def swap(a, b):",
    "        nums[a], nums[b] = nums[b], nums[a]",
    "    while mid <= high:",
    "        if nums[mid] == 0:",
    "            swap(low, mid)",
    "            low, mid = low + 1, mid + 1",
    "        elif nums[mid] == 1:",
    "            mid += 1",
    "        else:",
    "            swap(mid, high)",
    "            high -= 1",
    "    return nums",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 7, 8, 9, 10, 12],
  ts: [1, 2, 7, 8, 9, 10, 12],
  py: [1, 2, 5, 7, 10, 12, 14],
};

/** every tile keeps its own colour for the whole run, so a swap is easy to follow */
const COLOUR: CellState[] = ["active", "frontier", "visited"];

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const input = parsed["nums"] as number[];
  const n = input.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const row = input.map((v, i) => ({ id: `v${i}`, value: v }));
  let low = 0;
  let mid = 0;
  let high = n - 1;

  const frame = (stage: string): TileRowScene => {
    const done = stage === "done";
    const states: Record<number, CellState> = {};
    row.forEach((c, i) => (states[i] = COLOUR[c.value]!));
    const zones = [
      { from: 0, to: low - 1, label: "0s" },
      { from: low, to: mid - 1, label: "1s" },
      { from: mid, to: high, label: "?" },
      { from: high + 1, to: n - 1, label: "2s" },
    ];
    return {
      kind: "scene",
      scene: "tile-row",
      stage,
      size: n,
      // listed by id, not by slot, so a swap moves tiles instead of redrawing them
      tiles: input.map((_, k) => {
        const slot = row.findIndex((c) => c.id === `v${k}`);
        return { id: `v${k}`, text: String(row[slot]!.value), slot, state: states[slot]! };
      }),
      lanes: ["low", "mid", "high"],
      pointers: done
        ? []
        : [
            { name: "low", index: low },
            { name: "mid", index: mid },
            { name: "high", index: high },
          ].filter((p) => p.index >= 0 && p.index < n),
      zones: zones.filter((z) => z.to >= z.from),
      readout: [`unsorted ${high - mid + 1}`],
      states,
    };
  };

  b.emit({
    frame: frame("setup"),
    codeLine: 2,
    narration:
      "Three fences split the row: 0s will grow from the left, 2s from the right, 1s in between.",
    detail:
      "Everything before low is a 0, everything from low up to mid is a 1, and everything after high is a 2. Only the stretch from mid to high is still unknown.",
    phase: "setup",
    isMilestone: true,
  });
  while (mid <= high) {
    const value = row[mid]!.value;
    b.bump("values checked");
    b.emit({
      frame: frame("look"),
      codeLine: 3,
      narration: `mid looks at index ${mid} and finds a ${value}.`,
      phase: "look",
    });
    if (value === 1) {
      mid += 1;
      b.emit({
        frame: frame("stay"),
        codeLine: 5,
        narration: "A 1 already belongs in the middle, so only mid moves on.",
        phase: "stay",
        isMilestone: true,
      });
      continue;
    }
    const to = value === 0 ? low : high;
    const other = row[to]!.value;
    const same = to === mid;
    const from = mid;
    [row[from], row[to]] = [row[to]!, row[from]!];
    if (!same) b.bump("swaps");
    if (value === 0) {
      low += 1;
      mid += 1;
    } else high -= 1;
    b.emit({
      frame: frame(same ? "stay" : "swap"),
      codeLine: value === 0 ? 4 : 6,
      narration: same
        ? `The ${value} is already at the edge of its group, so the fence simply moves past it.`
        : value === 0
          ? `Swap the 0 at index ${from} with the ${other} at index ${to}; low and mid both move on.`
          : `Swap the 2 at index ${from} with the ${other} at index ${to}; high moves left and mid stays.`,
      ...(value === 2 && !same
        ? {
            detail: `mid must not move: the ${other} that just arrived from the right has not been checked yet.`,
          }
        : {}),
      phase: same ? "stay" : "swap",
      isMilestone: true,
    });
  }
  const out = showRow(row.map((c) => c.value));
  b.emit({
    frame: frame("done"),
    codeLine: 7,
    narration: `mid has passed high, so nothing is unknown any more: the row is ${out}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("sort-colors", showRow(input), out);
}

export const sortColorsModule: AlgorithmModule = {
  slug: "sort-colors",
  inputs: [
    /* text, not numbers: random values would almost never be 0, 1 or 2 */
    {
      name: "nums",
      label: `Colours (1 to ${MAX_ITEMS} of 0, 1, 2)`,
      kind: "text",
      default: "2, 0, 2, 1, 1, 0",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["nums"] ?? "", { max: MAX_ITEMS, low: 0, high: 2 });
    return row.ok ? { ok: true, parsed: { nums: row.values } } : row;
  },
  run,
  presets: [
    { label: "Two of each", values: { nums: "2, 0, 2, 1, 1, 0" } },
    { label: "One of each", values: { nums: "2, 0, 1" } },
    { label: "Backwards", values: { nums: "2, 2, 1, 1, 0, 0" } },
    { label: "Already sorted", values: { nums: "0, 0, 1, 2" } },
    { label: "One colour", values: { nums: "1, 1, 1" } },
  ],
};

export default sortColorsModule;
