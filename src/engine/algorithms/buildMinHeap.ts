import { StepBuilder } from "@/engine/builder";
import { NODE_MAX, NODE_MIN, showList } from "@/engine/algorithms/listInput";
import { count, parseRow } from "@/engine/algorithms/rowInput";
import { buildTree, treeFrame } from "@/engine/algorithms/treeInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  TreeStageScene,
  ValidationResult,
} from "@/engine/types";

/** Three full levels. */
const MAX_ITEMS = 7;

const PSEUDOCODE: string[] = [
  "function buildHeap(nums)",
  "  heap <- empty",
  "  for each x in nums",
  "    add x at the end of heap; i <- last index",
  "    while i > 0 and the parent of i is larger",
  "      swap heap[i] with its parent",
  "      i <- index of the parent",
  "  return heap",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function buildHeap(nums) {",
    "  const heap = [];",
    "  const up = (i) => Math.floor((i - 1) / 2);",
    "  for (const x of nums) {",
    "    let i = heap.push(x) - 1;",
    "    while (i > 0 && heap[up(i)] > x) {",
    "      heap[i] = heap[up(i)];",
    "      heap[up(i)] = x;",
    "      i = up(i);",
    "    }",
    "  }",
    "  return heap;",
    "}",
  ],
  ts: [
    "function buildHeap(nums: number[]): number[] {",
    "  const heap: number[] = [];",
    "  const up = (i: number) => Math.floor((i - 1) / 2);",
    "  for (const x of nums) {",
    "    let i = heap.push(x) - 1;",
    "    while (i > 0 && heap[up(i)]! > x) {",
    "      heap[i] = heap[up(i)]!;",
    "      heap[up(i)] = x;",
    "      i = up(i);",
    "    }",
    "  }",
    "  return heap;",
    "}",
  ],
  py: [
    "def build_heap(nums):",
    "    heap = []",
    "    for x in nums:",
    "        heap.append(x)",
    "        i = len(heap) - 1",
    "        while i > 0 and heap[(i - 1) // 2] > x:",
    "            p = (i - 1) // 2",
    "            heap[i], heap[p] = heap[p], heap[i]",
    "            i = p",
    "    return heap",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 4, 5, 6, 8, 9, 12],
  ts: [1, 2, 4, 5, 6, 8, 9, 12],
  py: [1, 2, 3, 4, 6, 8, 9, 10],
};

