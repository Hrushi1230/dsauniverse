import { StepBuilder } from "@/engine/builder";
import { count } from "@/engine/algorithms/rowInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  ForestScene,
  ValidationResult,
} from "@/engine/types";

const MAX_NODES = 8;
const MAX_CALLS = 8;

type Call = { find: number } | { a: number; b: number };

const PSEUDOCODE: string[] = [
  "parent[v] <- v and size[v] <- 1 for every v",
  "function find(x)",
  "  if parent[x] is not x",
  "    parent[x] <- find(parent[x])",
  "  return parent[x]",
  "function union(a, b)",
  "  a <- find(a); b <- find(b)",
  "  if a = b, stop: already one group",
  "  if size[a] < size[b], swap a and b",
  "  parent[b] <- a; size[a] <- size[a] + size[b]",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "class UnionFind {",
    "  constructor(n) {",
    "    this.parent = Array.from({ length: n }, (_, v) => v);",
    "    this.size = Array(n).fill(1);",
    "  }",
    "  find(x) {",
    "    if (this.parent[x] !== x)",
    "      this.parent[x] = this.find(this.parent[x]);",
    "    return this.parent[x];",
    "  }",
    "  union(a, b) {",
    "    a = this.find(a);",
    "    b = this.find(b);",
    "    if (a === b) return;",
    "    if (this.size[a] < this.size[b]) [a, b] = [b, a];",
    "    this.parent[b] = a;",
    "    this.size[a] += this.size[b];",
    "  }",
    "}",
  ],
  ts: [
    "class UnionFind {",
    "  parent: number[];",
    "  size: number[];",
    "  constructor(n: number) {",
    "    this.parent = Array.from({ length: n }, (_, v) => v);",
    "    this.size = new Array<number>(n).fill(1);",
    "  }",
    "  find(x: number): number {",
    "    if (this.parent[x] !== x)",
    "      this.parent[x] = this.find(this.parent[x]!);",
    "    return this.parent[x]!;",
    "  }",
    "  union(a: number, b: number): void {",
    "    a = this.find(a);",
    "    b = this.find(b);",
    "    if (a === b) return;",
    "    if (this.size[a]! < this.size[b]!) [a, b] = [b, a];",
    "    this.parent[b] = a;",
    "    this.size[a]! += this.size[b]!;",
    "  }",
    "}",
  ],
  py: [
    "class UnionFind:",
    "    def __init__(self, n):",
    "        self.parent = list(range(n))",
    "        self.size = [1] * n",
    "    def find(self, x):",
    "        if self.parent[x] != x:",
    "            self.parent[x] = self.find(self.parent[x])",
    "        return self.parent[x]",
    "    def union(self, a, b):",
    "        a, b = self.find(a), self.find(b)",
    "        if a == b:",
    "            return",
    "        if self.size[a] < self.size[b]:",
    "            a, b = b, a",
    "        self.parent[b] = a",
    "        self.size[a] += self.size[b]",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [3, 6, 7, 8, 9, 11, 12, 14, 15, 16],
  ts: [5, 8, 9, 10, 11, 13, 14, 16, 17, 18],
  py: [3, 5, 6, 7, 8, 9, 10, 11, 13, 15],
};

const showCall = (c: Call): string => ("find" in c ? `find ${c.find}` : `${c.a}-${c.b}`);
const steps = (path: number[]): string => path.join(" to ");

