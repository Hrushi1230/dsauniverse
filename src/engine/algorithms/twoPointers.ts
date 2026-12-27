import { StepBuilder } from "@/engine/builder";
import { count, parseRow, showRow } from "@/engine/algorithms/rowInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  TileRowScene,
  ValidationResult,
} from "@/engine/types";

const MAX_VALUES = 10;

const PSEUDOCODE: string[] = [
  "function reverse(a)",
  "  left <- 0; right <- length of a - 1",
  "  while left < right",
  "    swap a[left] and a[right]",
  "    left <- left + 1; right <- right - 1",
  "  return a",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function reverse(a) {",
    "  let left = 0, right = a.length - 1;",
    "  while (left < right) {",
    "    [a[left], a[right]] = [a[right], a[left]];",
    "    left++;",
    "    right--;",
    "  }",
    "  return a;",
    "}",
  ],
  ts: [
    "function reverse(a: number[]): number[] {",
    "  let left = 0, right = a.length - 1;",
    "  while (left < right) {",
    "    [a[left], a[right]] = [a[right]!, a[left]!];",
    "    left++;",
    "    right--;",
    "  }",
    "  return a;",
    "}",
  ],
  py: [
    "def reverse(a):",
    "    left, right = 0, len(a) - 1",
    "    while left < right:",
    "        a[left], a[right] = a[right], a[left]",
    "        left += 1",
    "        right -= 1",
    "    return a",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 8],
  ts: [1, 2, 3, 4, 5, 8],
  py: [1, 2, 3, 4, 5, 7],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const input = parsed["values"] as number[];
  const n = input.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  /** which input value lies in each place */
  const at = input.map((_, i) => i);
  const value = (slot: number): number => input[at[slot]!]!;
  let left = 0;
  let right = n - 1;
  let swaps = 0;

  const frame = (stage: string): TileRowScene => {
    const done = stage === "done";
    const states: Record<number, CellState> = {};
    for (let s = 0; s < n; s += 1)
      states[s] = done
        ? "found"
        : s === left || s === right
          ? "active"
          : s < left || s > right
            ? "visited"
            : "idle";
    return {
      kind: "scene",
      scene: "tile-row",
      stage,
      size: n,
      tiles: at.map((id, slot) => ({
        id: `v${id}`,
        text: String(input[id]),
        slot,
        state: states[slot]!,
      })),
      lanes: ["left", "right"],
      pointers: done
        ? []
        : [
            { name: "left", index: left },
            { name: "right", index: right },
          ],
      readout: [count(swaps, "swap")],
      states,
    };
  };

  b.emit({
    frame: frame("setup"),
    codeLine: 2,
    narration:
      n === 1
        ? `There is one value, ${value(0)}, so left and right start on the same place.`
        : `Put left on the first value, ${value(0)}, and right on the last, ${value(n - 1)}.`,
    detail:
      "To reverse the row, the first and last values must trade places, then the second and the second to last, and so on. Two pointers walking towards each other meet exactly those pairs, with no second row to copy into.",
    phase: "setup",
    isMilestone: true,
  });
  while (left < right) {
    [at[left], at[right]] = [at[right]!, at[left]!];
    swaps += 1;
    b.bump("swaps");
    b.emit({
      frame: frame("swap"),
      codeLine: 4,
      narration: `Swap the two ends: ${value(left)} goes to the left place and ${value(right)} to the right place.`,
      phase: "swap",
      isMilestone: true,
    });
    left += 1;
    right -= 1;
    if (left > right) break;
    b.emit({
      frame: frame("move"),
      codeLine: 5,
      narration:
        left === right
          ? `Both pointers step inwards and meet on ${value(left)}, the middle, which is already in its place.`
          : `Both pointers step inwards, to ${value(left)} and ${value(right)}.`,
      ...(swaps === 1
        ? {
            detail:
              "Everything outside the pointers is finished and is never looked at again. That is why one pass is enough.",
          }
        : {}),
      phase: "move",
    });
  }
  const out = at.map((id) => input[id]!);
  b.emit({
    frame: frame("done"),
    codeLine: 6,
    narration:
      n === 1
        ? `One value read backwards is the same row: ${out[0]}.`
        : `The pointers have met, so the row is reversed after only ${count(swaps, "swap")}: ${out.join(", ")}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("two-pointers", showRow(input), `Reversed: ${showRow(out)}`);
}

export const twoPointersModule: AlgorithmModule = {
  slug: "two-pointers",
  inputs: [
    {
      name: "values",
      label: "Row to reverse",
      kind: "numbers",
      default: "3, 8, 1, 9, 4, 7",
      help: `1 to ${MAX_VALUES} whole numbers from -99 to 99.`,
      max: MAX_VALUES,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseRow(raw["values"] ?? "", { max: MAX_VALUES });
    return list.ok ? { ok: true, parsed: { values: list.values } } : list;
  },
  run,
  presets: [
    { label: "Six values", values: { values: "3, 8, 1, 9, 4, 7" } },
    { label: "A middle value stays", values: { values: "2, 5, 6, 8, 11" } },
    { label: "Longest row", values: { values: "1, 2, 3, 4, 5, 6, 7, 8, 9, 10" } },
    { label: "Two values", values: { values: "4, 9" } },
    { label: "One value", values: { values: "6" } },
  ],
};

export default twoPointersModule;
