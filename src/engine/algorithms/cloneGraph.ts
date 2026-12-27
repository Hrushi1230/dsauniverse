import { StepBuilder } from "@/engine/builder";
import { layeredLayout } from "@/engine/layout";
import { parseEdgeList } from "@/engine/algorithms/bfs";
import type {
  AlgorithmModule,
  AlgorithmRun,
  AuxPanel,
  CellState,
  CodeLineMap,
  EdgeState,
  GraphFrame,
  ValidationResult,
} from "@/engine/types";

const PSEUDOCODE: string[] = [
  "function clone(node, copies)",
  "  if node is in copies: return copies[node]",
  "  copy <- new node with node's value",
  "  copies[node] <- copy",
  "  for each neighbour of node",
  "    add clone(neighbour, copies) to copy's neighbours",
  "  return copy",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function cloneGraph(node, copies = new Map()) {",
    "  if (!node) return null;",
    "  if (copies.has(node)) return copies.get(node);",
    "  const copy = new Node(node.val);",
    "  copies.set(node, copy);",
    "  for (const nb of node.neighbors) {",
    "    copy.neighbors.push(cloneGraph(nb, copies));",
    "  }",
    "  return copy;",
    "}",
  ],
  ts: [
    "function cloneGraph(",
    "  node: _Node | null,",
    "  copies = new Map<_Node, _Node>(),",
    "): _Node | null {",
    "  if (!node) return null;",
    "  if (copies.has(node)) return copies.get(node)!;",
    "  const copy = new _Node(node.val);",
    "  copies.set(node, copy);",
    "  for (const nb of node.neighbors) {",
    "    copy.neighbors.push(cloneGraph(nb, copies)!);",
    "  }",
    "  return copy;",
    "}",
  ],
  py: [
    "def clone_graph(node, copies=None):",
    "    copies = {} if copies is None else copies",
    "    if node is None:",
    "        return None",
    "    if node in copies:",
    "        return copies[node]",
    "    copy = Node(node.val)",
    "    copies[node] = copy",
    "    for nb in node.neighbors:",
    "        copy.neighbors.append(clone_graph(nb, copies))",
    "    return copy",
  ],
};

/** Pseudocode line (by index) to the listing line that does it. */
const CODE_MAP: CodeLineMap = {
  js: [1, 3, 4, 5, 6, 7, 9],
  ts: [1, 6, 7, 8, 9, 10, 12],
  py: [1, 5, 7, 8, 9, 10, 11],
};

const edgeKey = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);
const copyName = (id: string): string => `${id}'`;

interface Board {
  nodes: string[];
  edges: Array<{ from: string; to: string }>;
  positions: Record<string, { x: number; y: number }>;
  /** original node -> its copy's neighbour list (the copy exists iff the key does) */
  copies: Map<string, string[]>;
  /** nodes whose copy is finished (all neighbours linked) */
  done: Set<string>;
  /** recursion path, outermost first */
  stack: string[];
  /** the node doing work on this step */
  current: string | null;
  /** a node whose existing copy is being handed back */
  reused: string | null;
  /** the edge being worked on */
  edge: { a: string; b: string } | null;
}

function frameFor(bd: Board): GraphFrame {
  const entries = (a: string, b: string): number =>
    (bd.copies.get(a)?.includes(b) ? 1 : 0) + (bd.copies.get(b)?.includes(a) ? 1 : 0);
  return {
    kind: "graph",
    directed: false,
    weighted: false,
    nodes: bd.nodes.map((id) => {
      const pos = bd.positions[id] ?? { x: 50, y: 50 };
      let state: CellState = "idle";
      if (bd.copies.has(id)) state = bd.done.has(id) ? "visited" : "frontier";
      if (bd.reused === id) state = "found";
      if (bd.current === id) state = "active";
      const node: GraphFrame["nodes"][number] = { id, label: id, x: pos.x, y: pos.y, state };
      if (bd.copies.has(id)) node.badge = copyName(id);
      return node;
    }),
    edges: bd.edges.map((e) => {
      const on = bd.edge && edgeKey(bd.edge.a, bd.edge.b) === edgeKey(e.from, e.to);
      const n = entries(e.from, e.to);
      // active = the edge being worked on; tree = both copies list each other; a
      // half-linked edge stays plain (the "Copies built so far" panel shows it).
      const state: EdgeState = on ? "active" : n === 2 ? "tree" : "idle";
      return { from: e.from, to: e.to, state };
    }),
  };
}

