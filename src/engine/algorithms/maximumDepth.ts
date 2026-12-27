import { StepBuilder } from "@/engine/builder";
import {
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
  "function maxDepth(node)",
  "  if node is null, return 0",
  "  left <- maxDepth(node.left)",
  "  right <- maxDepth(node.right)",
  "  return 1 + max(left, right)",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function maxDepth(node) {",
    "  if (!node) return 0;",
    "  const left = maxDepth(node.left);",
    "  const right = maxDepth(node.right);",
    "  return 1 + Math.max(left, right);",
    "}",
  ],
  ts: [
    "function maxDepth(node: TreeNode | null): number {",
    "  if (!node) return 0;",
    "  const left = maxDepth(node.left);",
    "  const right = maxDepth(node.right);",
    "  return 1 + Math.max(left, right);",
    "}",
  ],
  py: [
    "def max_depth(node):",
    "    if not node:",
    "        return 0",
    "    left = max_depth(node.left)",
    "    right = max_depth(node.right)",
    "    return 1 + max(left, right)",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5],
  ts: [1, 2, 3, 4, 5],
  py: [1, 2, 4, 5, 6],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const items = parsed["root"] as TreeItems;
  const nodes = buildTree(items);
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const depth = new Map<TreeVertex, number>();
  let now: TreeVertex | null = null;
  let deepest: TreeVertex | null = null;

  const frame = (stage: string, sum?: string): TreeStageScene =>
    treeFrame(
      nodes,
      stage,
      (v): CellState =>
        deepest
          ? isAbove(v, deepest)
            ? "found"
            : "visited"
          : v === now
            ? "active"
            : depth.has(v)
              ? "visited"
              : isAbove(v, now)
                ? "frontier"
                : "idle",
      {
        ladder: true,
        band: deepest || !now ? null : now.level,
        badge: (v) => (depth.has(v) ? String(depth.get(v)) : undefined),
        path: (child) => isAbove(child, deepest ?? now),
        readout: [sum ?? "depth = 1 + max(left, right)"],
      },
    );

  if (nodes.length === 0) {
    b.emit({
      frame: frame("done"),
      codeLine: 2,
      narration: "There is no node at all, so the depth is 0.",
      phase: "done",
      isMilestone: true,
    });
    return b.finish("maximum-depth-of-binary-tree", "[]", "Depth = 0");
  }

  b.emit({
    frame: frame("setup"),
    codeLine: 1,
    narration: "Every node asks its children how deep they go, then adds 1 for itself.",
    detail:
      "No node needs to see the whole tree. It needs two numbers, one from each side, and a missing child simply answers 0.",
    phase: "setup",
    isMilestone: true,
  });

  const visit = (v: TreeVertex, codeLine: number): number => {
    now = v;
    b.bump("calls");
    b.emit({
      frame: frame("down"),
      codeLine,
      narration: v.parent
        ? `${v.parent.val} asks its ${v === v.parent.left ? "left" : "right"} child, ${v.val}, how deep it goes.`
        : `Start at the root and ask ${v.val} how deep it goes.`,
      phase: "down",
    });
    const left = v.left ? visit(v.left, 3) : 0;
    const right = v.right ? visit(v.right, 4) : 0;
    now = v;
    const answer = 1 + Math.max(left, right);
    depth.set(v, answer);
    const leaf = !v.left && !v.right;
    b.emit({
      frame: frame("up", `1 + max(${left}, ${right}) = ${answer}`),
      codeLine: 5,
      narration: leaf
        ? `${v.val} has no children, so both sides answer 0 and its depth is 1.`
        : `${v.val} hears ${left} from the left and ${right} from the right: 1 + ${Math.max(left, right)} = ${answer}.`,
      ...(leaf || (v.left && v.right)
        ? {}
        : {
            detail: `The ${v.left ? "right" : "left"} child is missing, and a missing child answers 0.`,
          }),
      phase: "up",
      isMilestone: !leaf,
    });
    return answer;
  };
  const answer = visit(nodes[0]!, 1);
  deepest = nodes.find((v) => v.level === answer - 1)!;
  b.emit({
    frame: frame("done", `depth ${answer}`),
    codeLine: 5,
    narration: `The root's own answer is the answer: the depth is ${answer}.`,
    detail: `The lit chain down to ${deepest.val} passes ${answer} ${answer === 1 ? "node" : "nodes"}, one on each level of the ladder.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("maximum-depth-of-binary-tree", showItems(items), `Depth = ${answer}`);
}

export const maximumDepthModule: AlgorithmModule = {
  slug: "maximum-depth-of-binary-tree",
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
    const tree = parseTree(raw["root"] ?? "", MAX_TREE_NODES);
    return tree.ok ? { ok: true, parsed: { root: tree.items } } : tree;
  },
  run,
  cost: { time: "O(n)", space: "O(h)" },
  presets: [
    { label: "Five nodes", values: { root: "3, 9, 20, null, null, 15, 7" } },
    { label: "Right child only", values: { root: "1, null, 2" } },
    { label: "Deep on one side", values: { root: "5, 3, 8, 1, 4, null, null, null, 2" } },
    { label: "Full tree", values: { root: "1, 2, 3, 4, 5, 6, 7" } },
    { label: "Empty tree", values: { root: "" } },
  ],
};

export default maximumDepthModule;
