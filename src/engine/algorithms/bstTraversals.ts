import { StepBuilder } from "@/engine/builder";
import { showList } from "@/engine/algorithms/listInput";
import { growBst, parseInserts, treeFrame, type TreeVertex } from "@/engine/algorithms/treeInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  TreeStageScene,
  ValidationResult,
} from "@/engine/types";

const MAX_VALUES = 8;
const ORDERS = ["in-order", "pre-order", "post-order"] as const;
type Order = (typeof ORDERS)[number];

const PSEUDOCODE: string[] = [
  "function walk(node)",
  "  if node is null, return",
  "  if pre-order, write node",
  "  walk(node.left)",
  "  if in-order, write node",
  "  walk(node.right)",
  "  if post-order, write node",
  "walk(root); return what was written",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function traverse(root, order) {",
    "  const out = [];",
    "  function walk(node) {",
    "    if (!node) return;",
    '    if (order === "pre-order") out.push(node.val);',
    "    walk(node.left);",
    '    if (order === "in-order") out.push(node.val);',
    "    walk(node.right);",
    '    if (order === "post-order") out.push(node.val);',
    "  }",
    "  walk(root);",
    "  return out;",
    "}",
  ],
  ts: [
    'type Order = "pre-order" | "in-order" | "post-order";',
    "function traverse(root: TreeNode | null, order: Order) {",
    "  const out: number[] = [];",
    "  function walk(node: TreeNode | null): void {",
    "    if (!node) return;",
    '    if (order === "pre-order") out.push(node.val);',
    "    walk(node.left);",
    '    if (order === "in-order") out.push(node.val);',
    "    walk(node.right);",
    '    if (order === "post-order") out.push(node.val);',
    "  }",
    "  walk(root);",
    "  return out;",
    "}",
  ],
  py: [
    "def traverse(root, order):",
    "    out = []",
    "    def walk(node):",
    "        if node is None:",
    "            return",
    '        if order == "pre-order":',
    "            out.append(node.val)",
    "        walk(node.left)",
    '        if order == "in-order":',
    "            out.append(node.val)",
    "        walk(node.right)",
    '        if order == "post-order":',
    "            out.append(node.val)",
    "    walk(root)",
    "    return out",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [3, 4, 5, 6, 7, 8, 9, 12],
  ts: [4, 5, 6, 7, 8, 9, 10, 13],
  py: [3, 5, 7, 8, 10, 11, 13, 15],
};

const RULE: Record<Order, string> = {
  "in-order": "left part, then the node, then the right part",
  "pre-order": "the node first, then its left part, then its right part",
  "post-order": "left part, then the right part, and the node last",
};
const USE: Record<Order, string> = {
  "in-order":
    "In a search tree everything smaller is on the left, so in-order writes the values sorted.",
  "pre-order":
    "A parent is always written before its children, so inserting the values again in this order rebuilds the same tree.",
  "post-order":
    "Children are always written before their parent, which is the safe order for deleting a tree from the bottom up.",
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const values = parsed["values"] as number[];
  const order = parsed["order"] as Order;
  const nodes = growBst(values);
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const stack: TreeVertex[] = [];
  const written: TreeVertex[] = [];
  const deepest = Math.max(...nodes.map((v) => v.level)) + 1;

  const frame = (stage: string): TreeStageScene => {
    const done = stage === "done";
    const now = stack[stack.length - 1];
    const stateOf = (v: TreeVertex): CellState =>
      done
        ? "found"
        : v === now
          ? "active"
          : written.includes(v)
            ? "visited"
            : stack.includes(v)
              ? "frontier"
              : "idle";
    const tile = (v: TreeVertex) => ({ node: v.id, text: String(v.val), state: stateOf(v) });
    return treeFrame(nodes, stage, stateOf, {
      path: (child) => stack.includes(child),
      shelves: [
        { label: "open", capacity: deepest, items: stack.map(tile) },
        { label: "out", capacity: nodes.length, items: written.map(tile) },
      ],
      readout: [order],
    });
  };

  b.emit({
    frame: frame("setup"),
    codeLine: 1,
    narration: `${order[0]!.toUpperCase()}${order.slice(1)} means: ${RULE[order]}.`,
    detail:
      "All three orders walk the tree in exactly the same way, always left before right. They differ only in the moment a node is written down.",
    phase: "setup",
    isMilestone: true,
  });

  const write = (v: TreeVertex): void => {
    written.push(v);
    b.bump("nodes written");
    const why = {
      "in-order": v.left
        ? `the left part of ${v.val} is finished`
        : `there is nothing on the left of ${v.val}`,
      "pre-order": "a node is written as soon as it is reached",
      "post-order":
        v.left || v.right ? `everything below ${v.val} is finished` : `nothing is below ${v.val}`,
    }[order];
    b.emit({
      frame: frame("write"),
      codeLine: { "pre-order": 3, "in-order": 5, "post-order": 7 }[order],
      narration: `Write ${v.val}, because ${why}.`,
      phase: "write",
      isMilestone: true,
    });
  };
  const walk = (v: TreeVertex): void => {
    stack.push(v);
    b.emit({
      frame: frame("open"),
      codeLine: 1,
      narration: v.parent
        ? `Go ${v === v.parent.left ? "left" : "right"} from ${v.parent.val} to ${v.val}.`
        : `Start at the root, ${v.val}.`,
      ...(v.parent && v.level === 1 && v === v.parent.left
        ? {
            detail: `${v.parent.val} is not finished. Its call stays open and waits until this whole part is done.`,
          }
        : {}),
      phase: "open",
    });
    if (order === "pre-order") write(v);
    if (v.left) walk(v.left);
    if (order === "in-order") write(v);
    if (v.right) walk(v.right);
    if (order === "post-order") write(v);
    stack.pop();
    if (v.parent)
      b.emit({
        frame: frame("close"),
        codeLine: v === v.parent.left ? 4 : 6,
        narration: `Everything from ${v.val} down is finished, so go back up to ${v.parent.val}.`,
        phase: "close",
      });
  };
  walk(nodes[0]!);
  const out = written.map((v) => v.val);
  b.emit({
    frame: frame("done"),
    codeLine: 8,
    narration: `Every node was written once: ${out.join(", ")}.`,
    detail: USE[order],
    phase: "done",
    isMilestone: true,
  });
  return b.finish("bst-traversals", `${showList(values)}, ${order}`, showList(out));
}

export const bstTraversalsModule: AlgorithmModule = {
  slug: "bst-traversals",
  inputs: [
    {
      name: "values",
      label: "Tree: values inserted in this order",
      kind: "numbers",
      default: "50, 30, 70, 20, 40, 60",
      help: `1 to ${MAX_VALUES} whole numbers from -99 to 99. The tree may have at most 5 levels.`,
      max: MAX_VALUES,
    },
    {
      name: "order",
      label: "Order",
      kind: "select",
      default: "in-order",
      options: [...ORDERS],
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseInserts(raw["values"] ?? "", MAX_VALUES);
    if (!list.ok) return list;
    const order = ORDERS.find((o) => o === raw["order"]);
    if (!order) return { ok: false, error: `Choose ${ORDERS.join(", ")}.` };
    return { ok: true, parsed: { values: list.values, order } };
  },
  run,
  presets: [
    { label: "In-order", values: { values: "50, 30, 70, 20, 40, 60", order: "in-order" } },
    { label: "Pre-order", values: { values: "50, 30, 70, 20, 40, 60", order: "pre-order" } },
    { label: "Post-order", values: { values: "50, 30, 70, 20, 40, 60", order: "post-order" } },
    { label: "A chain, in-order", values: { values: "40, 30, 20, 10", order: "in-order" } },
    { label: "One node", values: { values: "7", order: "post-order" } },
  ],
};

export default bstTraversalsModule;
