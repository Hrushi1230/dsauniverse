import { describe, expect, it } from "vitest";
import { getModuleForProblem } from "@/engine/registry";
import type { AlgorithmRun, TreeStageScene } from "@/engine/types";

/* The oracles never touch the modules' tree code: shapes are grown here, and every frame is
   read back from what is drawn (columns, levels, edges, tiles). */
interface Shape {
  v: number;
  l: Shape | null;
  r: Shape | null;
}
type Tree = Shape | null;

function shapes(n: number): Tree[] {
  if (n === 0) return [null];
  const out: Tree[] = [];
  for (let left = 0; left < n; left += 1)
    for (const l of shapes(left)) for (const r of shapes(n - 1 - left)) out.push({ v: 0, l, r });
  return out;
}
function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}
const size = (t: Tree): number => (t ? 1 + size(t.l) + size(t.r) : 0);
const tall = (t: Tree): number => (t ? 1 + Math.max(tall(t.l), tall(t.r)) : 0);
/** copies a shape, taking values from `next` in in-order order */
const fill = (t: Tree, next: () => number): Tree => {
  if (!t) return null;
  const l = fill(t.l, next);
  const v = next();
  return { v, l, r: fill(t.r, next) };
};
function text(t: Tree): string {
  const out: string[] = [];
  let row: Tree[] = [t];
  while (row.some((x) => x)) {
    const next: Tree[] = [];
    for (const x of row) {
      out.push(x ? String(x.v) : "null");
      if (x) next.push(x.l, x.r);
    }
    row = next;
  }
  return out.join(", ");
}
function randomShape(n: number, rand: () => number): Tree {
  if (n === 0) return null;
  const left = Math.floor(rand() * n);
  return { v: 0, l: randomShape(left, rand), r: randomShape(n - 1 - left, rand) };
}
/** every shape up to 5 nodes, plus random bigger ones, with distinct values */
function trees(max: number, seed: number, sorted = false): Tree[] {
  const rand = rng(seed);
  const all = [1, 2, 3, 4, 5].flatMap(shapes);
  while (all.length < 190) {
    const t = randomShape(6 + Math.floor(rand() * (max - 5)), rand);
    if (tall(t) <= 5) all.push(t);
  }
  return all.map((t) => {
    const pool: number[] = [];
    while (pool.length < size(t)) {
      const v = Math.floor(rand() * 199) - 99;
      if (!pool.includes(v)) pool.push(v);
    }
    if (sorted) pool.sort((a, z) => a - z);
    return fill(t, () => pool.shift()!);
  });
}

/** The tree on screen: sides come from the columns, never from the module's own fields. */
function drawn(f: TreeStageScene, id = f.nodes.find((v) => v.level === 0)?.id): Tree {
  const node = f.nodes.find((v) => v.id === id);
  if (!node) return null;
  const kids = f.edges.filter((e) => e.from === id).map((e) => f.nodes.find((v) => v.id === e.to)!);
  const l = kids.filter((k) => k.slot < node.slot);
  const r = kids.filter((k) => k.slot > node.slot);
  if (l.length > 1 || r.length > 1) throw new Error("two children on one side");
  return { v: Number(node.text), l: drawn(f, l[0]?.id ?? "-"), r: drawn(f, r[0]?.id ?? "-") };
}
const inorder = (t: Tree): number[] => (t ? [...inorder(t.l), t.v, ...inorder(t.r)] : []);
const find = (t: Tree, v: number): Tree => (!t || t.v === v ? t : (find(t.l, v) ?? find(t.r, v)));
const levelsOf = (t: Tree, d = 0, out: number[][] = []): number[][] => {
  if (!t) return out;
  (out[d] ??= []).push(t.v);
  levelsOf(t.l, d + 1, out);
  levelsOf(t.r, d + 1, out);
  return out;
};
const pathTo = (t: Tree, v: number): number[] | null => {
  if (!t) return null;
  if (t.v === v) return [v];
  const below = pathTo(t.l, v) ?? pathTo(t.r, v);
  return below && [t.v, ...below];
};
const show = (v: Array<number | null>): string => `[${v.map(String).join(", ")}]`;

