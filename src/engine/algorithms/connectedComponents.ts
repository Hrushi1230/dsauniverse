import { StepBuilder } from "@/engine/builder";
import { count } from "@/engine/algorithms/rowInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  GroupsScene,
  ValidationResult,
} from "@/engine/types";

export const MAX_NODES = 8;
export const MAX_EDGES = 8;

const PSEUDOCODE: string[] = [
  "function countComponents(n, edges)",
  "  parent[x] <- x for every node; count <- n",
  "  for each edge (a, b)",
  "    ra <- find(a); rb <- find(b)",
  "    if ra = rb, they are already together: continue",
  "    parent[rb] <- ra; count <- count - 1",
  "  return count",
  "find(x): follow parent until a node is its own parent",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function countComponents(n, edges) {",
    "  const parent = [...Array(n).keys()];",
    "  const find = (x) => {",
    "    if (parent[x] !== x)",
    "      parent[x] = find(parent[x]);",
    "    return parent[x];",
    "  };",
    "  let count = n;",
    "  for (const [a, b] of edges) {",
    "    const ra = find(a), rb = find(b);",
    "    if (ra === rb) continue;",
    "    parent[rb] = ra;",
    "    count--;",
    "  }",
    "  return count;",
    "}",
  ],
  ts: [
    "function countComponents(",
    "  n: number, edges: [number, number][],",
    "): number {",
    "  const parent = [...Array(n).keys()];",
    "  const find = (x: number): number => {",
    "    if (parent[x] !== x)",
    "      parent[x] = find(parent[x]!);",
    "    return parent[x]!;",
    "  };",
    "  let count = n;",
    "  for (const [a, b] of edges) {",
    "    const ra = find(a), rb = find(b);",
    "    if (ra === rb) continue;",
    "    parent[rb] = ra;",
    "    count--;",
    "  }",
    "  return count;",
    "}",
  ],
  py: [
    "def count_components(n, edges):",
    "    parent = list(range(n))",
    "    def find(x):",
    "        if parent[x] != x:",
    "            parent[x] = find(parent[x])",
    "        return parent[x]",
    "    count = n",
    "    for a, b in edges:",
    "        ra, rb = find(a), find(b)",
    "        if ra == rb:",
    "            continue",
    "        parent[rb] = ra",
    "        count -= 1",
    "    return count",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 9, 10, 11, 12, 15, 5],
  ts: [1, 4, 11, 12, 13, 14, 17, 7],
  py: [1, 2, 8, 9, 10, 12, 14, 5],
};

