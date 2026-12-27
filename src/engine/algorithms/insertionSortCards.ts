import { count, parseRow, showRow } from "@/engine/algorithms/rowInput";
import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  CardsScene,
  ValidationResult,
} from "@/engine/types";

const PSEUDOCODE: string[] = [
  "function insertionSort(nums)",
  "  for i from 1 to n - 1",
  "    key <- nums[i]; gap <- i",
  "    while the number left of the gap > key",
  "      move it into the gap; gap <- gap - 1",
  "    nums[gap] <- key",
  "  return nums",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function insertionSort(nums) {",
    "  for (let i = 1; i < nums.length; i++) {",
    "    const key = nums[i];",
    "    let gap = i;",
    "    while (gap > 0 && nums[gap - 1] > key) {",
    "      nums[gap] = nums[gap - 1];",
    "      gap--;",
    "    }",
    "    nums[gap] = key;",
    "  }",
    "  return nums;",
    "}",
  ],
  ts: [
    "function insertionSort(nums: number[]) {",
    "  for (let i = 1; i < nums.length; i++) {",
    "    const key = nums[i]!;",
    "    let gap = i;",
    "    while (gap > 0 && nums[gap - 1]! > key) {",
    "      nums[gap] = nums[gap - 1]!;",
    "      gap--;",
    "    }",
    "    nums[gap] = key;",
    "  }",
    "  return nums;",
    "}",
  ],
  py: [
    "def insertion_sort(nums):",
    "    for i in range(1, len(nums)):",
    "        key = nums[i]",
    "        gap = i",
    "        while gap > 0 and nums[gap - 1] > key:",
    "            nums[gap] = nums[gap - 1]",
    "            gap -= 1",
    "        nums[gap] = key",
    "    return nums",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 4, 5, 6, 9, 11],
  ts: [1, 2, 4, 5, 6, 9, 11],
  py: [1, 2, 4, 5, 6, 8, 9],
};

export const MAX_ITEMS = 8;

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const input = parsed["nums"] as number[];
  const n = input.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const cards = input.map((value, i) => ({ id: i, value }));
  /** what lies in each place; null is the gap */
  const table: Array<(typeof cards)[number] | null> = [...cards];

  /** places 0 to `ordered` hold numbers already in order, not counting the key */
  const frame = (
    stage: string,
    ordered: number,
    readout: string,
    key: { card: number; slot: number; held: boolean } | null = null,
    against: number | null = null,
  ): CardsScene => {
    const list: CardsScene["cards"] = cards.map(({ id, value }) => {
      const mine = key?.card === id;
      const slot = mine ? key.slot : table.findIndex((c) => c?.id === id);
      const state: CellState =
        stage === "done"
          ? "found"
          : mine
            ? "active"
            : slot === against
              ? "frontier"
              : slot <= ordered
                ? "sorted"
                : "idle";
      return {
        id: `card-${id}`,
        text: String(value),
        slot,
        ...(mine && key.held ? { held: true } : {}),
        state,
      };
    });
    return {
      kind: "scene",
      scene: "cards",
      stage,
      size: n,
      cards: list,
      marks: null,
      readout: [readout],
      states: Object.fromEntries(list.map((c, i) => [i, c.state])),
    };
  };

  b.emit({
    frame: frame("setup", 0, `${count(n, "card")}`),
    codeLine: 1,
    narration: `The first card, ${input[0]}, is in order by itself.`,
    detail:
      "Think of sorting cards in your hand: take the next card, slide the larger ones to the right, and drop it into the gap.",
    phase: "setup",
    isMilestone: true,
  });
  for (let i = 1; i < n; i += 1) {
    const key = table[i]!;
    table[i] = null;
    let gap = i;
    b.emit({
      frame: frame("lift", i, `key ${key.value}`, { card: key.id, slot: gap, held: true }),
      codeLine: 3,
      narration: `Lift out ${key.value} from index ${i}; ${i === 1 ? "the card" : `the ${i} cards`} to its left ${i === 1 ? "is" : "are"} in order.`,
      phase: "lift",
      isMilestone: true,
    });
    while (gap > 0 && table[gap - 1]!.value > key.value) {
      const big = table[gap - 1]!;
      table[gap] = big;
      table[gap - 1] = null;
      gap -= 1;
      b.bump("comparisons");
      b.bump("cards moved");
      b.emit({
        frame: frame(
          "slide",
          i,
          `key ${key.value}`,
          { card: key.id, slot: gap, held: true },
          gap + 1,
        ),
        codeLine: 5,
        narration: `${big.value} is larger than ${key.value}, so it slides right and the gap moves to index ${gap}.`,
        phase: "slide",
      });
    }
    const stop = gap > 0 ? table[gap - 1]! : null;
    if (stop) b.bump("comparisons");
    table[gap] = key;
    b.emit({
      frame: frame(
        "drop",
        i,
        `key ${key.value}`,
        { card: key.id, slot: gap, held: false },
        stop ? gap - 1 : null,
      ),
      codeLine: 6,
      narration: stop
        ? `${stop.value} is ${stop.value === key.value ? "equal, not larger" : `smaller than ${key.value}`}, so ${key.value} ${gap === i ? "goes back to" : "drops into"} index ${gap}.`
        : `Nothing is left of the gap, so ${key.value} drops into index 0.`,
      ...(stop?.value === key.value
        ? { detail: "Stopping at an equal card keeps equal numbers in their original order." }
        : {}),
      phase: "drop",
      isMilestone: true,
    });
  }
  const out = table.map((c) => c!.value);
  b.emit({
    frame: frame("done", n - 1, "sorted"),
    codeLine: 7,
    narration: `No card is left to lift, so return ${out.join(", ")}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("insertion-sort-list", showRow(input), `Sorted: ${showRow(out)}`);
}

export const insertionSortCardsModule: AlgorithmModule = {
  slug: "insertion-sort-list",
  inputs: [
    {
      name: "nums",
      label: "Numbers",
      kind: "numbers",
      default: "4, 2, 1, 3",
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
    { label: "Textbook", values: { nums: "4, 2, 1, 3" } },
    { label: "Below zero", values: { nums: "-1, 5, 3, 4, 0" } },
    { label: "Already sorted", values: { nums: "1, 2, 3, 4, 5" } },
    { label: "Reversed: most moves", values: { nums: "5, 4, 3, 2, 1" } },
    { label: "Equal numbers", values: { nums: "3, 1, 3, 1" } },
  ],
};

export default insertionSortCardsModule;
