import { StepBuilder } from "@/engine/builder";
import {
  buildTree,
  childrenOf,
  parseTree,
  showItems,
  showValues,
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

const MAX_NODES = 8;

const PSEUDOCODE: string[] = [
  "function levelOrder(root)",
  "  if root is null, return an empty list",
  "  queue <- [root]; order <- []",
  "  while queue is not empty",
  "    node <- take the front of queue",
  "    add node.val to order",
  "    add its left child, then its right child, to the back",
  "  return order",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function levelOrder(root) {",
    "  if (!root) return [];",
    "  const queue = [root], order = [];",
    "  while (queue.length > 0) {",
    "    const node = queue.shift();",
    "    order.push(node.val);",
    "    if (node.left) queue.push(node.left);",
    "    if (node.right) queue.push(node.right);",
    "  }",
    "  return order;",
    "}",
  ],
  ts: [
    "function levelOrder(root: TreeNode | null): number[] {",
    "  if (!root) return [];",
    "  const queue = [root], order: number[] = [];",
    "  while (queue.length > 0) {",
    "    const node = queue.shift()!;",
    "    order.push(node.val);",
    "    if (node.left) queue.push(node.left);",
    "    if (node.right) queue.push(node.right);",
    "  }",
    "  return order;",
    "}",
  ],
  py: [
    "from collections import deque",
    "",
    "def level_order(root):",
    "    if root is None:",
    "        return []",
    "    queue, order = deque([root]), []",
    "    while queue:",
    "        node = queue.popleft()",
    "        order.append(node.val)",
    "        if node.left:",
    "            queue.append(node.left)",
    "        if node.right:",
    "            queue.append(node.right)",
    "    return order",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 7, 10],
  ts: [1, 2, 3, 4, 5, 6, 7, 10],
  py: [3, 5, 6, 7, 8, 9, 10, 14],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const items = parsed["root"] as TreeItems;
  const nodes = buildTree(items);
  const n = nodes.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const queue = nodes.slice(0, 1);
  const order: TreeVertex[] = [];
  let now: TreeVertex | null = null;
  /* nodes are listed level by level, so after i of them the queue holds the children seen so far */
  const widest = Math.max(
    1,
    ...nodes.map((_, i) => nodes.filter((v, k) => k > i && nodes.indexOf(v.parent!) <= i).length),
  );

  const frame = (stage: string): TreeStageScene => {
    const done = stage === "done";
    const stateOf = (v: TreeVertex): CellState =>
      done
        ? "found"
        : v === now
          ? "active"
          : queue.includes(v)
            ? "frontier"
            : order.includes(v)
              ? "visited"
              : "idle";
    const tile = (v: TreeVertex) => ({ node: v.id, text: String(v.val), state: stateOf(v) });
    return treeFrame(nodes, stage, stateOf, {
      ladder: n > 0,
      path: (child) => stage === "join" && child.parent === now,
      shelves:
        n === 0
          ? []
          : [
              { label: "queue", capacity: widest, items: queue.map(tile) },
              { label: "order", capacity: n, items: order.map(tile) },
            ],
      readout: [`${order.length} of ${n} visited`],
    });
  };

  if (n === 0) {
    b.emit({
      frame: frame("done"),
      codeLine: 2,
      narration: "The tree is empty, so there is nothing to visit.",
      phase: "done",
      isMilestone: true,
    });
    return b.finish("level-order", "[]", "[]");
  }
  b.emit({
    frame: frame("setup"),
    codeLine: 3,
    narration: `Put the root, ${nodes[0]!.val}, in the queue. It is the only node on level 1.`,
    detail:
      "The queue is a waiting line. A node is visited when it reaches the front, and its children go to the very back. So nobody on the next level can be served before everybody on this one.",
    phase: "setup",
    isMilestone: true,
  });
  while (queue.length > 0) {
    now = queue.shift()!;
    order.push(now);
    b.bump("nodes visited");
    const first = order.length === 1 || order[order.length - 2]!.level < now.level;
    b.emit({
      frame: frame("take"),
      codeLine: 5,
      narration: `Take ${now.val} from the front of the queue and visit it${
        first ? `, the first on level ${now.level + 1}` : ""
      }.`,
      phase: "take",
      isMilestone: first,
    });
    const kids = childrenOf(now);
    if (kids.length === 0) continue;
    queue.push(...kids);
    b.emit({
      frame: frame("join"),
      codeLine: 7,
      narration: `${showValues(kids)} ${kids.length === 1 ? "is the child" : "are the children"} of ${now.val} and ${
        kids.length === 1 ? "goes" : "go"
      } to the back of the queue.`,
      ...(order.length === 1
        ? {
            detail:
              "With a stack instead of a queue these children would be served straight away, and the walk would dive down one side. The waiting line is what keeps it level by level.",
          }
        : {}),
      phase: "join",
    });
  }
  now = null;
  const out = order.map((v) => v.val);
  b.emit({
    frame: frame("done"),
    codeLine: 8,
    narration: `The queue is empty. Level by level the tree reads ${out.join(", ")}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("level-order", showItems(items), showItems(out));
}

export const levelOrderModule: AlgorithmModule = {
  slug: "level-order",
  inputs: [
    {
      name: "root",
      label: "Tree",
      kind: "numbers",
      default: "8, 3, 10, 1, 6, null, 14",
      help: TREE_HELP,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const tree = parseTree(raw["root"] ?? "", MAX_NODES);
    return tree.ok ? { ok: true, parsed: { root: tree.items } } : tree;
  },
  run,
  presets: [
    { label: "Six nodes", values: { root: "8, 3, 10, 1, 6, null, 14" } },
    { label: "Full tree", values: { root: "1, 2, 3, 4, 5, 6, 7" } },
    { label: "One long side", values: { root: "1, null, 2, null, 3, null, 4" } },
    { label: "One node", values: { root: "5" } },
    { label: "Empty tree", values: { root: "" } },
  ],
};

export default levelOrderModule;
