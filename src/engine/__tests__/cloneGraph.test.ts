import { describe, expect, it } from "vitest";
import { cloneGraphModule as mod } from "@/engine/algorithms/cloneGraph";
import { resolveCodeLine } from "@/engine/builder";
import type { AlgorithmRun, GraphFrame } from "@/engine/types";

function runOn(edges: string[], start: string): AlgorithmRun {
  const v = mod.validate({ graph: edges.join(", "), start });
  if (!v.ok) throw new Error(v.error);
  return mod.run(v.parsed);
}

/** Independent reference: iterative deep clone with a plain object as the map. */
function reference(adj: Record<string, string[]>, start: string) {
  const copies: Record<string, string[]> = {};
  const work = [start];
  copies[start] = [];
  while (work.length > 0) {
    const v = work.pop()!;
    copies[v] = [...adj[v]!];
    for (const nb of adj[v]!) {
      if (copies[nb] === undefined) {
        copies[nb] = [];
        work.push(nb);
      }
    }
  }
  return copies;
}

function check(edgePairs: Array<[string, string]>, start: string) {
  const edges = edgePairs.map(([a, b]) => `${a}-${b}`);
  const adj: Record<string, string[]> = {};
  for (const [a, b] of edgePairs) {
    (adj[a] ??= []).push(b);
    (adj[b] ??= []).push(a);
  }
  const run = runOn(edges, start);
  const want = reference(adj, start);
  const reachable = Object.keys(want);
  const sumDeg = reachable.reduce((s, v) => s + adj[v]!.length, 0);
  expect(run.truncated ?? false).toBe(false);

  const tc = run.totalCounters;
  expect(tc["copies"]).toBe(reachable.length);
  expect(tc["links"]).toBe(sumDeg);
  expect(tc["reuses"] ?? 0).toBe(sumDeg - (reachable.length - 1));
  expect(run.result).toBe(`Cloned ${reachable.length} nodes with ${sumDeg} neighbour links`);

  let prevCopies = new Set<string>();
  let prevLists: Record<string, string[]> = {};
  let created = 0;
  for (const st of run.steps) {
    const f = st.frame as GraphFrame;
    expect(st.codeLine).toBeGreaterThanOrEqual(1);
    expect(st.codeLine).toBeLessThanOrEqual(run.pseudocode.length);
    for (const lang of ["js", "ts", "py"] as const) {
      expect(resolveCodeLine(run, lang, st.codeLine)).not.toBeNull();
    }
    const panel = st.aux![0]! as { rows: { id: string; item: string; cost: string }[] };
    const stack = st.aux![1]! as { items: { label: string }[] };
    const lists: Record<string, string[]> = {};
    for (const r of panel.rows) {
      const inner = r.cost.slice(1, -1).trim();
      lists[r.id] = inner === "" ? [] : inner.split(", ").map((x) => x.slice(0, -1));
    }
    const hasCopy = new Set(Object.keys(lists));
    // a node is badged with its copy exactly when the map has it
    for (const n of f.nodes) {
      expect(n.badge).toBe(hasCopy.has(n.id) ? `${n.id}'` : undefined);
      if (!hasCopy.has(n.id)) expect(n.state).toBe("idle");
    }
    expect(f.nodes.filter((n) => n.state === "active").length).toBeLessThanOrEqual(1);
    // copies are only ever added, one at a time, and lists only grow
    for (const v of prevCopies) expect(hasCopy.has(v)).toBe(true);
    for (const [v, l] of Object.entries(prevLists)) expect(lists[v]!.slice(0, l.length)).toEqual(l);
    // the call stack matches the nodes drawn as waiting or active
    const onStack = stack.items.map((i) => i.label);
    expect(new Set(onStack).size).toBe(onStack.length); // the map stops any node entering twice
    for (const id of onStack) expect(hasCopy.has(id)).toBe(true);
    // an edge is drawn complete (tree) exactly when both neighbour lists hold it,
    // unless it is the one edge being worked on right now (active)
    expect(f.edges.filter((e) => e.state === "active").length).toBeLessThanOrEqual(1);
    for (const e of f.edges) {
      const both = Boolean(lists[e.from]?.includes(e.to) && lists[e.to]?.includes(e.from));
      if (e.state === "tree") expect(both).toBe(true);
      if (both && e.state !== "active") expect(e.state).toBe("tree");
      if (!both && e.state !== "active") expect(e.state).toBe("idle");
    }

    if (st.phase === "copy") {
      created += 1;
      expect(hasCopy.size).toBe(prevCopies.size + 1);
      const fresh = [...hasCopy].filter((v) => !prevCopies.has(v));
      expect(fresh).toHaveLength(1);
      expect(lists[fresh[0]!]).toEqual([]); // a copy starts with no neighbours
      expect(st.narration).toContain(`${fresh[0]}'`);
    }
    if (st.phase === "reuse") {
      expect(hasCopy.size).toBe(prevCopies.size); // nothing new is made
      const reused = f.nodes.find((n) => n.state === "found")!;
      expect(prevCopies.has(reused.id)).toBe(true);
      expect(st.narration).toContain(`${reused.id}' `.trim());
    }
    if (st.phase === "link") {
      const grew = Object.keys(lists).filter(
        (v) => lists[v]!.length === (prevLists[v]?.length ?? 0) + 1,
      );
      expect(grew).toHaveLength(1);
      const v = grew[0]!;
      const nb = lists[v]![lists[v]!.length - 1]!;
      expect(adj[v]).toContain(nb); // only real edges become links
      expect(st.narration).toBe(`${nb}' comes back, so we add it to the neighbour list of ${v}'.`);
    }
    prevCopies = hasCopy;
    prevLists = lists;
  }
  expect(created).toBe(reachable.length);

  // the finished copy has exactly the original's neighbours, in order
  const last = run.steps[run.steps.length - 1]!;
  const lastPanel = last.aux![0]! as { rows: { id: string; cost: string }[] };
  const got: Record<string, string[]> = {};
  for (const r of lastPanel.rows) {
    const inner = r.cost.slice(1, -1).trim();
    got[r.id] = inner === "" ? [] : inner.split(", ").map((x) => x.slice(0, -1));
  }
  expect(Object.keys(got).sort()).toEqual([...reachable].sort());
  for (const v of reachable) expect(got[v]).toEqual(adj[v]);
  const lf = last.frame as GraphFrame;
  for (const n of lf.nodes) expect(n.state).toBe(reachable.includes(n.id) ? "visited" : "idle");
}

describe("clone-graph module", () => {
  it("clones every graph on up to 5 nodes (all edge subsets, every start) exactly", () => {
    let runs = 0;
    for (let n = 2; n <= 5; n++) {
      const ids = Array.from({ length: n }, (_, i) => String(i + 1));
      const pairs: Array<[string, string]> = [];
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([ids[i]!, ids[j]!]);
      const total = 1 << pairs.length;
      for (let m = 1; m < total; m++) {
        const chosen = pairs.filter((_, bit) => (m >> bit) & 1);
        const nodes = new Set(chosen.flat());
        for (const start of nodes) {
          check(chosen, start);
          runs++;
        }
      }
    }
    expect(runs).toBeGreaterThan(3000);
  }, 300_000);

  it("presets run; bad input is rejected", () => {
    for (const p of mod.presets) {
      const v = mod.validate(p.values);
      expect(v.ok).toBe(true);
    }
    expect(mod.validate({ graph: "1-2:5", start: "1" }).ok).toBe(false); // no weights
    expect(mod.validate({ graph: "1-2", start: "9" }).ok).toBe(false); // unknown start
    expect(mod.validate({ graph: "1-1", start: "1" }).ok).toBe(false); // self loop
  });
});
