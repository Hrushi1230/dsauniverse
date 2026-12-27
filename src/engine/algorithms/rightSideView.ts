import { StepBuilder } from "@/engine/builder";
import {
  BUILD_BY_LANG,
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

/** Eight, not nine: the queue shares the canvas width with its label. */
export const MAX_NODES = 8;

const PSEUDOCODE: string[] = [
  "function rightSideView(root)",
  "  queue <- [root] if there is a root; view <- []",
  "  while queue is not empty",
  "    size <- length of queue",
  "    repeat size times",
  "      take the front node; add its children to queue",
  "      if it is the last of the level, add it to view",
  "  return view",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function rightSideView(root) {",
    "  const tree = build(root), view = [];",
    "  const queue = tree ? [tree] : [];",
    "  while (queue.length > 0) {",
    "    const size = queue.length;",
    "    for (let i = 0; i < size; i++) {",
    "      const node = queue.shift();",
    "      if (node.left) queue.push(node.left);",
    "      if (node.right) queue.push(node.right);",
    "      if (i === size - 1) view.push(node.val);",
    "    }",
    "  }",
    "  return view;",
    "}",
    ...BUILD_BY_LANG.js,
  ],
  ts: [
    "function rightSideView(root: Item[]): number[] {",
    "  const tree = build(root), view: number[] = [];",
    "  const queue = tree ? [tree] : [];",
    "  while (queue.length > 0) {",
    "    const size = queue.length;",
    "    for (let i = 0; i < size; i++) {",
    "      const node = queue.shift()!;",
    "      if (node.left) queue.push(node.left);",
    "      if (node.right) queue.push(node.right);",
    "      if (i === size - 1) view.push(node.val);",
    "    }",
    "  }",
    "  return view;",
    "}",
    ...BUILD_BY_LANG.ts,
  ],
  py: [
    "from collections import deque",
    "",
    "def right_side_view(root):",
    "    tree, view = build(root), []",
    "    queue = deque([tree] if tree else [])",
    "    while queue:",
    "        size = len(queue)",
    "        for i in range(size):",
    "            node = queue.popleft()",
    "            if node.left:",
    "                queue.append(node.left)",
    "            if node.right:",
    "                queue.append(node.right)",
    "            if i == size - 1:",
    "                view.append(node.val)",
    "    return view",
    ...BUILD_BY_LANG.py,
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 3, 4, 5, 6, 7, 10, 13],
  ts: [1, 3, 4, 5, 6, 7, 10, 13],
  py: [3, 5, 6, 7, 8, 9, 14, 16],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const items = parsed["root"] as TreeItems;
  const nodes = buildTree(items);
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const levels = nodes.reduce((most, v) => Math.max(most, v.level + 1), 0);
  const queue: TreeVertex[] = nodes.slice(0, 1);
  const view: TreeVertex[] = [];
  const hidden = new Set<TreeVertex>();
  let now: TreeVertex | null = null;
  let level = 0;

  /* the queue never holds more than two neighbouring levels: reserve its longest moment */
  let widest = 1;
  nodes.forEach((_, i) => {
    const waiting = nodes.filter((v, k) => k > i && (!v.parent || nodes.indexOf(v.parent) <= i));
    widest = Math.max(widest, waiting.length);
  });

  const frame = (stage: string): TreeStageScene =>
    treeFrame(
      nodes,
      stage,
      (v): CellState =>
        view.includes(v)
          ? "found"
          : v === now
            ? "active"
            : hidden.has(v)
              ? "visited"
              : queue.includes(v)
                ? "frontier"
                : "idle",
      {
        eye: true,
        band: nodes.length === 0 ? null : level,
        sees: stage === "see" ? view[view.length - 1]!.id : null,
        shelves:
          nodes.length === 0
            ? []
            : [
                {
                  label: "queue",
                  capacity: widest,
                  items: queue.map((v) => ({
                    node: v.id,
                    text: String(v.val),
                    state: "frontier",
                  })),
                },
                {
                  label: "view",
                  capacity: levels,
                  items: view.map((v) => ({ node: v.id, text: String(v.val), state: "found" })),
                },
              ],
        readout: [
          stage === "done" ? `sees ${view.length} of ${nodes.length}` : `level ${level + 1}`,
        ],
      },
    );

  if (nodes.length === 0) {
    b.emit({
      frame: frame("done"),
      codeLine: 8,
      narration: "The tree is empty, so there is nothing to see: return an empty list.",
      phase: "done",
      isMilestone: true,
    });
    return b.finish("binary-tree-right-side-view", "[]", "View: []");
  }
  b.emit({
    frame: frame("setup"),
    codeLine: 2,
    narration: "Stand on the right and look left: on each level only the last node is visible.",
    detail:
      "It is not enough to follow right children from the root. When the right side is short, a node from the left side shows below it.",
    phase: "setup",
    isMilestone: true,
  });
  while (queue.length > 0) {
    const size = queue.length;
    now = null;
    b.bump("levels");
    b.emit({
      frame: frame("level"),
      codeLine: 4,
      narration: `Level ${level + 1} has ${size} ${size === 1 ? "node" : "nodes"} waiting in the queue: ${showValues(queue)}.`,
      phase: "level",
    });
    for (let i = 0; i < size; i += 1) {
      const v = queue.shift()!;
      const kids = childrenOf(v);
      queue.push(...kids);
      b.bump("nodes taken");
      const joins =
        kids.length === 0
          ? ""
          : ` ${showValues(kids)} ${kids.length === 1 ? "joins" : "join"} the queue.`;
      now = v;
      if (i < size - 1) {
        b.emit({
          frame: frame("take"),
          codeLine: 6,
          narration: `${v.val} is not the last on its level, so a node to its right hides it.${joins}`,
          phase: "take",
        });
        hidden.add(v);
      } else {
        view.push(v);
        b.emit({
          frame: frame("see"),
          codeLine: 7,
          narration: `${v.val} is the last on its level, so nothing blocks it: add it to the view.${joins}`,
          ...(v.parent && v === v.parent.left
            ? {
                detail: `${v.val} is a left child, and it is still visible, because nothing on this level stands to its right.`,
              }
            : {}),
          phase: "see",
          isMilestone: true,
        });
      }
    }
    if (queue.length > 0) level += 1;
  }
  now = null;
  const out = showItems(view.map((v) => v.val));
  b.emit({
    frame: frame("done"),
    codeLine: 8,
    narration: `One node per level, from top to bottom: return ${out}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("binary-tree-right-side-view", showItems(items), `View: ${out}`);
}

export const rightSideViewModule: AlgorithmModule = {
  slug: "binary-tree-right-side-view",
  inputs: [
    {
      name: "root",
      label: "Tree",
      kind: "numbers",
      default: "1, 2, 3, null, 5, null, 4",
      help: TREE_HELP,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const tree = parseTree(raw["root"] ?? "", MAX_NODES);
    return tree.ok ? { ok: true, parsed: { root: tree.items } } : tree;
  },
  run,
  presets: [
    { label: "Right side covers", values: { root: "1, 2, 3, null, 5, null, 4" } },
    { label: "Left side shows", values: { root: "1, 2, 3, 4, null, null, null, 6" } },
    { label: "Full tree", values: { root: "1, 2, 3, 4, 5, 6, 7" } },
    { label: "Right spine", values: { root: "1, null, 3" } },
    { label: "Empty tree", values: { root: "" } },
  ],
};

export default rightSideViewModule;
