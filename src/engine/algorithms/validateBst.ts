import { StepBuilder } from "@/engine/builder";
import {
  buildTree,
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
  "function isValidBST(node, low = -inf, high = +inf)",
  "  if node is null, return true",
  "  if node <= low or node >= high, return false",
  "  left <- isValidBST(node.left, low, node)",
  "  right <- isValidBST(node.right, node, high)",
  "  return left and right",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function isValidBST(",
    "  node, low = -Infinity, high = Infinity,",
    ") {",
    "  if (!node) return true;",
    "  if (node.val <= low || node.val >= high)",
    "    return false;",
    "  return isValidBST(node.left, low, node.val)",
    "    && isValidBST(node.right, node.val, high);",
    "}",
  ],
  ts: [
    "function isValidBST(",
    "  node: TreeNode | null,",
    "  low = -Infinity, high = Infinity,",
    "): boolean {",
    "  if (!node) return true;",
    "  if (node.val <= low || node.val >= high)",
    "    return false;",
    "  return isValidBST(node.left, low, node.val)",
    "    && isValidBST(node.right, node.val, high);",
    "}",
  ],
  py: [
    "def is_valid_bst(",
    '    node, low=float("-inf"), high=float("inf")',
    "):",
    "    if not node:",
    "        return True",
    "    if node.val <= low or node.val >= high:",
    "        return False",
    "    return (",
    "        is_valid_bst(node.left, low, node.val)",
    "        and is_valid_bst(node.right, node.val, high)",
    "    )",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 4, 5, 7, 8, 7],
  ts: [1, 5, 6, 8, 9, 8],
  py: [1, 4, 6, 9, 10, 8],
};

interface Limit {
  low: TreeVertex | null;
  high: TreeVertex | null;
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const items = parsed["root"] as TreeItems;
  const nodes = buildTree(items);
  const values = [...new Set(nodes.map((v) => v.val))].sort((a, z) => a - z);
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const passed = new Set<TreeVertex>();
  let now: TreeVertex | null = null;
  let limit: Limit = { low: null, high: null };
  let broken = false;

  const frame = (stage: string): TreeStageScene =>
    treeFrame(
      nodes,
      stage,
      (v): CellState =>
        stage === "done" && !broken
          ? "found"
          : v === now
            ? broken
              ? "compare"
              : "active"
            : v === limit.low || v === limit.high
              ? "frontier"
              : passed.has(v)
                ? "visited"
                : "idle",
      {
        line: {
          values,
          low: limit.low ? limit.low.val : null,
          high: limit.high ? limit.high.val : null,
          at: now ? now.val : null,
          ok: !broken,
        },
        readout: [
          `above ${limit.low ? limit.low.val : "any"}`,
          `below ${limit.high ? limit.high.val : "any"}`,
        ],
      },
    );

  b.emit({
    frame: frame("setup"),
    codeLine: 1,
    narration: `The root ${nodes[0]!.val} may be any value, so the allowed stretch is the whole number line.`,
    detail:
      "Comparing each node only with its parent is the classic mistake. A node deep on the right of the root must still be larger than the root, so the limits have to travel down with it.",
    phase: "setup",
    isMilestone: true,
  });

  const visit = (v: TreeVertex, at: Limit): boolean => {
    now = v;
    limit = at;
    const { low, high } = at;
    broken = (low !== null && v.val <= low.val) || (high !== null && v.val >= high.val);
    const rule =
      low && high
        ? `lie between ${low.val} and ${high.val}`
        : low
          ? `be larger than ${low.val}`
          : high
            ? `be smaller than ${high.val}`
            : "";
    b.bump("nodes checked");
    b.emit({
      frame: frame(broken ? "broken" : "check"),
      codeLine: 3,
      narration: broken
        ? `${v.val} must ${rule}, and it does not: the rule is broken.`
        : rule === ""
          ? `${v.val} has no limits, so it passes and becomes the limit for both of its sides.`
          : `${v.val} must ${rule}, and it does.`,
      ...(broken
        ? {
            detail:
              v.parent && (v === v.parent.left ? v.val < v.parent.val : v.val > v.parent.val)
                ? `${v.val} looks fine next to its parent ${v.parent.val}. Only the limit from further up gives it away.`
                : "Equal values are not allowed either: the limits themselves are outside the stretch.",
          }
        : {}),
      phase: broken ? "broken" : "check",
      isMilestone: true,
    });
    if (broken) return false;
    passed.add(v);
    if (v.left && !visit(v.left, { low, high: v })) return false;
    if (v.right && !visit(v.right, { low: v, high })) return false;
    return true;
  };
  const ok = visit(nodes[0]!, limit);
  const culprit = now as TreeVertex | null;
  if (ok) {
    now = null;
    limit = { low: null, high: null };
  }
  b.emit({
    frame: frame("done"),
    codeLine: ok ? 6 : 3,
    narration: ok
      ? `Every node is inside its own limits: return true.`
      : `One node out of place is enough, so ${culprit!.val} settles it: return false.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("validate-binary-search-tree", showItems(items), String(ok));
}

export const validateBstModule: AlgorithmModule = {
  slug: "validate-binary-search-tree",
  inputs: [
    {
      name: "root",
      label: "Tree",
      kind: "numbers",
      default: "5, 1, 7, null, null, 3, 8",
      help: TREE_HELP,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const tree = parseTree(raw["root"] ?? "", MAX_TREE_NODES);
    if (!tree.ok) return tree;
    if (tree.items.length === 0) return { ok: false, error: "The tree needs at least one node." };
    return { ok: true, parsed: { root: tree.items } };
  },
  run,
  presets: [
    { label: "Hidden mistake", values: { root: "5, 1, 7, null, null, 3, 8" } },
    { label: "Valid tree", values: { root: "6, 2, 8, 0, 4, 7, 9" } },
    { label: "Wrong right child", values: { root: "5, 1, 4, null, null, 3, 6" } },
    { label: "Equal values", values: { root: "2, 2, 3" } },
    { label: "One node", values: { root: "7" } },
  ],
};

export default validateBstModule;
