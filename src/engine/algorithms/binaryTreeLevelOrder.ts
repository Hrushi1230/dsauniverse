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

/** Eight, not nine: two rows of tiles share the canvas width with their labels. */
export const MAX_NODES = 8;

const PSEUDOCODE: string[] = [
  "function levelOrder(root)",
  "  if root is null, return an empty list",
  "  queue <- [root]; rows <- []",
  "  while queue is not empty",
  "    size <- length of queue; row <- []",
  "    repeat size times",
  "      take the front node; add its value to row",
  "      add its children to the back of queue",
  "    add row to rows",
  "  return rows",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function levelOrder(root) {",
    "  if (!root) return [];",
    "  const queue = [root], rows = [];",
    "  while (queue.length > 0) {",
    "    const size = queue.length, row = [];",
    "    for (let i = 0; i < size; i++) {",
    "      const node = queue.shift();",
    "      row.push(node.val);",
    "      if (node.left) queue.push(node.left);",
    "      if (node.right) queue.push(node.right);",
    "    }",
    "    rows.push(row);",
    "  }",
    "  return rows;",
    "}",
  ],
  ts: [
    "function levelOrder(root: TreeNode | null) {",
    "  if (!root) return [];",
    "  const queue = [root], rows: number[][] = [];",
    "  while (queue.length > 0) {",
    "    const size = queue.length, row: number[] = [];",
    "    for (let i = 0; i < size; i++) {",
    "      const node = queue.shift()!;",
    "      row.push(node.val);",
    "      if (node.left) queue.push(node.left);",
    "      if (node.right) queue.push(node.right);",
    "    }",
    "    rows.push(row);",
    "  }",
    "  return rows;",
    "}",
  ],
  py: [
    "from collections import deque",
    "",
    "def level_order(root):",
    "    if not root:",
    "        return []",
    "    queue, rows = deque([root]), []",
    "    while queue:",
    "        size, row = len(queue), []",
    "        for _ in range(size):",
    "            node = queue.popleft()",
    "            row.append(node.val)",
    "            if node.left:",
    "                queue.append(node.left)",
    "            if node.right:",
    "                queue.append(node.right)",
    "        rows.append(row)",
    "    return rows",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 7, 9, 12, 14],
  ts: [1, 2, 3, 4, 5, 6, 7, 9, 12, 14],
  py: [3, 4, 6, 7, 8, 9, 10, 12, 16, 17],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const items = parsed["root"] as TreeItems;
  const nodes = buildTree(items);
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const queue: TreeVertex[] = nodes.slice(0, 1);
  const rows: TreeVertex[][] = [];
  let now: TreeVertex | null = null;

  /* the queue never holds more than two neighbouring levels: reserve its longest moment */
  let widest = 1;
  nodes.forEach((_, i) => {
    const waiting = nodes.filter((v, k) => k > i && (!v.parent || nodes.indexOf(v.parent) <= i));
    widest = Math.max(widest, waiting.length);
  });

  const frame = (stage: string, size = 0): TreeStageScene => {
    const done = stage === "done";
    const taken = rows.flat();
    return treeFrame(
      nodes,
      stage,
      (v): CellState =>
        done
          ? "found"
          : v === now
            ? "active"
            : queue.includes(v)
              ? "frontier"
              : taken.includes(v)
                ? "visited"
                : "idle",
      {
        band: done || rows.length === 0 ? null : rows.length - 1,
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
                  label: "rows",
                  capacity: nodes.length,
                  items: rows.flatMap((row, group) =>
                    row.map((v) => ({
                      node: v.id,
                      text: String(v.val),
                      state: done ? ("found" as const) : ("visited" as const),
                      group,
                    })),
                  ),
                },
              ],
        readout: done
          ? [`${rows.length} ${rows.length === 1 ? "level" : "levels"}`]
          : rows.length === 0
            ? ["level -"]
            : [`level ${rows.length}`, `taken ${rows[rows.length - 1]!.length} of ${size}`],
      },
    );
  };

  if (nodes.length === 0) {
    b.emit({
      frame: frame("done"),
      codeLine: 2,
      narration: "The tree is empty, so there are no levels: return an empty list.",
      phase: "done",
      isMilestone: true,
    });
    return b.finish("binary-tree-level-order", "[]", "[]");
  }

  b.emit({
    frame: frame("setup"),
    codeLine: 3,
    narration: `The queue starts with only the root, ${nodes[0]!.val}.`,
    detail:
      "A queue serves nodes in the order they joined. Children join behind everything that is already waiting, so a whole level is served before the next one begins.",
    phase: "setup",
    isMilestone: true,
  });
  while (queue.length > 0) {
    const size = queue.length;
    now = null;
    rows.push([]);
    const row = rows[rows.length - 1]!;
    b.bump("levels");
    b.emit({
      frame: frame("level", size),
      codeLine: 5,
      narration: `The queue holds exactly level ${rows.length}, so take ${size} ${
        size === 1 ? "node" : "nodes"
      } and then stop.`,
      detail:
        "Count before taking. Children will join the same queue while you work, and this number is the only thing that says where one level ends and the next begins.",
      phase: "level",
      isMilestone: true,
    });
    for (let i = 0; i < size; i += 1) {
      now = queue.shift()!;
      row.push(now);
      b.bump("nodes taken");
      b.emit({
        frame: frame("take", size),
        codeLine: 7,
        narration: `Take ${now.val} from the front and write it in row ${rows.length}.`,
        phase: "take",
      });
      const kids = childrenOf(now);
      if (kids.length === 0) continue;
      queue.push(...kids);
      b.emit({
        frame: frame("queue", size),
        codeLine: 8,
        narration: `Its ${kids.length === 1 ? "child" : "children"} ${showValues(kids)} ${
          kids.length === 1 ? "joins" : "join"
        } the back of the queue, to be served in the next level.`,
        phase: "queue",
      });
    }
  }
  now = null;
  const result = `[${rows.map((r) => showItems(r.map((v) => v.val))).join(", ")}]`;
  b.emit({
    frame: frame("done"),
    codeLine: 10,
    narration: `The queue is empty: return ${result}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("binary-tree-level-order", showItems(items), result);
}

export const binaryTreeLevelOrderModule: AlgorithmModule = {
  slug: "binary-tree-level-order",
  inputs: [
    {
      name: "root",
      label: "Tree",
      kind: "numbers",
      default: "3, 9, 20, null, null, 15, 7",
      help: TREE_HELP,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const tree = parseTree(raw["root"] ?? "", MAX_NODES);
    return tree.ok ? { ok: true, parsed: { root: tree.items } } : tree;
  },
  run,
  presets: [
    { label: "Five nodes", values: { root: "3, 9, 20, null, null, 15, 7" } },
    { label: "Full tree", values: { root: "1, 2, 3, 4, 5, 6, 7" } },
    { label: "Leaning tree", values: { root: "8, 4, null, 2, 6, 1" } },
    { label: "One node", values: { root: "1" } },
    { label: "Empty tree", values: { root: "" } },
  ],
};

export default binaryTreeLevelOrderModule;
