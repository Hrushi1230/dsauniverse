import { NODE_MAX, NODE_MIN, parseNodes } from "@/engine/algorithms/listInput";
import type { CellState, TreeStageScene } from "@/engine/types";

export const MAX_TREE_NODES = 9;
export const MAX_TREE_LEVELS = 5;

export interface TreeVertex {
  id: string;
  val: number;
  level: number;
  parent: TreeVertex | null;
  left: TreeVertex | null;
  right: TreeVertex | null;
}

export type TreeItems = Array<number | null>;

/** Builds a tree from level order; `null` is a missing child and has no children of its own. */
export function buildTree(items: TreeItems): TreeVertex[] {
  const nodes: TreeVertex[] = [];
  const add = (val: number, parent: TreeVertex | null): TreeVertex => {
    const node: TreeVertex = {
      id: `t${nodes.length}`,
      val,
      level: parent ? parent.level + 1 : 0,
      parent,
      left: null,
      right: null,
    };
    nodes.push(node);
    return node;
  };
  if (items.length === 0 || items[0] === null) return nodes;
  add(items[0]!, null);
  let next = 1;
  for (let i = 0; i < nodes.length && next < items.length; i += 1) {
    for (const side of ["left", "right"] as const) {
      const val = items[next] ?? null;
      next += 1;
      if (val !== null) nodes[i]![side] = add(val, nodes[i]!);
    }
  }
  return nodes;
}

/** Reads `3, 9, 20, null, null, 15, 7`. An empty box is the empty tree. */
export function parseTree(
  raw: string,
  max = MAX_TREE_NODES,
): { ok: true; items: TreeItems } | { ok: false; error: string } {
  const tokens = raw.split(/[,\s]+/).filter((t) => t !== "");
  const items: TreeItems = [];
  for (const token of tokens) {
    if (/^(null|none)$/i.test(token)) {
      items.push(null);
      continue;
    }
    const value = Number(token);
    if (!Number.isInteger(value))
      return { ok: false, error: `"${token}" is not a whole number or null.` };
    if (value < NODE_MIN || value > NODE_MAX)
      return { ok: false, error: `Use whole numbers from ${NODE_MIN} to ${NODE_MAX}.` };
    items.push(value + 0);
  }
  while (items.length > 0 && items[items.length - 1] === null) items.pop();
  const count = items.filter((v) => v !== null).length;
  if (count > max) return { ok: false, error: `That tree has ${count} nodes. Use at most ${max}.` };
  const nodes = buildTree(items);
  if (nodes.length < count)
    return {
      ok: false,
      error: "Some values have no parent. A null has no children, so list none for it.",
    };
  if (nodes.some((v) => v.level >= MAX_TREE_LEVELS))
    return { ok: false, error: `That tree is too deep. Use at most ${MAX_TREE_LEVELS} levels.` };
  return { ok: true, items };
}

export const childrenOf = (v: TreeVertex): TreeVertex[] =>
  [v.left, v.right].filter((c): c is TreeVertex => c !== null);

/** The tree as the site writes it: level order, no trailing nulls. */
export function levelOrderItems(root: TreeVertex | null): TreeItems {
  const out: TreeItems = [];
  const queue: Array<TreeVertex | null> = [root];
  for (const v of queue) {
    out.push(v ? v.val : null);
    if (v) queue.push(v.left, v.right);
  }
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  return out;
}

export const showItems = (items: TreeItems): string => `[${items.map(String).join(", ")}]`;
export const showValues = (nodes: TreeVertex[]): string =>
  nodes
    .map((v) => String(v.val))
    .join(", ")
    .replace(/, ([^,]+)$/, " and $1");

/** The parts of a tree frame that are the same for every question. */
export function treeFrame(
  nodes: TreeVertex[],
  stage: string,
  stateOf: (v: TreeVertex) => CellState,
  more: Partial<TreeStageScene> & {
    badge?: (v: TreeVertex) => string | undefined;
    path?: (child: TreeVertex) => boolean;
  } = {},
): TreeStageScene {
  const { badge, path, ...rest } = more;
  const slot = new Map<string, number>();
  const walk = (v: TreeVertex | null): void => {
    if (!v) return;
    walk(v.left);
    slot.set(v.id, slot.size);
    walk(v.right);
  };
  walk(nodes[0] ?? null);
  const states: Record<number, CellState> = {};
  nodes.forEach((v, i) => (states[i] = stateOf(v)));
  return {
    kind: "scene",
    scene: "tree-stage",
    stage,
    slots: nodes.length,
    levels: nodes.reduce((most, v) => Math.max(most, v.level + 1), 0),
    ladder: false,
    eye: false,
    sees: null,
    band: null,
    nodes: nodes.map((v, i) => {
      const mark = badge?.(v);
      return {
        id: v.id,
        text: String(v.val),
        slot: slot.get(v.id)!,
        level: v.level,
        state: states[i]!,
        ...(mark === undefined ? {} : { badge: mark }),
      };
    }),
    edges: nodes
      .filter((v) => v.parent)
      .map((v) => ({
        from: v.parent!.id,
        to: v.id,
        tone: path?.(v) ? ("path" as const) : ("idle" as const),
      })),
    shelves: [],
    readout: [],
    ...rest,
    states,
  };
}

