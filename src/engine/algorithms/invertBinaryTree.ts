import { StepBuilder } from "@/engine/builder";
import {
  buildTree,
  childrenOf,
  levelOrderItems,
  MAX_TREE_NODES,
  parseTree,
  showItems,
  treeFrame,
  TREE_HELP,
  type TreeItems,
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

const PSEUDOCODE: string[] = [
  "function invertTree(node)",
  "  if node is null, return null",
  "  swap node.left and node.right",
  "  invertTree(node.left)",
  "  invertTree(node.right)",
  "  return node",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function invertTree(node) {",
    "  if (!node) return null;",
    "  const { left, right } = node;",
    "  node.left = right;",
    "  node.right = left;",
    "  invertTree(node.left);",
    "  invertTree(node.right);",
    "  return node;",
    "}",
  ],
  ts: [
    "function invertTree(",
    "  node: TreeNode | null,",
    "): TreeNode | null {",
    "  if (!node) return null;",
    "  const { left, right } = node;",
    "  node.left = right;",
    "  node.right = left;",
    "  invertTree(node.left);",
    "  invertTree(node.right);",
    "  return node;",
    "}",
  ],
  py: [
    "def invert_tree(node):",
    "    if not node:",
    "        return None",
    "    node.left, node.right = node.right, node.left",
    "    invert_tree(node.left)",
    "    invert_tree(node.right)",
    "    return node",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 4, 6, 7, 8],
  ts: [1, 4, 6, 8, 9, 10],
  py: [1, 2, 4, 5, 6, 7],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const items = parsed["root"] as TreeItems;
  const nodes = buildTree(items);
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const finished = new Set<TreeVertex>();
  let now: TreeVertex | null = null;
  let swaps = 0;

  const frame = (stage: string): TreeStageScene =>
    treeFrame(
      nodes,
      stage,
      (v): CellState =>
        stage === "done"
          ? "found"
          : v === now
            ? "active"
            : now && v.parent === now
              ? "frontier"
              : finished.has(v)
                ? "visited"
                : "idle",
      { readout: [`swaps ${swaps}`] },
    );

  if (nodes.length === 0) {
    b.emit({
      frame: frame("done"),
      codeLine: 2,
      narration: "The tree is empty, and an empty tree is its own mirror image.",
      phase: "done",
      isMilestone: true,
    });
    return b.finish("invert-binary-tree", "[]", "Inverted: []");
  }
  b.emit({
    frame: frame("setup"),
    codeLine: 1,
    narration: "To mirror the whole tree, swap the two children of every node.",
    detail:
      "Each swap is a local move: two arrows trade places, and everything hanging below a child travels with it.",
    phase: "setup",
    isMilestone: true,
  });

  const visit = (v: TreeVertex, codeLine: number): void => {
    now = v;
    const kids = childrenOf(v);
    b.bump("nodes visited");
    if (kids.length === 0) {
      b.emit({
        frame: frame("leaf"),
        codeLine,
        narration: `${v.val} has no children, so there is nothing to swap here.`,
        phase: "leaf",
      });
      finished.add(v);
      return;
    }
    const wasLeft = v.left;
    b.emit({
      frame: frame("look"),
      codeLine,
      narration:
        kids.length === 2
          ? `At ${v.val}: ${v.left!.val} is on the left and ${v.right!.val} is on the right.`
          : `At ${v.val}: ${kids[0]!.val} is on the ${wasLeft ? "left" : "right"} and the other side is empty.`,
      phase: "look",
    });
    [v.left, v.right] = [v.right, v.left];
    swaps += 1;
    b.bump("swaps");
    const heavy = kids.some((k) => childrenOf(k).length > 0);
    b.emit({
      frame: frame("swap"),
      codeLine: 3,
      narration:
        kids.length === 2
          ? `${v.left!.val} and ${v.right!.val} trade places${heavy ? ", and their subtrees travel with them" : ""}.`
          : `${kids[0]!.val} moves to the ${wasLeft ? "right" : "left"} side${heavy ? " and takes its subtree along" : ""}.`,
      phase: "swap",
      isMilestone: true,
    });
    finished.add(v);
    if (v.left) visit(v.left, 4);
    if (v.right) visit(v.right, 5);
  };
  visit(nodes[0]!, 1);
  now = null;
  const out = showItems(levelOrderItems(nodes[0]!));
  b.emit({
    frame: frame("done"),
    codeLine: 6,
    narration: `Every node has been handled: left and right have traded places in the whole tree.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("invert-binary-tree", showItems(items), `Inverted: ${out}`);
}

export const invertBinaryTreeModule: AlgorithmModule = {
  slug: "invert-binary-tree",
  inputs: [
    {
      name: "root",
      label: "Tree",
      kind: "numbers",
      default: "4, 2, 7, 1, 3, 6, 9",
      help: TREE_HELP,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const tree = parseTree(raw["root"] ?? "", MAX_TREE_NODES);
    return tree.ok ? { ok: true, parsed: { root: tree.items } } : tree;
  },
  run,
  cost: { time: "O(n)", space: "O(h)" },
  presets: [
    { label: "Full tree", values: { root: "4, 2, 7, 1, 3, 6, 9" } },
    { label: "Three nodes", values: { root: "2, 1, 3" } },
    { label: "Uneven sides", values: { root: "5, 3, 8, 1, 4, null, null, null, 2" } },
    { label: "One-sided chain", values: { root: "1, 2, null, 3, null, 4" } },
    { label: "Empty tree", values: { root: "" } },
  ],
};

export default invertBinaryTreeModule;
