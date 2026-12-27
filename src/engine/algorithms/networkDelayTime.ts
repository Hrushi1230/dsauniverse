import { count } from "@/engine/algorithms/rowInput";
import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  RingScene,
  ValidationResult,
} from "@/engine/types";

const PSEUDOCODE: string[] = [
  "function networkDelayTime(times, n, k)",
  "  time[v] <- infinity for all v; time[k] <- 0",
  "  while some node is not reached for good",
  "    u <- the one of them with the smallest time",
  "    if time[u] is infinity, return -1",
  "    u is reached for good",
  "    for each arrow u -> v that takes w",
  "      time[v] <- min(time[v], time[u] + w)",
  "  return the largest time",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function networkDelayTime(times, n, k) {",
    "  const time = Array(n + 1).fill(Infinity);",
    "  const roads = time.map(() => []);",
    "  for (const [u, v, w] of times)",
    "    roads[u].push([v, w]);",
    "  time[k] = 0;",
    "  const left = new Set(time.keys());",
    "  left.delete(0);",
    "  while (left.size > 0) {",
    "    let u = 0;",
    "    for (const v of left)",
    "      if (time[v] < time[u]) u = v;",
    "    if (u === 0) return -1;",
    "    left.delete(u);",
    "    for (const [v, w] of roads[u]) {",
    "      const t = time[u] + w;",
    "      if (t < time[v]) time[v] = t;",
    "    }",
    "  }",
    "  return Math.max(...time.slice(1));",
    "}",
  ],
  ts: [
    "function networkDelayTime(",
    "  times: [number, number, number][],",
    "  n: number,",
    "  k: number,",
    "): number {",
    "  const time: number[] = [];",
    "  for (let v = 0; v <= n; v++)",
    "    time.push(Infinity);",
    "  const roads: [number, number][][] =",
    "    time.map(() => []);",
    "  for (const [u, v, w] of times)",
    "    roads[u]!.push([v, w]);",
    "  time[k] = 0;",
    "  const left = new Set(time.keys());",
    "  left.delete(0);",
    "  while (left.size > 0) {",
    "    let u = 0;",
    "    for (const v of left)",
    "      if (time[v]! < time[u]!) u = v;",
    "    if (u === 0) return -1;",
    "    left.delete(u);",
    "    for (const [v, w] of roads[u]!) {",
    "      const t = time[u]! + w;",
    "      if (t < time[v]!) time[v] = t;",
    "    }",
    "  }",
    "  return Math.max(...time.slice(1));",
    "}",
  ],
  py: [
    "def network_delay_time(times, n, k):",
    "    never = float('inf')",
    "    time = [never] * (n + 1)",
    "    roads = [[] for _ in range(n + 1)]",
    "    for u, v, w in times:",
    "        roads[u].append((v, w))",
    "    time[k] = 0",
    "    left = set(range(1, n + 1))",
    "    while left:",
    "        u = min(left, key=lambda v: time[v])",
    "        if time[u] == never:",
    "            return -1",
    "        left.remove(u)",
    "        for v, w in roads[u]:",
    "            time[v] = min(time[v], time[u] + w)",
    "    return max(time[1:])",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 6, 9, 12, 13, 14, 15, 17, 20],
  ts: [5, 13, 16, 19, 20, 21, 22, 24, 27],
  py: [1, 7, 9, 10, 12, 13, 14, 15, 16],
};