type Edge = [number, number];

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const n = parsed["n"] as number;
  const edges = parsed["edges"] as Edge[];
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const parent = Array.from({ length: n }, (_, i) => i);
  let groups = n;
  /** nodes from x up to its root */
  const walk = (x: number): number[] => {
    const path = [x];
    while (parent[x] !== x) path.push((x = parent[x]!));
    return path;
  };
  const rootOf = (x: number): number => walk(x).at(-1)!;

  const frame = (stage: string, at: number | null, drawn: number, on: number[]): GroupsScene => {
    const edge: number[] = at === null ? [] : edges[at]!;
    const members = new Map<number, number[]>();
    for (let v = 0; v < n; v += 1) {
      const r = rootOf(v);
      members.set(r, [...(members.get(r) ?? []), v]);
    }
    const states: Record<number, CellState> = {};
    for (let v = 0; v < n; v += 1) {
      if (edge.includes(v)) states[v] = "active";
      else if (on.includes(v)) states[v] = "frontier";
      else states[v] = members.get(rootOf(v))!.length > 1 || stage === "done" ? "visited" : "idle";
    }
    return {
      kind: "scene",
      scene: "groups",
      stage,
      n,
      track: edges.map(([a, z], i) => ({
        text: `${a}-${z}`,
        state:
          stage === "done" || (at !== null && i < at) ? "visited" : i === at ? "active" : "idle",
      })),
      parent: [...parent],
      // in the order of their smallest node, so an untouched group keeps its place in the line
      groups: [...members].map(([root, list]) => ({
        root,
        members: list,
        hot: stage !== "find" && edge.some((v) => list.includes(v)),
      })),
      edges: edges
        .slice(0, drawn)
        .map(([a, z], id) => ({ id, a, b: z, hot: id === at && stage !== "find" })),
      readout: [`groups ${groups}`],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null, 0, []),
    codeLine: 2,
    narration: `Without edges, each of the ${count(n, "node")} is a group of its own, so start at ${n}.`,
    detail:
      "Every group has one root that stands for all of it. A node is a root when it is its own parent. Two nodes are connected exactly when they lead to the same root.",
    phase: "setup",
    isMilestone: true,
  });
  edges.forEach(([a, z], i) => {
    const ways = [walk(a), walk(z)];
    const [ra, rz] = ways.map((w) => w.at(-1)!) as [number, number];
    // find() hangs every node it passed directly under the root
    let shortened = 0;
    for (const [way, root] of [
      [ways[0]!, ra],
      [ways[1]!, rz],
    ] as const)
      for (const v of way.slice(0, -1))
        if (parent[v] !== root) {
          parent[v] = root;
          shortened += 1;
        }
    b.bump("edges read");
    b.emit({
      frame: frame("find", i, i, ways.flat()),
      codeLine: shortened > 0 ? 8 : 4,
      narration: `Edge ${a}-${z}: ${a === ra ? `${a} is a root itself` : `${ways[0]!.join(" → ")} leads to root ${ra}`}, and ${
        z === rz ? `${z} is a root itself` : `${ways[1]!.join(" → ")} leads to root ${rz}`
      }.`,
      ...(shortened > 0
        ? {
            detail:
              "On the way back, find points every node it passed straight at the root. The next search from there takes a single step.",
          }
        : {}),
      phase: "find",
    });
    if (ra === rz) {
      b.emit({
        frame: frame("same", i, i + 1, []),
        codeLine: 5,
        narration: `Both have root ${ra}, so ${a} and ${z} were already connected and the count stays ${groups}.`,
        phase: "same",
        isMilestone: true,
      });
      return;
    }
    parent[rz] = ra;
    groups -= 1;
    b.bump("groups joined");
    b.emit({
      frame: frame("join", i, i + 1, [ra, rz]),
      codeLine: 6,
      narration: `The roots differ: hang root ${rz} under root ${ra}, and two groups become one, leaving ${groups}.`,
      phase: "join",
      isMilestone: true,
    });
  });
  b.emit({
    frame: frame("done", null, edges.length, []),
    codeLine: 7,
    narration: `${edges.length === 0 ? "There are no edges" : "Every edge has been read"}, so the graph has ${count(groups, "connected component")}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish(
    "number-of-connected-components",
    `n = ${n}, edges [${edges.map((e) => e.join("-")).join(", ")}]`,
    `Components = ${groups}`,
  );
}

export const connectedComponentsModule: AlgorithmModule = {
  slug: "number-of-connected-components",
  inputs: [
    { name: "n", label: "Nodes (n)", kind: "number", default: 6, min: 1, max: MAX_NODES },
    {
      name: "edges",
      label: `Edges (up to ${MAX_EDGES}, such as 0-1)`,
      kind: "text",
      default: "0-1, 1-2, 3-4, 0-2",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const text = (raw["n"] ?? "").trim();
    const n = Number(text);
    if (text === "" || !Number.isInteger(n) || n < 1 || n > MAX_NODES)
      return { ok: false, error: `n must be a whole number from 1 to ${MAX_NODES}.` };
    const list = (raw["edges"] ?? "").trim();
    const parts = list === "" ? [] : list.split(",").map((p) => p.trim());
    if (parts.length > MAX_EDGES) return { ok: false, error: `Use at most ${MAX_EDGES} edges.` };
    const edges: Edge[] = [];
    for (const part of parts) {
      const match = /^(\d+)\s*-\s*(\d+)$/.exec(part);
      if (!match) return { ok: false, error: `"${part}" is not an edge. Write it like 0-1.` };
      const [a, z] = [Number(match[1]), Number(match[2])];
      if (a >= n || z >= n)
        return { ok: false, error: `"${part}" uses a node that is not between 0 and ${n - 1}.` };
      if (a === z) return { ok: false, error: `"${part}" joins a node to itself.` };
      edges.push([a, z]);
    }
    return { ok: true, parsed: { n, edges } };
  },
  run,
  cost: { time: "O(n + e log n)", space: "O(n)" },
  presets: [
    { label: "One edge changes nothing", values: { n: "6", edges: "0-1, 1-2, 3-4, 0-2" } },
    { label: "Two groups", values: { n: "5", edges: "0-1, 1-2, 3-4" } },
    { label: "All connected", values: { n: "5", edges: "0-1, 1-2, 2-3, 3-4" } },
    {
      label: "Groups that merge late",
      values: { n: "8", edges: "0-1, 2-3, 4-5, 6-7, 2-1, 6-4, 7-3" },
    },
    { label: "No edges", values: { n: "3", edges: "" } },
  ],
};

export default connectedComponentsModule;