function panels(bd: Board): AuxPanel[] {
  const out: AuxPanel[] = [
    {
      kind: "cost",
      label: "Copies built so far",
      rows: [...bd.copies.entries()].map(([id, list]) => ({
        id,
        item: `${id} → ${copyName(id)}`,
        cost: list.length === 0 ? "[ ]" : `[${list.map(copyName).join(", ")}]`,
      })),
    },
  ];
  out.push({
    kind: "stack",
    label: "clone(…) calls waiting",
    items: bd.stack.map((id, i) => ({ id: `${id}-${i}`, label: id })),
  });
  return out;
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const graph = parsed["graph"] as {
    nodes: string[];
    edges: Array<{ from: string; to: string }>;
    adjacency: Map<string, string[]>;
  };
  const start = parsed["start"] as string;
  const positions = layeredLayout(graph.nodes, (id) => graph.adjacency.get(id) ?? [], [start]);
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const bd: Board = {
    nodes: graph.nodes,
    edges: graph.edges.map((e) => ({ from: e.from, to: e.to })),
    positions,
    copies: new Map(),
    done: new Set(),
    stack: [],
    current: null,
    reused: null,
    edge: null,
  };
  let firstReuseExplained = false;

  b.emit({
    frame: frameFor(bd),
    aux: panels(bd),
    codeLine: 1,
    narration: `We clone the graph starting from ${start}. Every node will get exactly one copy, and a map from each original to its copy keeps track of them.`,
    detail:
      "A graph can loop back on itself, so without the map we would clone the same node again and again, forever.",
    phase: "setup",
    isMilestone: true,
  });

  const clone = (v: string, from: string | null): void => {
    bd.edge = from ? { a: from, b: v } : null;
    if (bd.copies.has(v)) {
      bd.reused = v;
      bd.current = null;
      b.bump("reuses");
      b.emit({
        frame: frameFor(bd),
        aux: panels(bd),
        codeLine: 2,
        narration: `We reached ${v} again, but it already has a copy (${copyName(v)}), so we hand that one back instead of cloning it a second time.`,
        detail: firstReuseExplained
          ? undefined
          : "This check is what stops the clone going round a cycle forever.",
        phase: "reuse",
        isMilestone: !firstReuseExplained,
      });
      firstReuseExplained = true;
      bd.reused = null;
      return;
    }

    bd.copies.set(v, []);
    bd.stack.push(v);
    bd.current = v;
    b.bump("copies");
    b.emit({
      frame: frameFor(bd),
      aux: panels(bd),
      codeLine: 4,
      narration: from
        ? `Following the edge from ${from}, we reach ${v}, which has no copy yet. We make ${copyName(v)} and record it in the map before looking at any neighbour.`
        : `${v} has no copy yet. We make ${copyName(v)} and record it in the map before looking at any neighbour.`,
      phase: "copy",
      isMilestone: true,
    });

    for (const nb of graph.adjacency.get(v) ?? []) {
      clone(nb, v);
      bd.current = v;
      bd.edge = { a: v, b: nb };
      bd.copies.get(v)!.push(nb);
      b.bump("links");
      b.emit({
        frame: frameFor(bd),
        aux: panels(bd),
        codeLine: 6,
        narration: `${copyName(nb)} comes back, so we add it to the neighbour list of ${copyName(v)}.`,
        phase: "link",
      });
    }

    bd.stack.pop();
    bd.done.add(v);
    bd.edge = null;
    bd.current = bd.stack[bd.stack.length - 1] ?? null;
    b.emit({
      frame: frameFor(bd),
      aux: panels(bd),
      codeLine: 7,
      narration:
        bd.stack.length === 0
          ? `Every neighbour of ${v} is linked, so ${copyName(v)} is complete and the whole clone is finished.`
          : `Every neighbour of ${v} is linked, so ${copyName(v)} is complete and we return it to ${bd.stack[bd.stack.length - 1]}.`,
      phase: "return",
    });
  };

  clone(start, null);

  const copied = bd.copies.size;
  const links = [...bd.copies.values()].reduce((sum, l) => sum + l.length, 0);
  const skipped = graph.nodes.filter((id) => !bd.copies.has(id));
  b.emit({
    frame: frameFor(bd),
    aux: panels(bd),
    codeLine: 7,
    narration:
      skipped.length > 0
        ? `The clone has ${copied} nodes. ${skipped.join(", ")} cannot be reached from ${start}, so they are not copied.`
        : `The clone has ${copied} nodes and ${links} neighbour links, the same shape as the original.`,
    phase: "done",
    isMilestone: true,
  });

  return b.finish(
    "clone-graph",
    `${graph.nodes.length} nodes, ${graph.edges.length} edges, starting at ${start}`,
    `Cloned ${copied} nodes with ${links} neighbour links`,
  );
}

export const cloneGraphModule: AlgorithmModule = {
  slug: "clone-graph",
  inputs: [
    {
      name: "graph",
      label: "Edges",
      kind: "graph",
      default: "1-2, 2-3, 3-4, 4-1",
      help: 'One edge per pair, like "1-2". The graph is undirected.',
    },
    { name: "start", label: "Start node", kind: "text", default: "1" },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    if ((raw["graph"] ?? "").includes(":")) {
      return { ok: false, error: "Clone Graph has no edge weights. Write edges like 1-2." };
    }
    const parsedGraph = parseEdgeList(raw["graph"] ?? "");
    if (!parsedGraph.ok) return { ok: false, error: parsedGraph.error };
    const start = (raw["start"] ?? "").trim();
    if (start.length === 0) return { ok: false, error: "Enter the node to start cloning from." };
    if (!parsedGraph.graph.adjacency.has(start)) {
      return {
        ok: false,
        error: `"${start}" is not a node in this graph. Available nodes: ${parsedGraph.graph.nodes.join(", ")}.`,
      };
    }
    return { ok: true, parsed: { graph: parsedGraph.graph, start } };
  },
  run,
  presets: [
    { label: "A square (cycle of 4)", values: { graph: "1-2, 2-3, 3-4, 4-1", start: "1" } },
    { label: "A chain, no cycle", values: { graph: "1-2, 2-3, 3-4", start: "1" } },
    {
      label: "Triangle with a tail",
      values: { graph: "1-2, 2-3, 3-1, 3-4", start: "1" },
    },
    { label: "A hub with four spokes", values: { graph: "1-2, 1-3, 1-4, 1-5", start: "1" } },
  ],
};

export default cloneGraphModule;
