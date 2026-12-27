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

export const MAX_ITEMS = 8;
const LIMIT = 20;

const PSEUDOCODE: string[] = [
  "function threeSum(nums)",
  "  sort nums; answer <- []",
  "  for i from 0 to n - 3",
  "    if nums[i] repeats the previous value, skip it",
  "    lo <- i + 1; hi <- n - 1",
  "    while lo < hi",
  "      sum <- nums[i] + nums[lo] + nums[hi]",
  "      if sum < 0, lo++; else if sum > 0, hi--",
  "      else save the triple; move lo and hi past repeats",
  "  return answer",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function threeSum(nums) {",
    "  nums.sort((a, b) => a - b);",
    "  const answer = [], n = nums.length;",
    "  for (let i = 0; i < n - 2; i++) {",
    "    const a = nums[i];",
    "    if (i && a === nums[i - 1]) continue;",
    "    let lo = i + 1, hi = n - 1;",
    "    while (lo < hi) {",
    "      const b = nums[lo], c = nums[hi];",
    "      const sum = a + b + c;",
    "      if (sum < 0) lo++;",
    "      else if (sum > 0) hi--;",
    "      else {",
    "        answer.push([a, b, c]);",
    "        while (nums[lo] === b) lo++;",
    "        while (nums[hi] === c) hi--;",
    "      }",
    "    }",
    "  }",
    "  return answer;",
    "}",
  ],
  ts: [
    "function threeSum(nums: number[]): number[][] {",
    "  nums.sort((a, b) => a - b);",
    "  const answer: number[][] = [], n = nums.length;",
    "  for (let i = 0; i < n - 2; i++) {",
    "    if (i > 0 && nums[i] === nums[i - 1]) continue;",
    "    let lo = i + 1, hi = n - 1;",
    "    while (lo < hi) {",
    "      const a = nums[i]!, b = nums[lo]!;",
    "      const c = nums[hi]!, sum = a + b + c;",
    "      if (sum < 0) lo++;",
    "      else if (sum > 0) hi--;",
    "      else {",
    "        answer.push([a, b, c]);",
    "        while (nums[lo] === b) lo++;",
    "        while (nums[hi] === c) hi--;",
    "      }",
    "    }",
    "  }",
    "  return answer;",
    "}",
  ],
  py: [
    "def three_sum(nums):",
    "    nums.sort()",
    "    answer, n = [], len(nums)",
    "    for i in range(n - 2):",
    "        if i > 0 and nums[i] == nums[i - 1]:",
    "            continue",
    "        lo, hi = i + 1, n - 1",
    "        while lo < hi:",
    "            a, b, c = nums[i], nums[lo], nums[hi]",
    "            if a + b + c < 0:",
    "                lo += 1",
    "            elif a + b + c > 0:",
    "                hi -= 1",
    "            else:",
    "                answer.append([a, b, c])",
    "                while lo < hi and nums[lo] == b:",
    "                    lo += 1",
    "                while lo < hi and nums[hi] == c:",
    "                    hi -= 1",
    "    return answer",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 4, 6, 7, 8, 10, 11, 14, 20],
  ts: [1, 2, 4, 5, 6, 7, 9, 10, 13, 19],
  py: [1, 2, 4, 5, 7, 8, 9, 10, 15, 20],
};

const plus = (v: number[]): string => v.map((x) => (x < 0 ? `(${x})` : String(x))).join(" + ");

