import { describe, expect, it } from "vitest";
import { getModuleForProblem } from "@/engine/registry";
import type { GroupsScene } from "@/engine/types";
import { play, rng } from "./questionSweep";

type Edge = [number, number];
/** groups by flood fill, each a sorted list, in order of their smallest node */
function flood(n: number, edges: Edge[]): number[][] {
  const seen = new Set<number>();
  const out: number[][] = [];
  for (let s = 0; s < n; s += 1) {
    if (seen.has(s)) continue;
    const group = [s];
    seen.add(s);
    for (const v of group)
      for (const [a, b] of edges)
        for (const [x, y] of [
          [a, b],
          [b, a],
        ] as Edge[])
          if (x === v && !seen.has(y)) {
            seen.add(y);
            group.push(y);
          }
    out.push(group.sort((x, y) => x - y));
  }
  return out;
}
const draw = (g: number[][]): string => g.map((x) => x.join()).join("|");

describe("number of connected components", () => {
  it("groups, parents and count are true after every edge", () => {
    const r = rng(41);
    const failures: string[] = [];
    let longest = 0;
    for (let k = 0; k < 700; k += 1) {
      const n = 1 + r(8);
      const edges: Edge[] = [];
      for (let e = r(9); e > 0 && n > 1; e -= 1) {
        const a = r(n);
        edges.push([a, (a + 1 + r(n - 1)) % n]);
      }
      const answer = flood(n, edges).length;
      let read = 0;
      const { out } = play<GroupsScene>(
        "number-of-connected-components",
        { n: String(n), edges: edges.map((e) => e.join("-")).join(", ") },
        `Components = ${answer}`,
        ({ f, prev, bad, nums, say, detail }) => {
          if (f.stage === "find") read += 1;
          const drawn = f.stage === "find" ? read - 1 : read;
          const truth = flood(n, edges.slice(0, drawn));
          if (draw(f.groups.map((g) => g.members)) !== draw(truth)) bad("groups");
          if (f.readout[0] !== `groups ${truth.length}`) bad("count");
          if (
            f.edges.map((e) => `${e.a}-${e.b}`).join() !==
            edges
              .slice(0, drawn)
              .map((e) => e.join("-"))
              .join()
          )
            bad("edges drawn");
          // follow the parent list by hand: everyone must end at the root of their own group
          for (const g of f.groups) {
            if (!g.members.includes(g.root) || f.parent[g.root] !== g.root) bad(`root ${g.root}`);
            for (const v of g.members) {
              let x = v;
              for (let s = 0; s < n && f.parent[x] !== x; s += 1) x = f.parent[x]!;
              if (x !== g.root) bad(`${v} does not lead to root ${g.root}`);
            }
          }
          f.track.forEach((t, i) => {
            const now = f.stage !== "done" && f.stage !== "setup" && i === read - 1;
            const past = f.stage === "done" || i < read - 1;
            if (t.state !== (now ? "active" : past ? "visited" : "idle")) bad(`edge ${i} colour`);
          });
          if (f.stage === "setup") return void (nums.join() !== [n, n].join() && bad("sentence"));
          if (f.stage === "done") {
            if (nums.at(-1) !== answer) bad("sentence");
            if (say.includes("no edges") !== (edges.length === 0)) bad("no edges");
            return;
          }
          const [a, b] = edges[read - 1]!;
          const rootOf = (v: number, s: GroupsScene): number =>
            s.groups.find((g) => g.members.includes(v))!.root;
          for (const v of [a, b]) if (f.states[v] !== "active") bad("edge ends");
          if (f.stage === "find") {
            // the sentence spells out the walk along the parents as they were before
            const path = (v: number): number[] => {
              const p = [v];
              while (prev!.parent[p.at(-1)!] !== p.at(-1)) p.push(prev!.parent[p.at(-1)!]!);
              return p;
            };
            const [pa, pb] = [path(a), path(b)];
            longest = Math.max(longest, pa.length, pb.length);
            const part = (p: number[]): number[] => (p.length === 1 ? p : [...p, p.at(-1)!]);
            if (say.match(/\d+/g)!.map(Number).join() !== [a, b, ...part(pa), ...part(pb)].join())
              bad("walk");
            for (const v of [...pa, ...pb]) {
              if (f.states[v] === "idle" || f.states[v] === "visited") bad(`${v} is on the walk`);
              if (f.parent[v] !== rootOf(v, prev!)) bad(`${v} was not moved under its root`);
            }
            if ((detail !== "") !== (pa.length > 2 || pb.length > 2)) bad("detail");
            if (f.groups.some((g) => g.hot) || f.edges.some((e) => e.hot)) bad("lit too early");
          } else {
            const [ra, rb] = [rootOf(a, prev!), rootOf(b, prev!)];
            if ((f.stage === "same") !== (ra === rb)) bad("wrong branch");
            const hot = f.groups.filter((g) => g.hot);
            if (hot.length !== 1 || !hot[0]!.members.includes(a)) bad("lit group");
            if (
              f.edges
                .filter((e) => e.hot)
                .map((e) => e.id)
                .join() !== String(read - 1)
            )
              bad("lit edge");
            if (ra !== rb && (f.parent[rb] !== ra || rootOf(b, f) !== ra))
              bad("hung the wrong way");
            const want = ra === rb ? [ra, a, b, truth.length] : [rb, ra, truth.length];
            if (say.match(/\d+/g)!.map(Number).join() !== want.join()) bad("sentence");
          }
        },
      );
      if (read !== edges.length) out.push(`${n} ${edges.join(" ")}: read ${read}`);
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
    expect(longest).toBeGreaterThanOrEqual(3);
  });

  it("refuses what it cannot draw", () => {
    const mod = getModuleForProblem("number-of-connected-components")!;
    for (const [n, edges] of [
      ["0", ""],
      ["9", ""],
      ["", ""],
      ["3", "0-3"],
      ["3", "1-1"],
      ["3", "0 1"],
      ["3", "0-1,"],
      ["3", Array(9).fill("0-1").join()],
    ])
      expect([edges, mod.validate({ n: n!, edges: edges! }).ok]).toEqual([edges, false]);
  });
});