/** The nodes from x up to its root. */
function climb(parent: number[], x: number): number[] {
  const path = [x];
  while (parent[path[path.length - 1]!] !== path[path.length - 1]!)
    path.push(parent[path[path.length - 1]!]!);
  return path;
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const n = parsed["n"] as number;
  const calls = parsed["ops"] as Call[];
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const parent = Array.from({ length: n }, (_, v) => v);
  const size = Array<number>(n).fill(1);
  let groups = n;

  /* replay the calls once to know how tall the tallest tree gets */
  let levels = 1;
  {
    const p = [...parent];
    const s = [...size];
    const root = (x: number): number => {
      const path = climb(p, x);
      for (const v of path) p[v] = path[path.length - 1]!;
      return path[path.length - 1]!;
    };
    for (const c of calls) {
      if ("find" in c) root(c.find);
      else {
        let [x, y] = [root(c.a), root(c.b)];
        if (x === y) continue;
        if (s[x]! < s[y]!) [x, y] = [y, x];
        p[y] = x;
        s[x]! += s[y]!;
      }
      levels = Math.max(levels, ...p.map((_, v) => climb(p, v).length));
    }
  }

  const frame = (
    stage: string,
    at: number | null,
    lit: Partial<Record<CellState, number[]>> = {},
    hot: number[] = [],
  ): ForestScene => {
    const states: Record<number, CellState> = {};
    for (let v = 0; v < n; v += 1) states[v] = "idle";
    for (const [state, nodes] of Object.entries(lit))
      for (const v of nodes) states[v] = state as CellState;
    return {
      kind: "scene",
      scene: "forest",
      stage,
      track: calls.map((c, i) => ({
        text: showCall(c),
        state:
          i === at ? "active" : stage === "done" || (at !== null && i < at) ? "visited" : "idle",
      })),
      parent: [...parent],
      levels,
      hot,
      readout: [count(groups, "group")],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null),
    codeLine: 1,
    narration: `Every node starts alone, as its own parent, so there are ${count(n, "group")}.`,
    detail:
      "A group is a tree of parent links, and the node on top, the root, stands for the whole group. Two nodes are in the same group exactly when they climb to the same root.",
    phase: "setup",
    isMilestone: true,
  });

  /** climbs from x, then points everything on the way straight at the root */
  const find = (x: number, at: number, keep: number[] = []): number => {
    const path = climb(parent, x);
    const root = path[path.length - 1]!;
    b.bump("links followed", path.length - 1);
    b.emit({
      frame: frame(
        "find",
        at,
        { active: [...keep, root], frontier: path.slice(0, -1) },
        path.slice(0, -1),
      ),
      codeLine: 3,
      narration:
        path.length === 1
          ? `find ${x}: ${x} is its own parent, so it is a root.`
          : `find ${x}: climb from ${steps(path)}. ${root} is its own parent, so it is the root.`,
      phase: "find",
    });
    const far = path.slice(0, -2);
    if (far.length === 0) return root;
    for (const v of far) parent[v] = root;
    b.emit({
      frame: frame("flatten", at, { active: [...keep, root], visited: far }, far),
      codeLine: 4,
      narration: `Point ${far.join(" and ")} straight at ${root}, so the next climb is a single step.`,
      detail:
        "This is path compression. The climb had to be made anyway, and now it never has to be made again.",
      phase: "flatten",
      isMilestone: true,
    });
    return root;
  };

  calls.forEach((c, i) => {
    b.bump("calls");
    if ("find" in c) {
      find(c.find, i);
      return;
    }
    let x = find(c.a, i);
    let y = find(c.b, i, [x]);
    if (x === y) {
      b.emit({
        frame: frame("same", i, { active: [x] }),
        codeLine: 8,
        narration: `${c.a} and ${c.b} both end at ${x}, so they are already in one group.`,
        detail:
          "In a graph this is how a cycle is noticed: the new edge joins two nodes that were connected before.",
        phase: "same",
        isMilestone: true,
      });
      return;
    }
    if (size[x]! < size[y]!) [x, y] = [y, x];
    const [big, small] = [size[x]!, size[y]!];
    parent[y] = x;
    size[x] = big + small;
    groups -= 1;
    b.emit({
      frame: frame("join", i, { active: [x], frontier: [y] }, [y]),
      codeLine: 10,
      narration:
        big === small
          ? `Both groups have size ${big}, so either may lead. Hang ${y} under ${x}.`
          : `The group of ${x} is larger, ${big} against ${small}, so hang ${y} under ${x}.`,
      ...(big > small
        ? {
            detail:
              "Hanging the smaller tree under the larger one keeps the trees low. The other way round, they could grow into long chains.",
          }
        : {}),
      phase: "join",
      isMilestone: true,
    });
  });
  const roots = parent.flatMap((p, v) => (p === v ? [v] : []));
  b.emit({
    frame: frame("done", null, { active: roots }),
    codeLine: 5,
    narration:
      roots.length === 1
        ? `All nodes hang under one root, ${roots[0]}, so everything is connected.`
        : `${count(groups, "group")} are left, one for each root: ${roots.join(", ")}.`,
    phase: "done",
    isMilestone: true,
  });
  const members = roots.map(
    (r) => `{${parent.flatMap((_, v) => (climb(parent, v).at(-1) === r ? [v] : [])).join(", ")}}`,
  );
  return b.finish(
    "union-find",
    `n = ${n}; ${calls.map(showCall).join(", ")}`,
    `Groups: ${members.sort().join(" ")}`,
  );
}

export const unionFindModule: AlgorithmModule = {
  slug: "union-find",
  inputs: [
    { name: "n", label: "Nodes", kind: "number", default: 7, min: 1, max: MAX_NODES },
    {
      name: "ops",
      label: `Calls (up to ${MAX_CALLS}): 0-1 joins two nodes, find 3 looks up a root`,
      kind: "text",
      default: "0-1, 2-3, 0-2, 4-5, 3-4, find 5",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const text = (raw["n"] ?? "").trim();
    const n = Number(text);
    if (text === "" || !Number.isInteger(n) || n < 1 || n > MAX_NODES)
      return { ok: false, error: `Use 1 to ${MAX_NODES} nodes.` };
    const parts = (raw["ops"] ?? "").split(",").map((p) => p.trim());
    if (parts.join("") === "")
      return { ok: false, error: "Enter at least one call, such as 0-1 or find 0." };
    if (parts.length > MAX_CALLS)
      return { ok: false, error: `Use at most ${MAX_CALLS} calls so every one stays readable.` };
    const ops: Call[] = [];
    for (const part of parts) {
      const join = /^(\d+)\s*-\s*(\d+)$/.exec(part);
      const look = /^find\s+(\d+)$/i.exec(part);
      if (!join && !look)
        return { ok: false, error: `"${part}" is not a call. Write 0-1 to join, or find 3.` };
      const nodes = (join ?? look)!.slice(1).map(Number);
      if (nodes.some((v) => v >= n))
        return {
          ok: false,
          error: `"${part}" uses a node that does not exist. Use 0 to ${n - 1}.`,
        };
      if (join && nodes[0] === nodes[1])
        return { ok: false, error: `"${part}" joins a node to itself.` };
      ops.push(join ? { a: nodes[0]!, b: nodes[1]! } : { find: nodes[0]! });
    }
    return { ok: true, parsed: { n, ops } };
  },
  run,
  presets: [
    {
      label: "Joining and flattening",
      values: { n: "7", ops: "0-1, 2-3, 0-2, 4-5, 3-4, find 5" },
    },
    {
      label: "Tallest tree, then flat",
      values: { n: "8", ops: "0-1, 2-3, 4-5, 6-7, 0-2, 4-6, 0-4, find 7" },
    },
    { label: "Small group joins a large one", values: { n: "5", ops: "0-1, 0-2, 3-0, 4-3" } },
    { label: "Already connected", values: { n: "4", ops: "0-1, 1-2, 0-2" } },
    { label: "One node", values: { n: "1", ops: "find 0" } },
  ],
};

export default unionFindModule;