export const MAX_NODES = 6;
export const MAX_ARROWS = 8;
type Arrow = [from: number, to: number, time: number];

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const times = parsed["times"] as Arrow[];
  const n = parsed["n"] as number;
  const k = parsed["k"] as number;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const nodes = Array.from({ length: n }, (_, i) => i + 1);
  const time = new Map(nodes.map((v) => [v, v === k ? 0 : Infinity]));
  /** reached for good, in the order the signal arrives */
  const reached: number[] = [];
  /** the arrow that brought each node its best time so far */
  const via = new Map<number, number>();
  const at = (v: number): number => time.get(v)!;

  const frame = (
    stage: string,
    now: number | null,
    hot: number | null,
    readout: string,
  ): RingScene => {
    const over = stage === "done" || stage === "missing";
    const last = reached[reached.length - 1];
    const drawn = nodes.map((id): RingScene["nodes"][number] => {
      const state: CellState = over
        ? !reached.includes(id)
          ? "excluded"
          : stage === "done" && id === last
            ? "found"
            : "visited"
        : id === now
          ? "active"
          : reached.includes(id)
            ? "visited"
            : at(id) < Infinity
              ? "frontier"
              : "idle";
      return { id, sub: at(id) === Infinity ? "at ∞" : `at ${at(id)}`, state };
    });
    return {
      kind: "scene",
      scene: "ring",
      stage,
      nodes: drawn,
      subChars: 6,
      edges: times.map(([from, to, w], i) => ({
        from,
        to,
        label: String(w),
        tone: i === hot ? "hot" : via.get(to) === i ? "kept" : "idle",
      })),
      strip: {
        labels: ["node", "time"],
        items: reached.map((v) => ({
          node: v,
          sub: String(at(v)),
          state: drawn[v - 1]!.state,
        })),
      },
      readout: [readout],
      states: Object.fromEntries(drawn.map((v, i) => [i, v.state])),
    };
  };

  b.emit({
    frame: frame("setup", null, null, `start ${k}`),
    codeLine: 2,
    narration: `The signal starts at node ${k} at time 0${n > 1 ? "; no other node has a time yet" : ""}.`,
    detail:
      "The number on an arrow is how long the signal needs along it. The strip below fills in the order the nodes hear the signal, so its last time is the answer.",
    phase: "setup",
    isMilestone: true,
  });
  while (reached.length < n) {
    const left = nodes.filter((v) => !reached.includes(v));
    const u = left.reduce((x, v) => (at(v) < at(x) ? v : x));
    if (at(u) === Infinity) break;
    const rivals = left.filter((v) => at(v) < Infinity).length;
    reached.push(u);
    b.bump("nodes reached");
    b.emit({
      frame: frame("reach", u, null, `clock ${at(u)}`),
      codeLine: 6,
      narration:
        u === k
          ? `Node ${u} has the signal at time 0.`
          : rivals === 1
            ? `Only node ${u} has a signal on its way, so it is reached at time ${at(u)}.`
            : `Of the ${rivals} nodes with a signal on its way, node ${u} is first, at time ${at(u)}.`,
      ...(u !== k && reached.length === 2
        ? {
            detail:
              "This time is final. Any other route would first pass a node that hears the signal at the same time or later, and no arrow takes less than 0.",
          }
        : {}),
      phase: "reach",
      isMilestone: true,
    });
    times.forEach(([from, v, w], i) => {
      if (from !== u) return;
      const t = at(u) + w;
      const old = at(v);
      const better = t < old;
      if (better) {
        time.set(v, t);
        via.set(v, i);
      }
      b.bump("arrows tried");
      b.emit({
        frame: frame("send", u, i, `${at(u)} + ${w} = ${t}`),
        codeLine: 8,
        narration: `Node ${u} sends to node ${v}: ${at(u)} + ${w} = ${t}, ${
          better
            ? old === Infinity
              ? "its first time"
              : `sooner than ${old}`
            : `no sooner than ${old}, so nothing changes`
        }.`,
        phase: "send",
      });
    });
  }
  const ok = reached.length === n;
  const last = reached[reached.length - 1]!;
  const missing = nodes.filter((v) => !reached.includes(v));
  b.emit({
    frame: frame(ok ? "done" : "missing", null, null, `answer ${ok ? at(last) : -1}`),
    codeLine: ok ? 9 : 5,
    narration: ok
      ? n === 1
        ? "The only node has the signal from the start, so return 0."
        : `Node ${last} is the last to hear it, so all ${n} nodes have the signal at time ${at(last)}.`
      : `No arrow leads on to ${missing.length === 1 ? "node" : "nodes"} ${missing.join(", ")}, so the signal never gets there: return -1.`,
    phase: ok ? "done" : "missing",
    isMilestone: true,
  });
  return b.finish(
    "network-delay-time",
    `${count(n, "node")}, start ${k}, arrows [${times.map(([u, v, w]) => `${u}-${v}:${w}`).join(", ")}]`,
    `Time = ${ok ? at(last) : -1}`,
  );
}

const whole = (raw: string | undefined, max: number): number | null => {
  const text = (raw ?? "").trim();
  const v = Number(text);
  return text !== "" && Number.isInteger(v) && v >= 1 && v <= max ? v : null;
};

export const networkDelayTimeModule: AlgorithmModule = {
  slug: "network-delay-time",
  inputs: [
    {
      name: "times",
      label: `Arrows (up to ${MAX_ARROWS}; 2-1:4 means 2 to 1 in time 4)`,
      kind: "text",
      default: "1-2:4, 1-3:1, 3-2:2, 2-4:1, 3-4:6, 4-5:3",
    },
    { name: "n", label: "Nodes", kind: "number", default: 5, min: 1, max: MAX_NODES },
    { name: "k", label: "Start node", kind: "number", default: 1, min: 1, max: MAX_NODES },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const n = whole(raw["n"], MAX_NODES);
    if (n === null)
      return { ok: false, error: `Use a whole number of nodes from 1 to ${MAX_NODES}.` };
    const k = whole(raw["k"], n);
    if (k === null) return { ok: false, error: `The start must be a node from 1 to ${n}.` };
    const list = (raw["times"] ?? "").trim();
    const parts = list === "" ? [] : list.split(",").map((p) => p.trim());
    if (parts.length > MAX_ARROWS)
      return { ok: false, error: `Use at most ${MAX_ARROWS} arrows so they stay readable.` };
    const times: Arrow[] = [];
    for (const part of parts) {
      const m = /^(\d+)\s*-\s*(\d+)\s*:\s*(\d+)$/.exec(part);
      if (!m) return { ok: false, error: `"${part}" is not an arrow. Write it like 2-1:4.` };
      const [u, v, w] = [Number(m[1]), Number(m[2]), Number(m[3])];
      if (u < 1 || v < 1 || u > n || v > n)
        return { ok: false, error: `"${part}" uses a node that is not between 1 and ${n}.` };
      if (u === v) return { ok: false, error: `"${part}" leads back to the same node.` };
      if (w > 99) return { ok: false, error: `"${part}" takes too long. Use times from 0 to 99.` };
      if (times.some((t) => t[0] === u && t[1] === v))
        return { ok: false, error: `There are two arrows from ${u} to ${v}. Keep one.` };
      times.push([u, v, w]);
    }
    return { ok: true, parsed: { times, n, k } };
  },
  run,
  cost: { time: "O(n² + arrows)", space: "O(n + arrows)" },
  presets: [
    {
      label: "Detour is faster",
      values: { times: "1-2:4, 1-3:1, 3-2:2, 2-4:1, 3-4:6, 4-5:3", n: "5", k: "1" },
    },
    { label: "Textbook", values: { times: "2-1:1, 2-3:1, 3-4:1", n: "4", k: "2" } },
    { label: "Never reached", values: { times: "1-2:1", n: "2", k: "2" } },
    {
      label: "Both directions",
      values: { times: "1-2:5, 2-1:3, 1-3:2, 3-2:1, 2-4:2, 4-3:7", n: "4", k: "1" },
    },
  ],
};

export default networkDelayTimeModule;