/** Is `up` on the way from `v` to the root (or `v` itself)? */
export function isAbove(up: TreeVertex, v: TreeVertex | null): boolean {
  for (let x = v; x; x = x.parent) if (x === up) return true;
  return false;
}

export const TREE_HELP =
  "Level order, null for a missing child. Whole numbers from -99 to 99, at most 5 levels.";

/** Two questions hand over the level-order array itself, so their listings rebuild the tree. */
export const BUILD_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "",
    "function build(a) {",
    "  if (a.length === 0) return null;",
    "  const make = (val) =>",
    "    ({ val, left: null, right: null });",
    "  const root = make(a[0]);",
    "  const queue = [root];",
    "  let i = 1;",
    "  for (const node of queue) {",
    '    for (const side of ["left", "right"]) {',
    "      const val = a[i++] ?? null;",
    "      if (val === null) continue;",
    "      node[side] = make(val);",
    "      queue.push(node[side]);",
    "    }",
    "  }",
    "  return root;",
    "}",
  ],
  ts: [
    "",
    "type Item = number | null;",
    "interface TreeNode {",
    "  val: number;",
    "  left: TreeNode | null;",
    "  right: TreeNode | null;",
    "}",
    "",
    "function build(a: Item[]): TreeNode | null {",
    "  if (a.length === 0) return null;",
    "  const make = (val: number): TreeNode =>",
    "    ({ val, left: null, right: null });",
    "  const root = make(a[0]!);",
    "  const queue = [root];",
    "  let i = 1;",
    "  for (const node of queue) {",
    '    for (const side of ["left", "right"] as const) {',
    "      const val = a[i++] ?? null;",
    "      if (val === null) continue;",
    "      const child = make(val);",
    "      node[side] = child;",
    "      queue.push(child);",
    "    }",
    "  }",
    "  return root;",
    "}",
  ],
  py: [
    "",
    "class Node:",
    "    def __init__(self, val):",
    "        self.val = val",
    "        self.left = self.right = None",
    "",
    "def build(a):",
    "    if not a:",
    "        return None",
    "    root = Node(a[0])",
    "    queue, i = [root], 1",
    "    for node in queue:",
    '        for side in ("left", "right"):',
    "            if i < len(a) and a[i] is not None:",
    "                child = Node(a[i])",
    "                setattr(node, side, child)",
    "                queue.append(child)",
    "            i += 1",
    "    return root",
  ],
};

/** A binary search tree grown by inserting values one by one; a value already in it is skipped. */
export function growBst(values: number[]): TreeVertex[] {
  const nodes: TreeVertex[] = [];
  values.forEach((val, i) => {
    let parent: TreeVertex | null = null;
    let node: TreeVertex | null = nodes[0] ?? null;
    while (node && node.val !== val) {
      parent = node;
      node = val < node.val ? node.left : node.right;
    }
    if (node) return;
    const made: TreeVertex = {
      id: `x${i}`,
      val,
      level: parent ? parent.level + 1 : 0,
      parent,
      left: null,
      right: null,
    };
    if (parent) parent[val < parent.val ? "left" : "right"] = made;
    nodes.push(made);
  });
  return nodes;
}

/** Reads values to insert, keeping the tree inside the canvas. */
export function parseInserts(
  raw: string,
  max: number,
): { ok: true; values: number[] } | { ok: false; error: string } {
  const list = parseNodes(raw, max);
  if (!list.ok) return list;
  if (list.values.length === 0) return { ok: false, error: "Enter at least one value." };
  if (growBst(list.values).some((v) => v.level >= MAX_TREE_LEVELS))
    return {
      ok: false,
      error: `In that order the tree grows deeper than ${MAX_TREE_LEVELS} levels. Mix larger and smaller values.`,
    };
  return list;
}
