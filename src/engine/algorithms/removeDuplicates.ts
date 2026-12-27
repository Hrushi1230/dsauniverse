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
  "function removeDuplicates(nums)",
  "  k <- 1",
  "  for i from 1 to n - 1",
  "    if nums[i] is not nums[k - 1]",
  "      nums[k] <- nums[i]; k <- k + 1",
  "  return k",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function removeDuplicates(nums) {",
    "  let k = 1;",
    "  for (let i = 1; i < nums.length; i++) {",
    "    if (nums[i] !== nums[k - 1]) {",
    "      nums[k] = nums[i];",
    "      k++;",
    "    }",
    "  }",
    "  return k;",
    "}",
  ],
  ts: [
    "function removeDuplicates(nums: number[]): number {",
    "  let k = 1;",
    "  for (let i = 1; i < nums.length; i++) {",
    "    if (nums[i] !== nums[k - 1]) {",
    "      nums[k] = nums[i]!;",
    "      k++;",
    "    }",
    "  }",
    "  return k;",
    "}",
  ],
  py: [
    "def remove_duplicates(nums):",
    "    k = 1",
    "    for i in range(1, len(nums)):",
    "        if nums[i] != nums[k - 1]:",
    "            nums[k] = nums[i]",
    "            k += 1",
    "    return k",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 9],
  ts: [1, 2, 3, 4, 5, 9],
  py: [1, 2, 3, 4, 5, 7],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const input = parsed["nums"] as number[];
  const n = input.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const cells = input.map((v, i) => ({
    id: `v${i}`,
    value: v,
    from: undefined as number | undefined,
  }));
  let k = 1;

  const frame = (stage: string, i: number | null, slot: number | null): TileRowScene => {
    const done = stage === "done";
    const states: Record<number, CellState> = {};
    for (let c = 0; c < n; c += 1) {
      if (done) states[c] = c < k ? "found" : "excluded";
      else if (c === k - 1) states[c] = "frontier";
      else if (c < k) states[c] = "visited";
      else if (stage === "skip" && c === i) states[c] = "active";
      else states[c] = i !== null && c <= i ? "excluded" : "idle";
    }
    return {
      kind: "scene",
      scene: "tile-row",
      stage,
      size: n,
      tiles: cells.map((c, at) => ({
        id: c.id,
        text: String(c.value),
        slot: at,
        state: states[at]!,
        ...(c.from === undefined ? {} : { from: c.from }),
      })),
      lanes: ["i", "k"],
      pointers: [
        ...(i === null ? [] : [{ name: "i", index: i }]),
        ...(slot === null || slot >= n ? [] : [{ name: "k", index: slot }]),
      ],
      zones: [{ from: 0, to: k - 1, label: "unique" }],
      readout: [`k = ${k}`],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null, 1),
    codeLine: 2,
    narration: `The first value, ${input[0]}, is always unique, so k starts at 1.`,
    detail:
      "The list is sorted, so equal values stand next to each other. Comparing with the last kept value is enough, and no set of seen values is needed.",
    phase: "setup",
    isMilestone: true,
  });
  for (let i = 1; i < n; i += 1) {
    const value = cells[i]!.value;
    const last = cells[k - 1]!.value;
    b.bump("values compared");
    if (value === last) {
      b.emit({
        frame: frame("skip", i, k),
        codeLine: 4,
        narration: `Index ${i} holds ${value}, the same as the last kept value, so skip it.`,
        phase: "skip",
      });
      continue;
    }
    const slot = k;
    if (i !== slot) cells[slot] = { id: `c${i}`, value, from: i };
    k += 1;
    b.bump("values written");
    b.emit({
      frame: frame("copy", i, slot),
      codeLine: 5,
      narration:
        i === slot
          ? `${value} differs from ${last} and already sits at index ${slot}, so keep it there.`
          : `${value} differs from ${last}: copy it from index ${i} to index ${slot}.`,
      phase: "copy",
      isMilestone: true,
    });
  }
  const front = showRow(cells.slice(0, k).map((c) => c.value));
  b.emit({
    frame: frame("done", null, null),
    codeLine: 6,
    narration: `Return k = ${k}: the first ${k === 1 ? "slot holds" : `${k} slots hold`} the unique values ${front}.`,
    ...(k < n
      ? {
          detail:
            "Whatever is left behind index k does not matter. The caller only looks at the first k slots.",
        }
      : {}),
    phase: "done",
    isMilestone: true,
  });
  return b.finish("remove-duplicates-from-sorted-array", showRow(input), `k = ${k}`);
}

export const removeDuplicatesModule: AlgorithmModule = {
  slug: "remove-duplicates-from-sorted-array",
  inputs: [
    {
      name: "nums",
      label: "Sorted numbers",
      kind: "numbers",
      default: "0, 0, 1, 1, 1, 2, 2, 3",
      help: `1 to ${MAX_ITEMS} whole numbers from -99 to 99, smallest first.`,
      max: MAX_ITEMS,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["nums"] ?? "", { max: MAX_ITEMS });
    if (!row.ok) return row;
    if (row.values.some((v, i) => i > 0 && row.values[i - 1]! > v))
      return { ok: false, error: "The numbers must be sorted, smallest first." };
    return { ok: true, parsed: { nums: row.values } };
  },
  run,
  presets: [
    { label: "Runs of repeats", values: { nums: "0, 0, 1, 1, 1, 2, 2, 3" } },
    { label: "Short", values: { nums: "1, 1, 2" } },
    { label: "Nothing repeats", values: { nums: "1, 2, 3, 4" } },
    { label: "All the same", values: { nums: "2, 2, 2, 2" } },
  ],
};

export default removeDuplicatesModule;