/** How many different triples the run will collect, so their room can be kept from the start. */
function countTriples(v: number[]): string[] {
  const seen = new Set<string>();
  v.forEach((a, i) =>
    v.forEach((z, j) =>
      v.forEach((c, k) => {
        if (i < j && j < k && a + z + c === 0) seen.add([a, z, c].join(","));
      }),
    ),
  );
  return [...seen];
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const input = parsed["nums"] as number[];
  const n = input.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  let order = input.map((value, k) => ({ id: `v${k}`, value }));
  const sorted = [...order].sort((a, z) => a.value - z.value);
  const all = countTriples(sorted.map((c) => c.value));
  const found: string[] = [];
  let i: number | null = null;

  const frame = (
    stage: string,
    pair: { lo: number; hi: number } | null,
    sum: string | null,
    readout: string[],
  ): TileRowScene => {
    const states: Record<number, CellState> = {};
    for (let c = 0; c < n; c += 1) {
      if (stage === "done") states[c] = "visited";
      else if (i === null) states[c] = "idle";
      else if (c < i) states[c] = "visited";
      else if (stage === "hit" && (c === i || c === pair!.lo || c === pair!.hi))
        states[c] = "found";
      else if (c === i) states[c] = "active";
      else if (pair && (c === pair.lo || c === pair.hi)) states[c] = "frontier";
      else states[c] = pair && (c < pair.lo || c > pair.hi) ? "excluded" : "idle";
    }
    const slotOf = new Map(order.map((c, slot) => [c.id, slot]));
    return {
      kind: "scene",
      scene: "tile-row",
      stage,
      size: n,
      tiles: input.map((value, k) => {
        const slot = slotOf.get(`v${k}`)!;
        return { id: `v${k}`, text: String(value), slot, state: states[slot]! };
      }),
      lanes: ["i", "lo", "hi"],
      pointers: [
        ...(i === null ? [] : [{ name: "i", index: i }]),
        ...(pair
          ? [
              { name: "lo", index: pair.lo },
              { name: "hi", index: pair.hi },
            ]
          : []),
      ],
      link:
        pair && sum !== null && i !== null ? { slots: [i, pair.lo, pair.hi], label: sum } : null,
      finds: {
        label: "triples",
        capacity: Math.max(1, all.length),
        chars: Math.max(4, ...all.map((t) => t.length)),
        items: all.length === 0 && stage === "done" ? ["none"] : [...found],
      },
      readout,
      states,
    };
  };

  b.emit({
    frame: frame("setup", null, null, ["find a + b + c = 0"]),
    codeLine: 1,
    narration: "Find every different set of three values that adds up to 0.",
    phase: "setup",
    isMilestone: true,
  });
  order = sorted;
  const v = order.map((c) => c.value);
  b.emit({
    frame: frame("sort", null, null, ["sorted"]),
    codeLine: 2,
    narration:
      "Sort first: small values are now on the left, large ones on the right, and repeats touch.",
    detail:
      "Sorting pays for itself twice. It tells the two inner pointers which way to move, and it makes repeated triples easy to skip.",
    phase: "sort",
    isMilestone: true,
  });
  for (let a = 0; a < n - 2; a += 1) {
    i = a;
    if (a > 0 && v[a] === v[a - 1]) {
      b.emit({
        frame: frame("skip", null, null, [`need ${0 - v[a]!}`]),
        codeLine: 4,
        narration: `${v[a]} was already used as the first value, so skip it to avoid the same triples.`,
        phase: "skip",
      });
      continue;
    }
    let lo = a + 1;
    let hi = n - 1;
    b.bump("anchors");
    b.emit({
      frame: frame("anchor", { lo, hi }, null, [`need ${0 - v[a]!}`]),
      codeLine: 5,
      narration: `Hold ${v[a]} at i; lo and hi must now find two values that add up to ${0 - v[a]!}.`,
      phase: "anchor",
      isMilestone: true,
    });
    while (lo < hi) {
      const triple = [v[a]!, v[lo]!, v[hi]!];
      const sum = triple[0]! + triple[1]! + triple[2]!;
      const label = `${plus(triple)} = ${sum}`;
      const readout = [`need ${0 - v[a]!}`, `pair ${v[lo]! + v[hi]!}`];
      b.bump("sums");
      if (sum === 0) {
        found.push(triple.join(","));
        const pair = { lo, hi };
        lo += 1;
        hi -= 1;
        while (lo < hi && v[lo] === triple[1]) lo += 1;
        while (lo < hi && v[hi] === triple[2]) hi -= 1;
        const jumped = lo - pair.lo > 1 || pair.hi - hi > 1;
        b.emit({
          frame: frame("hit", pair, label, readout),
          codeLine: 9,
          narration: `The sum is 0: save ${triple.join(", ")} and move both pointers inward${
            jumped ? ", past the repeats" : ""
          }.`,
          phase: "hit",
          isMilestone: true,
        });
        continue;
      }
      b.emit({
        frame: frame("sum", { lo, hi }, label, readout),
        codeLine: 8,
        narration:
          sum < 0
            ? `${sum} is too small, so lo moves right to a larger value.`
            : `${sum} is too large, so hi moves left to a smaller value.`,
        detail:
          sum < 0
            ? `Even with the largest value left, ${v[hi]}, the value ${v[lo]} falls short, so no pair with ${v[lo]} can work.`
            : `Even with the smallest value left, ${v[lo]}, the value ${v[hi]} is too much, so no pair with ${v[hi]} can work.`,
        phase: "sum",
      });
      if (sum < 0) lo += 1;
      else hi -= 1;
    }
  }
  i = null;
  b.emit({
    frame: frame("done", null, null, [count(found.length, "triple")]),
    codeLine: 10,
    narration:
      found.length === 0
        ? "Every first value has been tried and no three values add up to 0: return an empty list."
        : `Every first value has been tried: return ${count(found.length, "triple")}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish(
    "three-sum",
    showRow(input),
    `[${found.map((t) => `[${t.split(",").join(", ")}]`).join(", ")}]`,
  );
}

export const threeSumModule: AlgorithmModule = {
  slug: "three-sum",
  inputs: [
    /* text, not numbers: random positive values could never add up to 0 */
    {
      name: "nums",
      label: `Numbers (3 to ${MAX_ITEMS}, from -${LIMIT} to ${LIMIT})`,
      kind: "text",
      default: "-1, 0, 1, 2, -1, -4",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["nums"] ?? "", { max: MAX_ITEMS, low: -LIMIT, high: LIMIT });
    if (!row.ok) return row;
    if (row.values.length < 3) return { ok: false, error: "Use at least three numbers." };
    return { ok: true, parsed: { nums: row.values } };
  },
  run,
  cost: { time: "O(n²)", space: "O(1)" },
  presets: [
    { label: "Two triples", values: { nums: "-1, 0, 1, 2, -1, -4" } },
    { label: "Three triples", values: { nums: "3, 0, -2, -1, 1, 2" } },
    { label: "Repeats to skip", values: { nums: "-2, 0, 0, 2, 2" } },
    { label: "All zeros", values: { nums: "0, 0, 0" } },
    { label: "No triple", values: { nums: "1, 2, -2, -1" } },
  ],
};

export default threeSumModule;
