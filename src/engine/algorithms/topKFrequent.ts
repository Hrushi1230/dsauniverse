import { StepBuilder } from "@/engine/builder";
import { parseNumberList } from "@/engine/algorithms/binarySearch";
import type {
  AlgorithmModule,
  AlgorithmRun,
  ArrayFrame,
  AuxPanel,
  CellState,
  CodeLineMap,
  ValidationResult,
} from "@/engine/types";

const MAX_ITEMS = 16;

const PSEUDOCODE: string[] = [
  "function topKFrequent(nums, k)",
  "  count <- empty map",
  "  for each x in nums",
  "    count[x] <- count[x] + 1",
  "  answer <- []",
  "  repeat k times",
  "    best <- the value with the highest count",
  "    add best to answer, and remove it from count",
  "  return answer",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function topKFrequent(nums, k) {",
    "  const count = new Map();",
    "  for (const x of nums) {",
    "    count.set(x, (count.get(x) ?? 0) + 1);",
    "  }",
    "  const answer = [];",
    "  for (let r = 0; r < k; r++) {",
    "    let best = null;",
    "    for (const [v, c] of count) {",
    "      if (best === null || c > count.get(best)) best = v;",
    "    }",
    "    answer.push(best);",
    "    count.delete(best);",
    "  }",
    "  return answer;",
    "}",
  ],
  ts: [
    "function topKFrequent(nums: number[], k: number): number[] {",
    "  const count = new Map<number, number>();",
    "  for (const x of nums) {",
    "    count.set(x, (count.get(x) ?? 0) + 1);",
    "  }",
    "  const answer: number[] = [];",
    "  for (let r = 0; r < k; r++) {",
    "    let best: number | null = null;",
    "    for (const [v, c] of count) {",
    "      if (best === null || c > count.get(best)!) best = v;",
    "    }",
    "    answer.push(best!);",
    "    count.delete(best!);",
    "  }",
    "  return answer;",
    "}",
  ],
  py: [
    "def top_k_frequent(nums, k):",
    "    count = {}",
    "    for x in nums:",
    "        count[x] = count.get(x, 0) + 1",
    "    answer = []",
    "    for _ in range(k):",
    "        best = max(count, key=count.get)",
    "        answer.append(best)",
    "        del count[best]",
    "    return answer",
  ],
};

/** Pseudocode line (by index) to the listing line that does it. */
const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 6, 7, 10, 12, 15],
  ts: [1, 2, 3, 4, 6, 7, 10, 12, 15],
};

const plural = (n: number, w: string): string => `${n} ${w}${n === 1 ? "" : "s"}`;
const times = (n: number): string => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);

interface Board {
  nums: number[];
  /** how many cells (from the left) have been counted so far */
  counted: number;
  /** running count of each value so far */
  counts: Map<number, number>;
  /** the occurrence number printed under each counted cell */
  under: number[];
  /** selection phase: totals shown under every cell */
  final: boolean;
  picked: number[];
  best: number | null;
  candidate: number | null;
  current: number | null;
}

function frameFor(bd: Board): ArrayFrame {
  const { nums } = bd;
  const states: Record<number, CellState> = {};
  for (let i = 0; i < nums.length; i += 1) {
    const v = nums[i]!;
    let st: CellState = "idle";
    if (!bd.final && i < bd.counted) st = "visited";
    if (bd.final) {
      if (bd.picked.includes(v)) st = "found";
      else if (bd.candidate === v) st = "compare";
      else if (bd.best === v) st = "frontier";
    }
    if (!bd.final && bd.current === i) st = "active";
    states[i] = st;
  }
  const under = bd.final ? nums.map((v) => bd.counts.get(v) ?? 0) : bd.under;
  const bufStates: Record<number, CellState> = {};
  under.forEach((_, s) => {
    bufStates[s] = states[s] === "idle" ? "visited" : states[s]!;
  });
  return {
    kind: "array",
    values: [...nums],
    states,
    pointers: bd.current !== null ? [{ name: "x", index: bd.current }] : [],
    ranges: [],
    reserveBuffer: true,
    buffer: {
      from: 0,
      slots: nums.length,
      values: [...under],
      states: bufStates,
      label: bd.final ? "how often this value appears" : "times seen so far",
    },
  };
}