const up = (i: number): number => Math.floor((i - 1) / 2);

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const nums = parsed["nums"] as number[];
  const n = nums.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  /** the places never move; `at[place]` is the index in `nums` of the number standing there */
  const places = buildTree(nums);
  const at: number[] = [];

  const frame = (
    stage: string,
    readout: string,
    i: number | null = null,
    parent: number | null = null,
  ): TreeStageScene => {
    const stateOf = (place: number): CellState =>
      stage === "done" ? "found" : place === i ? "active" : place === parent ? "frontier" : "idle";
    const full = treeFrame(places, stage, (v) => stateOf(places.indexOf(v)));
    const nodes = full.nodes.slice(0, at.length).map((v, place) => ({
      ...v,
      id: `h${at[place]}`,
      text: String(nums[at[place]!]),
      badge: String(place),
      ...(stage === "append" && place === i ? { enter: 0 } : {}),
    }));
    const waiting = nums.slice(at.length).map((value, w) => ({
      node: `h${at.length + w}`,
      text: String(value),
      state: "idle" as CellState,
    }));
    const states: Record<number, CellState> = {};
    [...nodes, ...waiting].forEach((v, k) => (states[k] = v.state));
    return {
      ...full,
      nodes,
      edges: nodes.slice(1).map((v, k) => {
        const place = k + 1;
        const lit = parent !== null && place === Math.max(i!, parent);
        return {
          id: `place-${place}`,
          from: nodes[up(place)]!.id,
          to: v.id,
          tone: lit ? ("path" as const) : ("idle" as const),
        };
      }),
      shelves: [
        { label: "nums", capacity: n, items: waiting },
        {
          label: "heap",
          capacity: n,
          items: nodes.map((v) => ({ node: v.id, text: v.text, state: v.state })),
        },
      ],
      readout: [readout],
      states,
    };
  };

  b.emit({
    frame: frame("setup", "empty heap"),
    codeLine: 2,
    narration:
      n === 1
        ? "Begin with an empty heap. One number waits to be inserted."
        : `Begin with an empty heap. ${n} numbers wait to be inserted, one at a time.`,
    detail:
      "The tree and the array below it are the same heap. The number beside each node is its index in the array.",
    phase: "setup",
    isMilestone: true,
  });
  for (const [turn, x] of nums.entries()) {
    at.push(turn);
    let i = turn;
    b.bump("numbers inserted");
    b.emit({
      frame: frame("append", `i = ${i}`, i),
      codeLine: 4,
      narration:
        i === 0
          ? `Insert ${x}. The heap was empty, so ${x} is the root, index 0.`
          : `Insert ${x} at the end of the heap, index ${i}.`,
      ...(i === 1
        ? {
            detail:
              "The end is the only place that leaves no gap in the array. Only the way up to the root can be out of order now.",
          }
        : {}),
      phase: "append",
      isMilestone: true,
    });
    while (i > 0) {
      const p = up(i);
      const above = nums[at[p]!]!;
      const fits = above <= x;
      b.bump("comparisons");
      b.emit({
        frame: frame("compare", `parent of ${i} is ${p}`, i, p),
        codeLine: 5,
        narration: !fits
          ? `Its parent, ${above}, is larger than ${x}, so ${x} must rise.`
          : above === x
            ? `Its parent is ${above} as well, so ${x} stays at index ${i}.`
            : `Its parent, ${above}, is smaller than ${x}, so ${x} stays at index ${i}.`,
        phase: "compare",
      });
      if (fits) break;
      [at[i], at[p]] = [at[p]!, at[i]!];
      b.bump("swaps");
      b.emit({
        frame: frame("swap", `i = ${p}`, p, i),
        codeLine: 6,
        narration:
          p === 0
            ? `Swap them: ${x} rises to index 0, the root, and ${above} drops to index ${i}.`
            : `Swap them: ${x} rises to index ${p} and ${above} drops to index ${i}.`,
        phase: "swap",
        isMilestone: true,
      });
      i = p;
    }
  }
  const out = at.map((id) => nums[id]!);
  const inOrder = out.every((v, i) => i === 0 || out[i - 1]! <= v);
  b.emit({
    frame: frame("done", `${count(n, "number")}`),
    codeLine: 8,
    narration: `No parent is larger than its child, so return ${out.join(", ")}.`,
    detail: inOrder
      ? "This heap happens to be sorted. That is not needed: only each parent and child must be in order."
      : "The heap is not sorted, and it need not be. Only each parent and child must be in order, which is enough to keep the smallest at the root.",
    phase: "done",
    isMilestone: true,
  });
  return b.finish("build-min-heap", showList(nums), `Heap: ${showList(out)}`);
}

export const buildMinHeapModule: AlgorithmModule = {
  slug: "build-min-heap",
  inputs: [
    {
      name: "nums",
      label: "Numbers to insert, in order",
      kind: "numbers",
      default: "5, 3, 8, 1",
      help: `Up to ${MAX_ITEMS} whole numbers from ${NODE_MIN} to ${NODE_MAX}.`,
      max: MAX_ITEMS,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["nums"] ?? "", { max: MAX_ITEMS, low: NODE_MIN, high: NODE_MAX });
    return row.ok ? { ok: true, parsed: { nums: row.values } } : row;
  },
  run,
  cost: { time: "O(n log n)", space: "O(n)" },
  presets: [
    { label: "Rises twice", values: { nums: "5, 3, 8, 1" } },
    { label: "Falling: most swaps", values: { nums: "7, 6, 5, 4, 3, 2, 1" } },
    { label: "Rising: no swap", values: { nums: "1, 2, 3, 4, 5" } },
    { label: "Equal numbers", values: { nums: "4, 2, 4, 2" } },
    { label: "One number", values: { nums: "9" } },
  ],
};

export default buildMinHeapModule;