function sweep(
  slug: string,
  raw: Record<string, string>,
  want: string,
  /** the shape every frame must show, unless the question moves nodes */
  still: Tree | undefined,
  each: (
    f: TreeStageScene,
    text: string,
    bad: (what: string) => void,
    run: AlgorithmRun,
    i: number,
  ) => void,
): string[] {
  const out: string[] = [];
  const tag = JSON.stringify(raw);
  const mod = getModuleForProblem(slug)!;
  const v = mod.validate(raw);
  if (!v.ok) return [`${tag}: refused, ${v.error}`];
  const run = mod.run(v.parsed);
  if (run.result !== want) out.push(`${tag}: ${run.result}, expected ${want}`);
  for (const st of run.steps) {
    const f = st.frame as TreeStageScene;
    const bad = (what: string): void =>
      void out.push(`${tag} step ${st.i + 1} (${f.stage}): ${what} | ${st.narration}`);
    if (st.phase !== f.stage) bad("phase is not the stage");
    if (still !== undefined && text(drawn(f)) !== text(still)) bad("wrong tree on screen");
    if (
      inorder(drawn(f)).join() !==
      [...f.nodes]
        .sort((a, z) => a.slot - z.slot)
        .map((n) => n.text)
        .join()
    )
      bad("columns are not in-order");
    for (const s of f.shelves) if (s.items.length > s.capacity) bad(`${s.label} overflows`);
    for (const s of f.shelves)
      for (const it of s.items)
        if (f.nodes.find((n) => n.id === it.node)?.text !== it.text) bad("tile is not its node");
    each(f, st.narration, bad, run, st.i);
  }
  return out;
}
const on = (f: TreeStageScene, state: string): number[] =>
  f.nodes.filter((n) => n.state === state).map((n) => Number(n.text));
const nums = (s: string): number[] => (s.match(/-?\d+/g) ?? []).map(Number);
const tiles = (f: TreeStageScene, k: number): number[] =>
  f.shelves[k]!.items.map((i) => Number(i.text));