function panel(bd: Board): AuxPanel[] {
  const rows = [...bd.counts.entries()]
    .filter(([v]) => !bd.picked.includes(v))
    .map(([v, c]) => ({ id: String(v), item: `value ${v}`, cost: times(c) }));
  return [{ kind: "cost", label: "Count of each value", rows }];
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const nums = parsed["values"] as number[];
  const k = parsed["k"] as number;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const bd: Board = {
    nums,
    counted: 0,
    counts: new Map(),
    under: [],
    final: false,
    picked: [],
    best: null,
    candidate: null,
    current: null,
  };
  const distinct = [...new Set(nums)];

  b.emit({
    frame: frameFor(bd),
    aux: panel(bd),
    codeLine: 2,
    narration: `We want the ${plural(k, "value")} that appear most often in these ${nums.length} numbers. First we count how often every value appears; then we take the ${k} biggest counts.`,
    detail:
      "The counting is one pass with a hash map, so it costs O(n). Picking the winners can be done with a heap or by bucketing counts; here we simply take the highest remaining count, k times.",
    phase: "setup",
    isMilestone: true,
  });

  for (let i = 0; i < nums.length; i += 1) {
    const x = nums[i]!;
    const before = bd.counts.get(x) ?? 0;
    bd.counts.set(x, before + 1);
    bd.under.push(before + 1);
    bd.current = i;
    bd.counted = i;
    b.bump("lookups");
    b.emit({
      frame: frameFor(bd),
      aux: panel(bd),
      codeLine: 4,
      narration:
        before === 0
          ? `${x} is new, so it goes into the count with a count of 1.`
          : `We have seen ${x} ${times(before)} before, so its count goes up to ${before + 1}.`,
      phase: "count",
    });
  }
  bd.current = null;
  bd.counted = nums.length;
  bd.final = true;
  b.emit({
    frame: frameFor(bd),
    aux: panel(bd),
    codeLine: 5,
    narration: `Counting is done: ${plural(distinct.length, "different value")}, and every cell now shows how often its value appears.`,
    phase: "counted",
    isMilestone: true,
  });

  for (let round = 1; round <= k; round += 1) {
    bd.best = null;
    bd.candidate = null;
    const remaining = distinct.filter((v) => !bd.picked.includes(v));
    b.emit({
      frame: frameFor(bd),
      aux: panel(bd),
      codeLine: 6,
      narration:
        round === 1
          ? `Round 1 of ${k}: look through the counts for the highest one.`
          : `Round ${round} of ${k}: look through the counts that are left for the highest one.`,
      phase: "pick",
    });
    for (const v of remaining) {
      const c = bd.counts.get(v)!;
      b.bump("comparisons");
      if (bd.best === null) {
        bd.best = v;
        bd.candidate = null;
        b.emit({
          frame: frameFor(bd),
          aux: panel(bd),
          codeLine: 7,
          narration: `${v} appears ${times(c)}. It is the first one we look at, so it is the best so far.`,
          phase: "pick",
        });
        continue;
      }
      const bc = bd.counts.get(bd.best)!;
      bd.candidate = v;
      const beats = c > bc;
      b.emit({
        frame: frameFor(bd),
        aux: panel(bd),
        codeLine: 7,
        narration: beats
          ? `${v} appears ${times(c)}, more than ${bd.best} with ${bc}, so ${v} is the new best.`
          : `${v} appears ${times(c)}, no more than ${bd.best} with ${bc}, so ${bd.best} stays the best.`,
        phase: "pick",
      });
      if (beats) bd.best = v;
      bd.candidate = null;
    }
    const best = bd.best!;
    bd.picked.push(best);
    bd.best = null;
    b.emit({
      frame: frameFor(bd),
      aux: panel(bd),
      codeLine: 8,
      narration: `${best} appears ${times(bd.counts.get(best)!)}, the most of those left, so it joins the answer (${bd.picked.length} of ${k}).`,
      phase: "pick",
      isMilestone: true,
    });
  }

  b.emit({
    frame: frameFor(bd),
    aux: panel(bd),
    codeLine: 9,
    narration: `We have taken ${k} rounds, so the ${plural(k, "most frequent value")} ${k === 1 ? "is" : "are"} ${bd.picked.join(", ")}.`,
    phase: "done",
    isMilestone: true,
  });

  return b.finish(
    "top-k-frequent-elements",
    `[${nums.join(", ")}], k = ${k}`,
    `Top ${k}: [${bd.picked.join(", ")}]`,
  );
}

export const topKFrequentModule: AlgorithmModule = {
  slug: "top-k-frequent-elements",
  inputs: [
    {
      name: "values",
      label: "Numbers",
      kind: "numbers",
      default: "1, 1, 1, 2, 2, 3",
      help: `Up to ${MAX_ITEMS} whole numbers. Repeats are the point.`,
      max: MAX_ITEMS,
    },
    { name: "k", label: "k (how many)", kind: "number", default: 2, min: 1, max: MAX_ITEMS },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const parsed = parseNumberList(raw["values"] ?? "");
    if (!parsed.ok) return { ok: false, error: parsed.error };
    if (parsed.values.length > MAX_ITEMS) {
      return { ok: false, error: `Use at most ${MAX_ITEMS} numbers so every step stays readable.` };
    }
    if (!parsed.values.every((v) => Number.isInteger(v))) {
      return {
        ok: false,
        error: "Use whole numbers like 3 or -7; this question counts exact repeats.",
      };
    }
    const k = Number((raw["k"] ?? "").trim());
    const unique = new Set(parsed.values).size;
    if (!Number.isInteger(k) || k < 1)
      return { ok: false, error: "k must be a whole number, 1 or more." };
    if (k > unique) {
      return {
        ok: false,
        error: `k is ${k} but there are only ${unique} different values, so there is no top ${k}.`,
      };
    }
    return { ok: true, parsed: { values: parsed.values, k } };
  },
  run,
  presets: [
    { label: "Textbook (k = 2)", values: { values: "1, 1, 1, 2, 2, 3", k: "2" } },
    { label: "Single value (k = 1)", values: { values: "5", k: "1" } },
    { label: "A close race (k = 2)", values: { values: "4, 4, 7, 7, 7, 9, 9, 2", k: "2" } },
    { label: "Everything wins (k = all)", values: { values: "3, 1, 2, 1", k: "3" } },
  ],
};

export default topKFrequentModule;
