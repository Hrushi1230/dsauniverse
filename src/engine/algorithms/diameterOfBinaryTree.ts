import { StepBuilder } from "@/engine/builder";
import {
  BUILD_BY_LANG,
  buildTree,
  isAbove,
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
  "function diameterOfBinaryTree(root)",
  "  best <- 0",
  "  function height(node)",
  "    if node is null, return 0",
  "    left <- height(node.left)",
  "    right <- height(node.right)",
  "    best <- max(best, left + right)",
  "    return 1 + max(left, right)",
  "  height(root)",
  "  return best",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function diameterOfBinaryTree(root) {",
    "  let best = 0;",
    "  const height = (node) => {",
    "    if (!node) return 0;",
    "    const left = height(node.left);",
    "    const right = height(node.right);",
    "    best = Math.max(best, left + right);",
    "    return 1 + Math.max(left, right);",
    "  };",
    "  height(build(root));",
    "  return best;",
    "}",
    ...BUILD_BY_LANG.js,
  ],
  ts: [
    "function diameterOfBinaryTree(root: Item[]) {",
    "  let best = 0;",
    "  function height(node: TreeNode | null): number {",
    "    if (!node) return 0;",
    "    const left = height(node.left);",
    "    const right = height(node.right);",
    "    best = Math.max(best, left + right);",
    "    return 1 + Math.max(left, right);",
    "  }",
    "  height(build(root));",
    "  return best;",
    "}",
    ...BUILD_BY_LANG.ts,
  ],
  py: [
    "def diameter_of_binary_tree(root):",
    "    best = 0",
    "    def height(node):",
    "        nonlocal best",
    "        if not node:",
    "            return 0",
    "        left = height(node.left)",
    "        right = height(node.right)",
    "        best = max(best, left + right)",
    "        return 1 + max(left, right)",
    "    height(build(root))",
    "    return best",
    ...BUILD_BY_LANG.py,
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 7, 8, 10, 11],
  ts: [1, 2, 3, 4, 5, 6, 7, 8, 10, 11],
  py: [1, 2, 3, 5, 7, 8, 9, 10, 11, 12],
};

const edges = (n: number): string => `${n} ${n === 1 ? "edge" : "edges"}`;

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const items = parsed["root"] as TreeItems;
  const nodes = buildTree(items);
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const height = new Map<TreeVertex, number>();
  let now: TreeVertex | null = null;
  let best = 0;
  let bestAt: TreeVertex | null = null;

  /** the nodes of the longest path that turns at `top`: its deepest chain on each side */
  const pathThrough = (top: TreeVertex): Set<TreeVertex> => {
    const out = new Set([top]);
    for (const start of [top.left, top.right]) {
      let v = start;
      while (v) {
        out.add(v);
        const l = v.left ? height.get(v.left)! : 0;
        const r = v.right ? height.get(v.right)! : 0;
        v = l >= r ? v.left : v.right;
      }
    }
    return out;
  };

  const frame = (stage: string, sum: string): TreeStageScene => {
    const done = stage === "done";
    const path = done ? pathThrough(bestAt!) : stage === "turn" ? pathThrough(now!) : null;
    return treeFrame(
      nodes,
      stage,
      (v): CellState =>
        done
          ? path!.has(v)
            ? "found"
            : "visited"
          : v === now
            ? "active"
            : height.has(v)
              ? "visited"
              : isAbove(v, now)
                ? "frontier"
                : "idle",
      {
        badge: (v) => (height.has(v) ? String(height.get(v)) : undefined),
        path: (child) => path !== null && path.has(child) && path.has(child.parent!),
        readout: [`best ${best}`, sum],
      },
    );
  };

  b.emit({
    frame: frame("setup", "path = left + right"),
    codeLine: 2,
    narration:
      "Every path has one highest node, so ask each node for the longest path that turns there.",
    detail:
      "That path goes down as far as possible on the left and on the right. Its number of edges is the left height plus the right height, so one trip that collects heights is enough.",
    phase: "setup",
    isMilestone: true,
  });
  const visit = (v: TreeVertex, codeLine: number): number => {
    now = v;
    b.bump("calls");
    b.emit({
      frame: frame("down", "path = left + right"),
      codeLine,
      narration: v.parent
        ? `Go down to ${v.val}, the ${v === v.parent.left ? "left" : "right"} child of ${v.parent.val}, to get its height.`
        : `Start at the root, ${v.val}: it needs the heights of both sides first.`,
      phase: "down",
    });
    const left = v.left ? visit(v.left, 5) : 0;
    const right = v.right ? visit(v.right, 6) : 0;
    now = v;
    const record = left + right > best;
    if (record || !bestAt) bestAt = v;
    best = Math.max(best, left + right);
    height.set(v, 1 + Math.max(left, right));
    b.emit({
      frame: frame("turn", `${left} + ${right} = ${left + right}`),
      codeLine: 7,
      narration:
        !v.left && !v.right
          ? `${v.val} is a leaf: no path turns here, and it hands height 1 up.`
          : `Turning at ${v.val}: ${left} down the left plus ${right} down the right is ${edges(left + right)}${
              record ? ", a new best" : `, which does not beat ${best}`
            }.`,
      detail: `${v.val} hands its own height up: 1 + max(${left}, ${right}) = ${height.get(v)}. Only the taller side can be part of a path that turns higher up.`,
      phase: "turn",
      isMilestone: record,
    });
    return height.get(v)!;
  };
  visit(nodes[0]!, 9);
  now = null;
  const top = bestAt!;
  b.emit({
    frame: frame("done", `turns at ${top.val}`),
    codeLine: 10,
    narration:
      best === 0
        ? "A single node has no edges, so the diameter is 0."
        : `The longest path turns at ${top.val} and has ${edges(best)}: return ${best}.`,
    ...(top !== nodes[0]
      ? {
          detail:
            "The longest path does not pass through the root here, which is why every node had to be asked.",
        }
      : {}),
    phase: "done",
    isMilestone: true,
  });
  return b.finish("diameter-of-binary-tree", showItems(items), `Diameter = ${best}`);
}

export const diameterOfBinaryTreeModule: AlgorithmModule = {
  slug: "diameter-of-binary-tree",
  inputs: [
    { name: "root", label: "Tree", kind: "numbers", default: "1, 2, 3, 4, 5", help: TREE_HELP },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const tree = parseTree(raw["root"] ?? "", MAX_TREE_NODES);
    if (!tree.ok) return tree;
    if (tree.items.length === 0) return { ok: false, error: "The tree needs at least one node." };
    return { ok: true, parsed: { root: tree.items } };
  },
  run,
  presets: [
    { label: "Through the root", values: { root: "1, 2, 3, 4, 5" } },
    {
      label: "Not through the root",
      values: { root: "1, 2, null, 3, 4, 5, null, null, 6, 7" },
    },
    { label: "Both sides deep", values: { root: "1, 2, 3, 4, 5, null, null, 6, 7" } },
    { label: "One-sided chain", values: { root: "1, null, 2, null, 3, null, 4" } },
    { label: "One node", values: { root: "1" } },
  ],
};

export default diameterOfBinaryTreeModule;