describe("binary tree level order", () => {
  it("queue and rows are always the true split of the level order", () => {
    const failures = trees(8, 11).flatMap((t) => {
      const rows = levelsOf(t);
      const order = rows.flat();
      return sweep(
        "binary-tree-level-order",
        { root: text(t) },
        `[${rows.map(show).join(", ")}]`,
        t,
        (f, say, bad) => {
          const taken = tiles(f, 1);
          const queue = tiles(f, 0);
          if ([...taken, ...queue].join() !== order.slice(0, taken.length + queue.length).join())
            bad("taken + queue is not a prefix of the level order");
          // outside a half-finished step, every child of a taken node is waiting or taken
          if (f.stage !== "take")
            for (const v of taken)
              for (const k of [find(t, v)!.l, find(t, v)!.r])
                if (k && !taken.includes(k.v) && !queue.includes(k.v)) bad(`${k.v} was forgotten`);
          f.shelves[1]!.items.forEach((it) => {
            if (!rows[it.group!]!.includes(Number(it.text))) bad("tile in the wrong row");
          });
          if (on(f, "frontier").sort().join() !== [...queue].sort().join()) bad("queue colour");
          if (f.stage === "level") {
            if (queue.join() !== rows[f.band!]!.join()) bad("queue is not exactly the level");
            if (nums(say).join() !== [f.band! + 1, queue.length].join()) bad("numbers in sentence");
          }
          if (f.stage === "take" && nums(say)[0] !== taken[taken.length - 1]) bad("wrong node");
          if (f.stage === "queue") {
            const v = find(t, on(f, "active")[0]!)!;
            const kids = [v.l, v.r].flatMap((k) => (k ? [k.v] : []));
            if (nums(say).join() !== kids.join()) bad("wrong children");
          }
        },
      );
    });
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("maximum depth", () => {
  it("every number beside a node is its true height, and the sums are real", () => {
    const failures = trees(9, 22).flatMap((t) =>
      sweep(
        "maximum-depth-of-binary-tree",
        { root: text(t) },
        `Depth = ${tall(t)}`,
        t,
        (f, say, bad, run, i) => {
          for (const n of f.nodes)
            if (n.badge !== undefined && Number(n.badge) !== tall(find(t, Number(n.text))))
              bad(`${n.text} says ${n.badge}`);
          const now = on(f, "active")[0];
          const shown = f.edges
            .filter((e) => e.tone === "path")
            .map((e) => Number(f.nodes.find((n) => n.id === e.to)!.text));
          if (now !== undefined) {
            const chain = pathTo(t, now)!;
            if (shown.sort().join() !== chain.slice(1).sort().join())
              bad("path is not root to node");
            if (on(f, "frontier").sort().join() !== chain.slice(0, -1).sort().join())
              bad("waiting nodes are not the ancestors");
            if (f.nodes.find((n) => n.id !== "" && Number(n.text) === now)!.level !== f.band)
              bad("band");
          }
          if (f.stage === "up") {
            const v = find(t, now!)!;
            const want = `1 + max(${tall(v.l)}, ${tall(v.r)}) = ${tall(v)}`;
            if (f.readout[0] !== want) bad("sum");
            if ((v.l || v.r) && nums(say).slice(0, 3).join() !== [v.v, tall(v.l), tall(v.r)].join())
              bad("sentence sum");
          }
          if (f.stage === "down" && now !== t!.v) {
            const up = pathTo(t, now!)!.slice(-2)[0]!;
            const side = find(t, up)!.l?.v === now ? "left" : "right";
            if (!say.includes(`${side} child`)) bad("wrong side");
          }
          if (f.stage === "done") {
            if (on(f, "found").length !== tall(t)) bad("chain length");
            if (i !== run.steps.length - 1) bad("done too early");
          }
        },
      ),
    );
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("invert binary tree", () => {
  const mirror = (t: Tree): Tree => t && { v: t.v, l: mirror(t.r), r: mirror(t.l) };
  it("a node's children are swapped exactly when the step says so", () => {
    const failures = trees(9, 33).flatMap((t) => {
      const swapped = new Set<number>();
      const withKids = t ? inorder(t).filter((v) => find(t, v)!.l || find(t, v)!.r).length : 0;
      return sweep(
        "invert-binary-tree",
        { root: text(t) },
        `Inverted: [${text(mirror(t)).replace(/(, null)+$/, "")}]`,
        undefined,
        (f, say, bad) => {
          const now = on(f, "active")[0];
          const d = drawn(f);
          if (f.stage === "look") {
            const v = find(d, now!)!;
            if (v.l && v.r && nums(say).join() !== [now, v.l.v, v.r.v].join()) bad("sides");
            if (
              (v.l === null) !== (v.r === null) &&
              !say.includes(v.l ? "on the left" : "on the right")
            )
              bad("lone side");
          }
          if (f.stage === "swap") {
            swapped.add(now!);
            const v = find(d, now!)!;
            if (v.l && v.r && nums(say).join() !== [v.l.v, v.r.v].join()) bad("swap names");
            if (!v.l !== !v.r && !say.includes(v.l ? "to the left" : "to the right"))
              bad("lone move");
            const deep = [v.l, v.r].some((k) => k && (k.l || k.r));
            if (/subtree/.test(say) !== deep) bad("subtree claim");
          }
          for (const x of inorder(t)) {
            const was = find(t, x)!;
            const is = find(d, x)!;
            const want = swapped.has(x) ? [was.r?.v, was.l?.v] : [was.l?.v, was.r?.v];
            if (is.l?.v !== want[0] || is.r?.v !== want[1]) bad(`children of ${x}`);
          }
          if (f.readout[0] !== `swaps ${swapped.size}`) bad("swap count");
          if (f.stage === "done" && (text(d) !== text(mirror(t)) || swapped.size !== withKids))
            bad("not the mirror image");
        },
      );
    });
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("lowest common ancestor in a search tree", () => {
  it("never rules out the answer and ends on it, for every pair", () => {
    const failures = trees(9, 44, true)
      .filter((t) => size(t) > 1)
      .flatMap((t, k) => {
        const all = inorder(t);
        const pairs = all.flatMap((p) => all.filter((q) => q !== p).map((q) => [p, q]));
        return pairs
          .filter((_, i) => size(t) < 5 || (i + k) % 7 === 0)
          .flatMap(([p, q]) => {
            const a = pathTo(t, p!)!;
            const z = pathTo(t, q!)!;
            const lca = a.filter((v, i) => z[i] === v).pop()!;
            return sweep(
              "lowest-common-ancestor-bst",
              { root: text(t), p: String(p), q: String(q) },
              `LCA = ${lca}`,
              t,
              (f, say, bad) => {
                if (on(f, "excluded").includes(lca)) bad("ruled out the answer");
                const now = (on(f, "active")[0] ?? on(f, "found")[0])!;
                const under = inorder(find(t, now)).sort().join();
                // p and q keep their own colour; at the end everything else is out
                const open = [now, ...on(f, "idle"), ...on(f, "frontier")];
                if (f.stage !== "done" && open.sort().join() !== under) bad("possible nodes");
                if (f.stage === "done" && on(f, "idle").length > 0) bad("undecided at the end");
                if (on(f, "frontier").some((v) => v !== p && v !== q)) bad("p and q colour");
                const badge = (m: string) => Number(f.nodes.find((n) => n.badge === m)?.text);
                if (badge("p") !== p || badge("q") !== q) bad("p or q mark");
                if (f.stage === "compare") {
                  const side = p! < now && q! < now ? "left" : p! > now && q! > now ? "right" : "?";
                  if (!say.endsWith(`on its ${side}.`)) bad("wrong side");
                }
                const lit = f.edges
                  .filter((e) => e.tone === "path")
                  .map((e) => Number(f.nodes.find((n) => n.id === e.to)!.text));
                const want =
                  f.stage === "done"
                    ? [...new Set([...a.slice(1), ...z.slice(1)])]
                    : pathTo(t, now)!.slice(1);
                if (lit.sort().join() !== want.sort().join()) bad("lit path");
              },
            );
          });
      });
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("validate binary search tree", () => {
  it("limits, verdicts and the first broken node are right", () => {
    const rand = rng(5);
    const cases = [
      ...trees(9, 55, true),
      ...trees(9, 56),
      // nearly right: two neighbours swapped, or one value repeated
      ...trees(9, 57, true).map((t) => {
        const v = inorder(t);
        const i = Math.floor(rand() * (v.length - 1));
        if (v.length > 1) {
          if (rand() < 0.5) [v[i], v[i + 1]] = [v[i + 1]!, v[i]!];
          else v[i + 1] = v[i]!;
        }
        return fill(t, () => v.shift()!);
      }),
    ];
    let good = 0;
    const failures = cases.flatMap((t) => {
      const v = inorder(t);
      const ok = v.every((x, i) => i === 0 || v[i - 1]! < x);
      good += ok ? 1 : 0;
      return sweep(
        "validate-binary-search-tree",
        { root: text(t) },
        String(ok),
        t,
        (f, say, bad) => {
          const node = f.nodes.find((n) => n.state === "active" || n.state === "compare");
          if (!node) return;
          // limits from the drawing: ancestors to the left are floors, to the right ceilings
          const floors: number[] = [];
          const ceilings: number[] = [];
          for (let id = node.id; ; ) {
            const up = f.edges.find((e) => e.to === id)?.from;
            if (!up) break;
            const a = f.nodes.find((n) => n.id === up)!;
            (a.slot < node.slot ? floors : ceilings).push(Number(a.text));
            id = up;
          }
          const low = floors.length ? Math.max(...floors) : null;
          const high = ceilings.length ? Math.min(...ceilings) : null;
          const x = Number(node.text);
          const line = f.line!;
          if (line.low !== low || line.high !== high || line.at !== x) bad("limits on the line");
          const inside = (low === null || x > low) && (high === null || x < high);
          if (line.ok !== inside || (node.state === "compare") !== !inside) bad("verdict");
          if (f.stage === "check" && !inside) bad("passed a bad node");
          if (f.stage === "broken" && inside) bad("failed a good node");
          const said = nums(say).slice(1);
          const want = [low, high].filter((y) => y !== null);
          if (f.stage !== "done" && said.join() !== want.join()) bad("limits in the sentence");
        },
      );
    });
    expect(failures.slice(0, 5)).toEqual([]);
    expect(good).toBeGreaterThan(100);
    expect(cases.length - good).toBeGreaterThan(200);
  });
});

describe("diameter", () => {
  it("heights, turning paths and the record are true at every step", () => {
    const failures = trees(9, 66).flatMap((t) => {
      const v = inorder(t);
      const dist = (a: number, z: number): number => {
        const pa = pathTo(t, a)!;
        const pz = pathTo(t, z)!;
        const same = pa.filter((x, i) => pz[i] === x).length;
        return pa.length + pz.length - 2 * same;
      };
      const best = Math.max(...v.flatMap((a) => v.map((z) => dist(a, z))));
      let record = 0;
      return sweep(
        "diameter-of-binary-tree",
        { root: text(t) },
        `Diameter = ${best}`,
        t,
        (f, say, bad) => {
          for (const n of f.nodes)
            if (n.badge !== undefined && Number(n.badge) !== tall(find(t, Number(n.text))))
              bad(`${n.text} says ${n.badge}`);
          const lit = f.edges.filter((e) => e.tone === "path");
          if (f.stage === "turn") {
            const now = find(t, on(f, "active")[0]!)!;
            const here = tall(now.l) + tall(now.r);
            if (lit.length !== here) bad(`path has ${lit.length} edges, not ${here}`);
            if (f.readout[1] !== `${tall(now.l)} + ${tall(now.r)} = ${here}`) bad("sum");
            if (/new best/.test(say) !== here > record) bad("record claim");
            record = Math.max(record, here);
          }
          if (f.stage === "done") {
            if (lit.length !== best) bad("final path length");
            if (on(f, "found").length !== best + 1) bad("final path nodes");
          }
          // a path: connected, and no node has three lit edges or two parents
          const deg = new Map<string, number>();
          for (const e of lit) for (const id of [e.from, e.to]) deg.set(id, (deg.get(id) ?? 0) + 1);
          if ([...deg.values()].some((d) => d > 2)) bad("path forks");
          if (lit.length > 0 && deg.size !== lit.length + 1) bad("path is broken");
          if (f.readout[0] !== `best ${record}`) bad("best");
        },
      );
    });
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("right side view", () => {
  it("the eye only ever sees the rightmost node of the level", () => {
    const failures = trees(8, 77).flatMap((t) => {
      const rows = levelsOf(t);
      const want = rows.map((r) => r[r.length - 1]!);
      return sweep(
        "binary-tree-right-side-view",
        { root: text(t) },
        `View: ${show(want)}`,
        t,
        (f, say, bad) => {
          const view = tiles(f, 1);
          if (view.join() !== want.slice(0, view.length).join()) bad("view");
          if (on(f, "found").sort().join() !== [...view].sort().join()) bad("visible colour");
          const level = f.nodes.filter((n) => n.level === f.band);
          if (f.sees) {
            const n = f.nodes.find((x) => x.id === f.sees)!;
            if (level.some((x) => x.slot > n.slot) || n.level !== f.band)
              bad("something blocks it");
          }
          if ((f.stage === "see") !== (f.sees !== null)) bad("line of sight");
          if (f.stage === "take") {
            const n = f.nodes.find((x) => x.state === "active")!;
            if (!level.some((x) => x.slot > n.slot)) bad("nothing hides it");
          }
          if (f.stage === "take" || f.stage === "see") {
            const x = find(t, nums(say)[0]!)!;
            const kids = [x.l, x.r].flatMap((k) => (k ? [k.v] : []));
            if (nums(say).slice(1).join() !== kids.join()) bad("children in the sentence");
            const q = tiles(f, 0);
            if (kids.length > 0 && q.slice(-kids.length).join() !== kids.join()) bad("queue tail");
          }
          if (f.stage === "level" && tiles(f, 0).join() !== rows[f.band!]!.join()) bad("queue");
        },
      );
    });
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("tree input", () => {
  const no = (slug: string, raw: Record<string, string>): void =>
    expect(getModuleForProblem(slug)!.validate(raw).ok, JSON.stringify(raw)).toBe(false);
  it("refuses trees it could not draw or that break the question's promise", () => {
    no("invert-binary-tree", { root: "1,2,3,4,5,6,7,8,9,10" });
    no("invert-binary-tree", { root: "1,null,2,null,3,null,4,null,5,null,6" });
    no("invert-binary-tree", { root: "1, null, null, 4" });
    no("invert-binary-tree", { root: "null, 4" });
    no("invert-binary-tree", { root: "1.5" });
    no("invert-binary-tree", { root: "100" });
    no("binary-tree-level-order", { root: "1,2,3,4,5,6,7,8,9" });
    no("diameter-of-binary-tree", { root: "" });
    no("lowest-common-ancestor-bst", { root: "2,3,1", p: "3", q: "1" });
    no("lowest-common-ancestor-bst", { root: "2,1,3", p: "1", q: "1" });
    no("lowest-common-ancestor-bst", { root: "2,1,3", p: "1", q: "9" });
    no("lowest-common-ancestor-bst", { root: "5,3,8,null,6", p: "3", q: "6" });
  });
  it("draws the empty tree where the question allows it", () => {
    for (const [slug, want] of [
      ["binary-tree-level-order", "[]"],
      ["maximum-depth-of-binary-tree", "Depth = 0"],
      ["invert-binary-tree", "Inverted: []"],
      ["binary-tree-right-side-view", "View: []"],
    ] as const) {
      const mod = getModuleForProblem(slug)!;
      const v = mod.validate({ root: "" });
      expect(v.ok && mod.run(v.parsed).result).toBe(want);
    }
  });
});
