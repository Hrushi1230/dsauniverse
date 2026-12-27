import { StepBuilder } from "@/engine/builder";
import { parseNodes, showList, NODE_MAX, NODE_MIN } from "@/engine/algorithms/listInput";
import { buildTree, treeFrame } from "@/engine/algorithms/treeInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  TreeStageScene,
  ValidationResult,
} from "@/engine/types";

/** With the new one that is eight nodes: four levels, and a row that fits a phone. */
const MAX_HEAP = 7;

const PSEUDOCODE: string[] = [
  "function insert(heap, x)",
  "  add x at the end of heap",
  "  i <- last index",
  "  while i > 0",
  "    parent <- floor((i - 1) / 2)",
  "    if heap[parent] <= heap[i], stop",
  "    swap heap[parent] and heap[i]",
  "    i <- parent",
  "  return heap",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function insert(heap, x) {",
    "  heap.push(x);",
    "  let i = heap.length - 1;",
    "  while (i > 0) {",
    "    const p = Math.floor((i - 1) / 2);",
    "    if (heap[p] <= heap[i]) break;",
    "    [heap[p], heap[i]] = [heap[i], heap[p]];",
    "    i = p;",
    "  }",
    "  return heap;",
    "}",
  ],
  ts: [
    "function insert(heap: number[], x: number): number[] {",
    "  heap.push(x);",
    "  let i = heap.length - 1;",
    "  while (i > 0) {",
    "    const p = Math.floor((i - 1) / 2);",
    "    if (heap[p]! <= heap[i]!) break;",
    "    [heap[p], heap[i]] = [heap[i]!, heap[p]!];",
    "    i = p;",
    "  }",
    "  return heap;",
    "}",
  ],
  py: [
    "def insert(heap, x):",
    "    heap.append(x)",
    "    i = len(heap) - 1",
    "    while i > 0:",
    "        p = (i - 1) // 2",
    "        if heap[p] <= heap[i]:",
    "            break",
    "        heap[p], heap[i] = heap[i], heap[p]",
    "        i = p",
    "    return heap",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 7, 8, 10],
  ts: [1, 2, 3, 4, 5, 6, 7, 8, 10],
  py: [1, 2, 3, 4, 5, 6, 8, 9, 10],
};

