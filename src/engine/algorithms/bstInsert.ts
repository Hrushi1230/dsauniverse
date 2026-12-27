import { StepBuilder } from "@/engine/builder";
import { showList } from "@/engine/algorithms/listInput";
import {
  growBst,
  isAbove,
  parseInserts,
  treeFrame,
  type TreeVertex,
} from "@/engine/algorithms/treeInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  TreeStageScene,
  ValidationResult,
} from "@/engine/types";

const MAX_VALUES = 8;

const PSEUDOCODE: string[] = [
  "function insert(root, x)",
  "  if root is null, return a new node x",
  "  node <- root",
  "  while node.val is not x",
  "    side <- left if x < node.val, else right",
  "    if node has no child on that side",
  "      put a new node x there",
  "    node <- the child on that side",
  "  return root",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "const make = (val) =>",
    "  ({ val, left: null, right: null });",
    "",
    "function insert(root, x) {",
    "  if (!root) return make(x);",
    "  let node = root;",
    "  while (node.val !== x) {",
    '    const side = x < node.val ? "left" : "right";',
    "    if (!node[side])",
    "      node[side] = make(x);",
    "    node = node[side];",
    "  }",
    "  return root;",
    "}",
  ],
  ts: [
    "type Tree = TreeNode | null;",
    "interface TreeNode {",
    "  val: number;",
    "  left: Tree;",
    "  right: Tree;",
    "}",
    "const make = (val: number): TreeNode =>",
    "  ({ val, left: null, right: null });",
    "",
    "function insert(root: Tree, x: number): TreeNode {",
    "  if (!root) return make(x);",
    "  let node = root;",
    "  while (node.val !== x) {",
    '    const side = x < node.val ? "left" : "right";',
    "    if (!node[side])",
    "      node[side] = make(x);",
    "    node = node[side]!;",
    "  }",
    "  return root;",
    "}",
  ],
  py: [
    "class Node:",
    "    def __init__(self, val):",
    "        self.val = val",
    "        self.left = self.right = None",
    "",
    "def insert(root, x):",
    "    if root is None:",
    "        return Node(x)",
    "    node = root",
    "    while node.val != x:",
    '        side = "left" if x < node.val else "right"',
    "        if getattr(node, side) is None:",
    "            setattr(node, side, Node(x))",
    "        node = getattr(node, side)",
    "    return root",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [4, 5, 6, 7, 8, 9, 10, 11, 13],
  ts: [10, 11, 12, 13, 14, 15, 16, 17, 19],
  py: [6, 8, 9, 10, 11, 12, 13, 14, 15],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const values = parsed["values"] as number[];
  const n = values.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  /** the finished tree: every node's column and level are known, and kept free, from the start */
  const tree = growBst(values);
  const inTree = new Set<string>();
  let twins = 0;

  const frame = (
    stage: string,
    waiting: number,
    node: TreeVertex | null = null,
    fresh: TreeVertex | null = null,
  ): TreeStageScene => {
    const full = treeFrame(
      tree,
      stage,
      (v): CellState =>
        stage === "done"
          ? "found"
          : v === (fresh ?? node)
            ? "active"
            : isAbove(v, fresh ?? node)
              ? "visited"
              : "idle",
      {
        path: (child) => isAbove(child, fresh ?? node),
        shelves: [
          {
            label: "next",
            capacity: n,
            items: values.slice(waiting).map((v, k) => ({
              node: `x${waiting + k}`,
              text: String(v),
              state: k === 0 && stage !== "setup" && stage !== "attach" ? "frontier" : "idle",
            })),
          },
        ],
        readout: [`${inTree.size} ${inTree.size === 1 ? "node" : "nodes"}`],
      },
    );
    const nodes = full.nodes
      .filter((v) => inTree.has(v.id))
      .map((v) => (v.id === fresh?.id ? { ...v, enter: 0 } : v));
    const states: Record<number, CellState> = {};
    [...nodes, ...full.shelves[0]!.items].forEach((v, i) => (states[i] = v.state));
    return {
      ...full,
      nodes,
      edges: full.edges.filter((e) => inTree.has(e.to)),
      states,
    };
  };

  b.emit({
    frame: frame("setup", 0),
    codeLine: 1,
    narration: `Insert ${n === 1 ? "one value" : `${n} values`} one at a time, starting with ${values[0]}.`,
    detail:
      "The rule never changes: everything in the left part of a node is smaller than the node, and everything in the right part is larger.",
    phase: "setup",
    isMilestone: true,
  });
  values.forEach((x, i) => {
    const target = tree.find((v) => v.val === x)!;
    const known = inTree.has(target.id);
    if (i === 0) {
      inTree.add(target.id);
      b.emit({
        frame: frame("attach", 1, null, target),
        codeLine: 2,
        narration: `The tree is empty, so ${x} becomes the root.`,
        phase: "attach",
        isMilestone: true,
      });
      return;
    }
    let node = tree[0]!;
    while (node.val !== x) {
      const left = x < node.val;
      const child = left ? node.left : node.right;
      const there = child !== null && inTree.has(child.id);
      b.bump("comparisons");
      b.emit({
        frame: frame("compare", i, node),
        codeLine: 5,
        narration: `${x} is ${left ? "smaller" : "larger"} than ${node.val}, so go ${left ? "left" : "right"}${
          there ? "." : ", where the place is free."
        }`,
        ...(i === 1 && node === tree[0]
          ? {
              detail: `Everything on the ${left ? "right" : "left"} of ${node.val} is ruled out by this one comparison.`,
            }
          : {}),
        phase: "compare",
      });
      if (!there) break;
      node = child;
    }
    if (known) {
      twins += 1;
      b.bump("comparisons");
      b.emit({
        frame: frame("twin", i, target),
        codeLine: 4,
        narration: `${x} is already in the tree, so nothing is added.`,
        detail:
          "A search tree used as a set keeps each value once. Trees that allow repeats must pick one side for equal values and stick to it.",
        phase: "twin",
        isMilestone: true,
      });
      return;
    }
    inTree.add(target.id);
    b.emit({
      frame: frame("attach", i + 1, null, target),
      codeLine: 7,
      narration: `Attach ${x} as the ${x < node.val ? "left" : "right"} child of ${node.val}.`,
      phase: "attach",
      isMilestone: true,
    });
  });
  const levels = Math.max(...tree.map((v) => v.level)) + 1;
  const sorted = tree.map((v) => v.val).sort((x, y) => x - y);
  b.emit({
    frame: frame("done", n),
    codeLine: 9,
    narration: `All values are in, on ${levels} ${levels === 1 ? "level" : "levels"}. Read from left to right they are sorted: ${sorted.join(", ")}.`,
    ...(levels === tree.length && levels > 2
      ? {
          detail:
            "Every value went to the same side of the last one, so the tree is only a long chain. Searching it is as slow as searching a list.",
        }
      : {}),
    phase: "done",
    isMilestone: true,
  });
  return b.finish(
    "bst-insert",
    showList(values),
    `${tree.length} ${tree.length === 1 ? "node" : "nodes"} on ${levels} ${levels === 1 ? "level" : "levels"}${
      twins > 0 ? `, ${twins} repeated` : ""
    }`,
  );
}

export const bstInsertModule: AlgorithmModule = {
  slug: "bst-insert",
  inputs: [
    {
      name: "values",
      label: "Values to insert, in order",
      kind: "numbers",
      default: "50, 30, 70, 20, 40, 60",
      help: `1 to ${MAX_VALUES} whole numbers from -99 to 99. The tree may have at most 5 levels.`,
      max: MAX_VALUES,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseInserts(raw["values"] ?? "", MAX_VALUES);
    return list.ok ? { ok: true, parsed: { values: list.values } } : list;
  },
  run,
  presets: [
    { label: "Balanced tree", values: { values: "50, 30, 70, 20, 40, 60" } },
    { label: "Sorted input makes a chain", values: { values: "10, 20, 30, 40, 50" } },
    { label: "A zigzag", values: { values: "50, 20, 40, 30" } },
    { label: "A value twice", values: { values: "8, 3, 10, 3, 9" } },
    { label: "One value", values: { values: "5" } },
  ],
};

export default bstInsertModule;
