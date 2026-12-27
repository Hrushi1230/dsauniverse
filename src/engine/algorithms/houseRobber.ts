import { StepBuilder } from "@/engine/builder";
import { parseRow, showRow } from "@/engine/algorithms/rowInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  DpRowScene,
  ValidationResult,
} from "@/engine/types";

export const MAX_HOUSES = 8;
const RICHEST = 200;

const PSEUDOCODE: string[] = [
  "function rob(nums)",
  "  best <- empty list",
  "  for each house i",
  "    skip <- best[i - 1]            (0 if there is none)",
  "    take <- best[i - 2] + nums[i]  (0 if there is none)",
  "    best[i] <- the larger of skip and take",
  "  return best at the last house",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function rob(nums) {",
    "  const best = [];",
    "  nums.forEach((money, i) => {",
    "    const skip = best[i - 1] ?? 0;",
    "    const take = (best[i - 2] ?? 0) + money;",
    "    best[i] = Math.max(skip, take);",
    "  });",
    "  return best.at(-1);",
    "}",
  ],
  ts: [
    "function rob(nums: number[]): number {",
    "  const best: number[] = [];",
    "  nums.forEach((money, i) => {",
    "    const skip = best[i - 1] ?? 0;",
    "    const take = (best[i - 2] ?? 0) + money;",
    "    best[i] = Math.max(skip, take);",
    "  });",
    "  return best.at(-1)!;",
    "}",
  ],
  py: [
    "def rob(nums):",
    "    best = []",
    "    for i, money in enumerate(nums):",
    "        skip = best[i-1] if i > 0 else 0",
    "        two_back = best[i-2] if i > 1 else 0",
    "        take = two_back + money",
    "        best.append(max(skip, take))",
    "    return best[-1]",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 8],
  ts: [1, 2, 3, 4, 5, 6, 8],
  py: [1, 2, 3, 4, 6, 7, 8],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const nums = parsed["nums"] as number[];
  const n = nums.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const best: Array<number | null> = nums.map(() => null);
  const upTo = (i: number): number => (i < 0 ? 0 : best[i]!);

  const frame = (
    stage: string,
    i: number | null,
    readout: string,
    pick: "skip" | "take" | null = null,
    robbed: number[] = [],
  ): DpRowScene => {
    const states: Record<number, CellState> = {};
    for (let h = 0; h < n; h += 1) {
      if (stage === "done") states[h] = robbed.includes(h) ? "found" : "excluded";
      else if (h === i) states[h] = "active";
      else if (i !== null && h < i && h >= i - 2) states[h] = "frontier";
      else states[h] = best[h] === null ? "idle" : "visited";
    }
    const skip = i === null ? 0 : upTo(i - 1);
    const before = i === null ? 0 : upTo(i - 2);
    const card = (id: "skip" | "take"): CellState =>
      i === null ? "idle" : pick === null ? "frontier" : pick === id ? "active" : "excluded";
    return {
      kind: "scene",
      scene: "dp-row",
      stage,
      theme: "houses",
      labels: nums.map((_, h) => String(h)),
      inputs: nums,
      rowLabel: "best",
      values: best.map((v) => (v === null ? null : String(v))),
      // once every house is decided there is nothing left to choose between
      cards:
        stage === "done"
          ? []
          : [
              {
                id: "skip",
                text: "skip it",
                sub: i === null ? "" : String(skip),
                state: card("skip"),
              },
              {
                id: "take",
                text: "rob it",
                sub: i === null ? "" : `${before} + ${nums[i]} = ${before + nums[i]!}`,
                state: card("take"),
              },
            ],
      links:
        i === null
          ? []
          : [
              { from: i - 1, to: i, strong: pick === "skip" },
              { from: i - 2, to: i, strong: pick === "take" },
            ].filter((l) => l.from >= 0),
      linkRoom: 2,
      readout: [readout],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null, `${n} ${n === 1 ? "house" : "houses"}`),
    codeLine: 2,
    narration:
      "best[i] will hold the most money you can take from houses 0 to i without robbing neighbours.",
    detail:
      "Taking every other house, or always the richest one, can go wrong. Deciding house by house, with the best earlier totals at hand, cannot.",
    phase: "setup",
    isMilestone: true,
  });
  for (let i = 0; i < n; i += 1) {
    const money = nums[i]!;
    const skip = upTo(i - 1);
    const before = upTo(i - 2);
    const take = before + money;
    b.bump("houses decided");
    b.emit({
      frame: frame("weigh", i, `house ${i}`),
      codeLine: 5,
      narration: `House ${i}: skip it and keep ${skip}, or rob it for ${before} + ${money} = ${take}.`,
      ...(i > 0
        ? {
            detail: `Robbing house ${i} rules out house ${i - 1}, so the money can only be added to the best total that ends before it.`,
          }
        : {}),
      phase: "weigh",
    });
    const pick = take > skip ? "take" : "skip";
    best[i] = Math.max(skip, take);
    b.emit({
      frame: frame("choose", i, `best ${best[i]}`, pick),
      codeLine: 6,
      narration:
        take > skip
          ? `${take} is more than ${skip}, so robbing house ${i} is better: best[${i}] = ${take}.`
          : take === skip
            ? `Both give ${skip}, so house ${i} adds nothing: best[${i}] = ${skip}.`
            : `${skip} is more than ${take}, so leave house ${i} alone: best[${i}] = ${skip}.`,
      phase: "choose",
      isMilestone: true,
    });
  }
  const robbed: number[] = [];
  for (let i = n - 1; i >= 0; ) {
    if (upTo(i) === upTo(i - 1)) i -= 1;
    else {
      robbed.unshift(i);
      i -= 2;
    }
  }
  const answer = upTo(n - 1);
  const money = robbed.map((i) => nums[i]);
  b.emit({
    frame: frame("done", null, `answer ${answer}`, null, robbed),
    codeLine: 7,
    narration:
      robbed.length === 0
        ? "There is no money in any house, so the answer is 0."
        : robbed.length === 1
          ? `Rob only house ${robbed[0]}: the most you can take is ${answer}.`
          : `Rob houses ${robbed.join(", ")}: ${money.join(" + ")} = ${answer}, the most you can take.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("house-robber", showRow(nums), `Most money = ${answer}`);
}

export const houseRobberModule: AlgorithmModule = {
  slug: "house-robber",
  inputs: [
    {
      name: "nums",
      label: "Money in each house",
      kind: "numbers",
      default: "2, 7, 9, 3, 1",
      help: `1 to ${MAX_HOUSES} whole numbers from 0 to ${RICHEST}.`,
      max: MAX_HOUSES,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["nums"] ?? "", { max: MAX_HOUSES, low: 0, high: RICHEST });
    return row.ok ? { ok: true, parsed: { nums: row.values } } : row;
  },
  run,
  cost: { time: "O(n)", space: "O(n)" },
  presets: [
    { label: "Five houses", values: { nums: "2, 7, 9, 3, 1" } },
    { label: "Skip two in a row", values: { nums: "2, 1, 1, 2" } },
    { label: "Rich in the middle", values: { nums: "4, 1, 2, 9, 4, 8" } },
    { label: "One house", values: { nums: "5" } },
  ],
};

export default houseRobberModule;