const up = (i: number): number => Math.floor((i - 1) / 2);

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const start = parsed["heap"] as number[];
  const x = parsed["x"] as number;
  const n = start.length;
  const all = [...start, x];
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  /** the places never move; `at[place]` is the value standing there */
  const places = buildTree(all);
  const at = start.map((_, i) => i);

  const frame = (
    stage: string,
    readout: string,
    i: number | null = null,
    other: number | null = null,
  ): TreeStageScene => {
    const stateOf = (place: number): CellState =>
      stage === "done" ? "found" : place === i ? "active" : place === other ? "frontier" : "idle";
    const full = treeFrame(places, stage, (v) => stateOf(places.indexOf(v)));
    const used = at.length;
    const fresh = stage === "append";
    const nodes = full.nodes.slice(0, used).map((v, place) => ({
      ...v,
      id: `h${at[place]}`,
      text: String(all[at[place]!]),
      badge: String(place),
      ...(fresh && place === n ? { enter: 0 } : {}),
    }));
    const waiting = used === n;
    const newcomer: CellState = stage === "setup" ? "active" : "idle";
    const states: Record<number, CellState> = {};
    nodes.forEach((v, k) => (states[k] = v.state));
    if (waiting) states[n] = newcomer;
    return {
      ...full,
      nodes,
      edges: nodes.slice(1).map((v, k) => {
        const place = k + 1;
        const lit = i !== null && other !== null && place === Math.max(i, other);
        return {
          id: `place-${place}`,
          from: nodes[up(place)]!.id,
          to: v.id,
          tone: lit ? ("path" as const) : ("idle" as const),
        };
      }),
      shelves: [
        {
          label: "new",
          capacity: 1,
          items: waiting ? [{ node: `h${n}`, text: String(x), state: newcomer }] : [],
        },
        {
          label: "array",
          capacity: n + 1,
          items: nodes.map((v) => ({ node: v.id, text: v.text, state: v.state })),
        },
      ],
      readout: [readout],
      states,
    };
  };

  b.emit({
    frame: frame("setup", "parent <= child"),
    codeLine: 1,
    narration:
      n === 0
        ? `The heap is empty and ${x} is about to be inserted.`
        : `In this heap no parent is larger than its children. Now insert ${x}.`,
    detail:
      "The tree is only a way of looking at the array. The number beside each node is its index, and the parent of index i is at (i - 1) / 2, rounded down.",
    phase: "setup",
    isMilestone: true,
  });
  at.push(n);
  let i = n;
  b.emit({
    frame: frame("append", `i = ${i}`, i),
    codeLine: 2,
    narration: `Add ${x} at the end, index ${i}, which is the next free place in the tree.`,
    detail:
      "The end is the only place that keeps the tree free of gaps. The order may be wrong now, but only between this node and its parent.",
    phase: "append",
    isMilestone: true,
  });
  let swaps = 0;
  while (i > 0) {
    const p = up(i);
    const above = all[at[p]!]!;
    b.bump("comparisons");
    const fits = above <= x;
    b.emit({
      frame: frame("compare", `parent of ${i} is ${p}`, i, p),
      codeLine: 6,
      narration: fits
        ? above === x
          ? `Its parent is ${above} as well, so ${x} may stay here.`
          : `Its parent, ${above}, is smaller than ${x}, so ${x} may stay here.`
        : `Its parent, ${above}, is larger than ${x}, so they are in the wrong order.`,
      phase: "compare",
      isMilestone: fits,
    });
    if (fits) break;
    [at[i], at[p]] = [at[p]!, at[i]!];
    swaps += 1;
    b.bump("swaps");
    b.emit({
      frame: frame("swap", `i = ${p}`, p, i),
      codeLine: 7,
      narration: `Swap them: ${x} rises to index ${p} and ${above} drops to index ${i}.`,
      ...(swaps === 1
        ? {
            detail: `The other child of index ${p}, if there is one, needs no check. It was not smaller than ${above}, so it is larger than ${x} too.`,
          }
        : {}),
      phase: "swap",
      isMilestone: true,
    });
    i = p;
  }
  const out = at.map((id) => all[id]!);
  b.emit({
    frame: frame("done", `smallest ${out[0]}`),
    codeLine: 9,
    narration:
      i === 0
        ? `${x} is at the root, so the heap is in order and ${x} is its smallest value.`
        : `The heap is in order again, and its smallest value, ${out[0]}, is still at the root.`,
    detail: `At most one swap per level was possible, so even a heap of a million values needs no more than 20.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("heap-insert", `${showList(start)}, insert ${x}`, `Heap: ${showList(out)}`);
}

export const heapInsertModule: AlgorithmModule = {
  slug: "heap-insert",
  inputs: [
    {
      name: "heap",
      label: "Min-heap, as an array",
      kind: "numbers",
      default: "2, 5, 4, 9, 7, 8",
      help: `Up to ${MAX_HEAP} whole numbers from ${NODE_MIN} to ${NODE_MAX}. No parent may be larger than its child.`,
      max: MAX_HEAP,
    },
    {
      name: "x",
      label: "Value to insert",
      kind: "number",
      default: 1,
      min: NODE_MIN,
      max: NODE_MAX,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseNodes(raw["heap"] ?? "", MAX_HEAP, "heap");
    if (!list.ok) return list;
    const wrong = list.values.findIndex((v, i) => i > 0 && list.values[up(i)]! > v);
    if (wrong > 0)
      return {
        ok: false,
        error: `That is not a min-heap: ${list.values[wrong]} at index ${wrong} is smaller than its parent, ${list.values[up(wrong)]}.`,
      };
    const text = (raw["x"] ?? "").trim();
    const x = Number(text);
    if (text === "" || !Number.isInteger(x) || x < NODE_MIN || x > NODE_MAX)
      return { ok: false, error: `Insert a whole number from ${NODE_MIN} to ${NODE_MAX}.` };
    return { ok: true, parsed: { heap: list.values, x: x + 0 } };
  },
  run,
  presets: [
    { label: "Rises to the root", values: { heap: "2, 5, 4, 9, 7, 8", x: "1" } },
    { label: "Stops halfway", values: { heap: "10, 20, 30, 40, 50, 60, 70", x: "15" } },
    { label: "Stays at the bottom", values: { heap: "1, 3, 2", x: "9" } },
    { label: "Equal to its parent", values: { heap: "4, 6", x: "4" } },
    { label: "Empty heap", values: { heap: "", x: "5" } },
  ],
};

export default heapInsertModule;
