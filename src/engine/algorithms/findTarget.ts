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
  "function findTarget(nums, target)",
  "  for i from 0 to n - 1",
  "    if nums[i] = target",
  "      return i",
  "  return -1",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function findTarget(nums, target) {",
    "  for (let i = 0; i < nums.length; i++) {",
    "    if (nums[i] === target) return i;",
    "  }",
    "  return -1;",
    "}",
  ],
  ts: [
    "function findTarget(",
    "  nums: number[],",
    "  target: number,",
    "): number {",
    "  for (let i = 0; i < nums.length; i++) {",
    "    if (nums[i] === target) return i;",
    "  }",
    "  return -1;",
    "}",
  ],
  py: [
    "def find_target(nums, target):",
    "    for i in range(len(nums)):",
    "        if nums[i] == target:",
    "            return i",
    "    return -1",
  ],
};

const CODE_MAP: CodeLineMap = { js: [1, 2, 3, 3, 5], ts: [4, 5, 6, 6, 8], py: [1, 2, 3, 4, 5] };

export const MAX_ITEMS = 10;

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const nums = parsed["nums"] as number[];
  const target = parsed["target"] as number;
  const n = nums.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const answer = nums.indexOf(target);

  /** cards 0 to `open` lie face up */
  const frame = (stage: string, open: number, readout: string): CardsScene => {
    const cards: CardsScene["cards"] = nums.map((v, i) => ({
      id: `card-${i}`,
      text: i <= open ? String(v) : "?",
      slot: i,
      state:
        i > open
          ? "idle"
          : v === target
            ? "found"
            : i === open && stage === "turn"
              ? "active"
              : "visited",
    }));
    cards.push({
      id: "target",
      text: String(target),
      slot: Math.max(0, open),
      held: true,
      state: "frontier",
    });
    return {
      kind: "scene",
      scene: "cards",
      stage,
      size: n,
      cards,
      marks: nums.map((v, i) => (i > open ? "" : v === target ? "yes" : "no")),
      readout: [`target ${target}`, readout],
      states: Object.fromEntries(cards.map((c, i) => [i, c.state])),
    };
  };

  b.emit({
    frame: frame("setup", -1, `${count(n, "card")}`),
    codeLine: 1,
    narration:
      n === 1
        ? `Hold ${target} in hand and see whether the only card matches it.`
        : `Hold ${target} in hand and find the first of the ${n} cards that matches it.`,
    detail:
      "The numbers are in no order, so a card says nothing about the others. The only safe way is to turn them over one by one, from the left.",
    phase: "setup",
    isMilestone: true,
  });
  const last = answer < 0 ? n - 1 : answer;
  for (let i = 0; i <= last; i += 1) {
    const hit = i === answer;
    b.bump("cards turned");
    b.emit({
      frame: frame(hit ? "match" : "turn", i, `turned ${i + 1} of ${n}`),
      codeLine: hit ? 4 : 3,
      narration: hit
        ? `Index ${i} holds ${nums[i]}, the same as the target, so return ${i}.`
        : `Index ${i} holds ${nums[i]}, not ${target}, so go on.`,
      ...(hit && i < n - 1
        ? {
            detail: `The question asks for the first match, so the ${count(n - 1 - i, "card")} still face down cannot change the answer.`,
          }
        : {}),
      phase: hit ? "match" : "turn",
      isMilestone: hit,
    });
  }
  if (answer < 0)
    b.emit({
      frame: frame("missing", n - 1, "answer -1"),
      codeLine: 5,
      narration: `Every card is face up and none is ${target}, so return -1.`,
      phase: "missing",
      isMilestone: true,
    });
  return b.finish(
    "linear-search-find-target",
    `${showRow(nums)}, target ${target}`,
    `Index = ${answer}`,
  );
}

export const findTargetModule: AlgorithmModule = {
  slug: "linear-search-find-target",
  inputs: [
    {
      name: "nums",
      label: "Numbers",
      kind: "numbers",
      default: "4, 2, 7, 1, 9, 7",
      help: `Any order, up to ${MAX_ITEMS} whole numbers from -99 to 99.`,
      max: MAX_ITEMS,
    },
    { name: "target", label: "Target", kind: "number", default: 7, min: -99, max: 99 },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["nums"] ?? "", { max: MAX_ITEMS });
    if (!row.ok) return row;
    const text = (raw["target"] ?? "").trim();
    const target = Number(text);
    if (text === "" || !Number.isInteger(target) || target < -99 || target > 99)
      return { ok: false, error: "The target must be a whole number from -99 to 99." };
    return { ok: true, parsed: { nums: row.values, target: target + 0 } };
  },
  run,
  cost: { time: "O(n)", space: "O(1)" },
  presets: [
    { label: "Two matches, first wins", values: { nums: "4, 2, 7, 1, 9, 7", target: "7" } },
    { label: "Not there", values: { nums: "1, 2, 3", target: "5" } },
    { label: "Last card", values: { nums: "8, 6, 3, 5, 1, 0, 2, 4", target: "4" } },
    { label: "First card", values: { nums: "10, 3, 6", target: "10" } },
  ],
};

export default findTargetModule;
