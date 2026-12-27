import { StepBuilder } from "@/engine/builder";
import {
  buildTree,
  isAbove,
  MAX_TREE_NODES,
  parseTree,
  showItems,
  treeFrame,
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
  "function lowestCommonAncestor(root, p, q)",
  "  node <- root",
  "  while node is not null",
  "    if p < node and q < node, node <- node.left",
  "    else if p > node and q > node, node <- node.right",
  "    else return node",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function lowestCommonAncestor(root, p, q) {",
    "  let node = root;",
    "  while (node) {",
    "    if (p.val < node.val && q.val < node.val)",
    "      node = node.left;",
    "    else if (p.val > node.val && q.val > node.val)",
    "      node = node.right;",
    "    else return node;",
    "  }",
    "  return null;",
    "}",
  ],
  ts: [
    "function lowestCommonAncestor(",
    "  root: TreeNode | null, p: TreeNode, q: TreeNode,",
    "): TreeNode | null {",
    "  let node = root;",
    "  while (node) {",
    "    if (p.val < node.val && q.val < node.val)",
    "      node = node.left;",
    "    else if (p.val > node.val && q.val > node.val)",
    "      node = node.right;",
    "    else return node;",
    "  }",
    "  return null;",
    "}",
  ],
  py: [
    "def lowest_common_ancestor(root, p, q):",
    "    node = root",
    "    while node:",
    "        if p.val < node.val and q.val < node.val:",
    "            node = node.left",
    "        elif p.val > node.val and q.val > node.val:",
    "            node = node.right",
    "        else:",
    "            return node",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 6, 8],
  ts: [1, 4, 5, 6, 8, 10],
  py: [1, 2, 3, 4, 6, 9],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const items = parsed["root"] as TreeItems;
  const nodes = buildTree(items);
  const p = nodes.find((v) => v.val === parsed["p"])!;
  const q = nodes.find((v) => v.val === parsed["q"])!;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  let now = nodes[0]!;

  const frame = (stage: string, verdict: string): TreeStageScene => {
    const done = stage === "done";
    return treeFrame(
      nodes,
      stage,
      (v): CellState =>
        v === now
          ? done
            ? "found"
            : "active"
          : v === p || v === q
            ? "frontier"
            : isAbove(now, v) && !done
              ? "idle"
              : "excluded",
      {
        badge: (v) => (v === p ? "p" : v === q ? "q" : undefined),
        path: (child) => (done ? isAbove(child, p) || isAbove(child, q) : isAbove(child, now)),
        readout: [`p = ${p.val}`, `q = ${q.val}`, verdict],
      },
    );
  };

  b.emit({
    frame: frame("setup", `node = ${now.val}`),
    codeLine: 2,
    narration: `Find where the paths to p = ${p.val} and q = ${q.val} split, starting at the root ${now.val}.`,
    detail:
      "In a binary search tree everything smaller is on the left and everything larger is on the right, so two comparisons say which way each one lies. Nothing has to be searched.",
    phase: "setup",
    isMilestone: true,
  });
  const [low, high] = p.val < q.val ? [p.val, q.val] : [q.val, p.val];
  for (;;) {
    const side = high < now.val ? "left" : low > now.val ? "right" : null;
    if (side === null) break;
    b.bump("nodes compared");
    b.emit({
      frame: frame("compare", side === "left" ? `both < ${now.val}` : `both > ${now.val}`),
      codeLine: side === "left" ? 4 : 5,
      narration: `${p.val} and ${q.val} are both ${side === "left" ? "smaller" : "larger"} than ${now.val}, so both lie on its ${side}.`,
      phase: "compare",
    });
    const from = now;
    now = now[side]!;
    b.emit({
      frame: frame("move", `node = ${now.val}`),
      codeLine: side === "left" ? 4 : 5,
      narration: `Step ${side} to ${now.val}; ${from.val} and everything on its other side can no longer be the answer.`,
      phase: "move",
      isMilestone: true,
    });
  }
  b.bump("nodes compared");
  const self = now === p || now === q;
  b.emit({
    frame: frame("done", `LCA = ${now.val}`),
    codeLine: 6,
    narration: self
      ? `${now.val} is ${now === p ? "p" : "q"} itself and the other one is below it, so ${now.val} is the answer.`
      : `${low} is smaller than ${now.val} and ${high} is larger, so the paths split here: ${now.val} is the answer.`,
    detail: self
      ? "A node counts as its own ancestor, so the walk may stop on p or q."
      : "Going further left would lose one of the two, and going right would lose the other.",
    phase: "done",
    isMilestone: true,
  });
  return b.finish(
    "lowest-common-ancestor-bst",
    `${showItems(items)}, p = ${p.val}, q = ${q.val}`,
    `LCA = ${now.val}`,
  );
}

const BIG = "6, 2, 8, 0, 4, 7, 9, null, null, 3, 5";

export const lowestCommonAncestorBstModule: AlgorithmModule = {
  slug: "lowest-common-ancestor-bst",
  inputs: [
    /* text, not numbers: eight random values would almost never form a search tree */
    {
      name: "root",
      label: "Search tree (level order, null for a gap)",
      kind: "text",
      default: BIG,
    },
    { name: "p", label: "p", kind: "text", default: "3" },
    { name: "q", label: "q", kind: "text", default: "5" },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const tree = parseTree(raw["root"] ?? "", MAX_TREE_NODES);
    if (!tree.ok) return tree;
    const nodes = buildTree(tree.items);
    if (nodes.length < 2) return { ok: false, error: "The tree needs at least two nodes." };
    const check = (v: TreeVertex | null, low: number, high: number): boolean =>
      !v ||
      (v.val > low && v.val < high && check(v.left, low, v.val) && check(v.right, v.val, high));
    if (!check(nodes[0]!, -Infinity, Infinity))
      return {
        ok: false,
        error:
          "That is not a search tree: smaller values must be on the left, larger on the right.",
      };
    const picked: number[] = [];
    for (const name of ["p", "q"]) {
      const text = (raw[name] ?? "").trim();
      const value = Number(text);
      if (text === "" || !nodes.some((v) => v.val === value))
        return { ok: false, error: `${name} must be a value that is in the tree.` };
      picked.push(value + 0);
    }
    if (picked[0] === picked[1])
      return { ok: false, error: "p and q must be two different nodes." };
    return { ok: true, parsed: { root: tree.items, p: picked[0], q: picked[1] } };
  },
  run,
  cost: { time: "O(h)", space: "O(1)" },
  presets: [
    { label: "Deep split", values: { root: BIG, p: "3", q: "5" } },
    { label: "Split at the root", values: { root: BIG, p: "2", q: "8" } },
    { label: "p is the ancestor", values: { root: BIG, p: "2", q: "4" } },
    { label: "Right side", values: { root: BIG, p: "9", q: "7" } },
  ],
};

export default lowestCommonAncestorBstModule;
