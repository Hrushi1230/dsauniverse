import { describe, expect, it } from "vitest";
import { getModule } from "@/engine/registry";
import { lists, play, rng, row, type Seen } from "@/engine/__tests__/questionSweep";
import type {
  BucketsScene,
  CellState,
  ChainScene,
  CountRowsScene,
  DpGridScene,
  DpRowScene,
  ForestScene,
  QueueLoopScene,
  TileRowScene,
  TowersScene,
  TreeStageScene,
} from "@/engine/types";

/* Every expected value is worked out here another way than the module does it, and every frame is
   read back from what is drawn. */

const sorted = (v: number[]): number[] => [...v].sort((a, z) => a - z);
const same = (a: unknown, z: unknown): boolean => JSON.stringify(a) === JSON.stringify(z);
const only = (out: string[]): string[] => out.slice(0, 5);
const refuses = (slug: string, raw: Record<string, string>, says: string): void => {
  const v = getModule(slug)!.validate(raw);
  expect(v.ok, JSON.stringify(raw)).toBe(false);
  if (!v.ok) expect(v.error).toContain(says);
};
/** Every number of the sentence is lit on the drawing, or is one of `free`. */
function lit(nums: number[], on: number[], free: number[], bad: (w: string) => void): void {
  for (const v of nums) if (!on.includes(v) && !free.includes(v)) bad(`${v} is named but not lit`);
}

describe("two pointers", () => {
  it("swaps the right pairs and ends reversed", () => {
    const out: string[] = [];
    for (const a of lists(3, 400, [1, 10], [-99, 99])) {
      const want = a.map((_, i) => a[a.length - 1 - i]!);
      out.push(
        ...play<TileRowScene>(
          "two-pointers",
          { values: a.join() },
          `Reversed: ${row(want)}`,
          (s) => {
            const { f, bad } = s;
            const now = Array.from({ length: f.size }, (_, i) =>
              Number(f.tiles.find((t) => t.slot === i)!.text),
            );
            const [l, r] = f.pointers.map((p) => p.index);
            if (f.stage === "done") {
              if (!same(now, want)) bad("not reversed");
              return;
            }
            if (l! + r! !== a.length - 1) bad("pointers are not opposite");
            now.forEach((v, i) => {
              const turned = i < l! || i > r! || ((i === l || i === r) && f.stage === "swap");
              if (v !== (turned ? want[i] : a[i])) bad(`place ${i} holds ${v}`);
            });
            const on = f.tiles.filter((t) => t.state === "active").map((t) => Number(t.text));
            if (on.length !== (l === r ? 1 : 2)) bad("lit tiles");
            lit(s.nums, on, [], bad);
            if (f.stage === "swap" && !s.say.includes(`${now[l!]} goes to the left`)) bad("sides");
          },
        ).out,
      );
    }
    expect(only(out)).toEqual([]);
  });
});

/** Random calls that never take from an empty structure or overfill it. */
function calls(seed: number, runs: number, put: string, take: string, look: string, depth: number) {
  const r = rng(seed);
  return Array.from({ length: runs }, () => {
    let size = 0;
    return Array.from({ length: 1 + r(8) }, () => {
      const k = r(5);
      if (size === 0 || (k < 3 && size < depth)) {
        size += 1;
        return `${put} ${r(199) - 99}`;
      }
      if (k === 4) return look;
      size -= 1;
      return take;
    });
  });
}

describe("stack", () => {
  it("shows the real stack after every call and returns the last value in", () => {
    const out: string[] = [];
    for (const ops of calls(5, 500, "push", "pop", "peek", 5)) {
      /* oracle: the value a pop returns is the newest push that was not matched yet */
      const after: string[] = [];
      const back: string[] = [];
      let text = "";
      for (const c of ops) {
        if (c.startsWith("push")) text += `/${c.slice(5)}`;
        else back.push(text.slice(text.lastIndexOf("/") + 1));
        if (c === "pop") text = text.slice(0, text.lastIndexOf("/"));
        after.push(text);
      }
      let i = -1;
      out.push(
        ...play<TowersScene>(
          "stack-basics",
          { ops: ops.join(", ") },
          `Returned: ${back.join(", ") || "nothing"}`,
          ({ f, bad, nums }) => {
            if (f.stage === "setup") return;
            if (f.stage !== "done") i += 1;
            const drawn = [...f.plates].sort((a, z) => a.level - z.level).map((p) => `/${p.text}`);
            if (drawn.join("") !== after[i]) bad(`stack shows ${drawn.join("")}`);
            if (f.stage === "done") return;
            if (f.current !== i) bad("wrong call is lit");
            if (f.track[i]!.shown !== !ops[i]!.startsWith("push")) bad("returned value");
            const top = Number(after[i]!.slice(after[i]!.lastIndexOf("/") + 1));
            const under = Number(after[i]!.split("/").at(-2));
            const gone = Number(f.track[i]!.sub);
            lit(nums, [top, gone], f.stage === "push" ? [under] : [], bad);
          },
        ).out,
      );
    }
    expect(only(out)).toEqual([]);
  });
});

describe("queue", () => {
  it("serves in order of arrival and keeps every value in its place", () => {
    const out: string[] = [];
    let wraps = 0;
    /* `head` only goes round after four dequeues, which random calls almost never reach */
    const round = [1, 2, 3, 4].flatMap((v) => [`enqueue ${v}`, "dequeue"]);
    const full = [...round.filter((c) => c !== "dequeue"), ...round.filter((c) => c === "dequeue")];
    for (const ops of [round, full, ...calls(9, 700, "enqueue", "dequeue", "front", 4)]) {
      const values = ops.filter((c) => c.startsWith("enq")).map((c) => Number(c.slice(8)));
      /* oracle: the k-th value ever queued lies at k mod 4 until k values have been served */
      const back: number[] = [];
      let served = 0;
      for (const c of ops) {
        if (c === "front") back.push(values[served]!);
        if (c === "dequeue") back.push(values[served++]!);
      }
      let queued = 0;
      let gone = 0;
      let headAt = 0;
      let tailAt = 0;
      out.push(
        ...play<QueueLoopScene>(
          "queue-basics",
          { ops: ops.join(", ") },
          `Returned: ${back.join(", ") || "nothing"}`,
          (s) => {
            const { f, bad } = s;
            if (f.stage === "enqueue") queued += 1;
            if (f.stage === "dequeue") gone += 1;
            if (f.stage === "head") headAt += 1;
            if (f.stage === "tail") tailAt += 1;
            const want = values.slice(gone, queued).map((v, k) => [(gone + k) % 4, String(v)]);
            if (
              !same(
                f.tiles.map((t) => [t.slot, t.text]),
                want,
              )
            )
              bad("wrong values in the row");
            if (f.head !== headAt % 4 || f.tail !== tailAt % 4) bad("a marker is off");
            const round =
              (f.stage === "head" && f.head === 0) || (f.stage === "tail" && f.tail === 0);
            if (f.wrapped !== round) bad("the way round");
            if (round) wraps += 1;
            if (f.stage === "enqueue") lit(s.nums, [values[queued - 1]!], [f.tail], bad);
            if (f.stage === "dequeue") lit(s.nums, [values[gone - 1]!], [], bad);
            if (f.stage === "front") lit(s.nums, [values[gone]!], [], bad);
            if (f.stage === "head" || f.stage === "tail") {
              const [from, one, four, to] = s.nums.slice(-4);
              if (one !== 1 || four !== 4 || to !== (from! + 1) % 4 || to !== f[f.stage])
                bad("the sum is wrong");
            }
          },
        ).out,
      );
    }
    expect(only(out)).toEqual([]);
    expect(wraps).toBeGreaterThan(100);
  });
  it("refuses to overfill", () => {
    const five = [1, 2, 3, 4, 5].map((v) => `enqueue ${v}`).join(", ");
    refuses("queue-basics", { ops: five }, "At most 4");
    refuses("queue-basics", { ops: "dequeue" }, "nothing is stored");
  });
});

describe("linked list reversal", () => {
  it("keeps two whole lists at every step", () => {
    const out: string[] = [];
    for (const a of [[], ...lists(11, 300, [1, 6], [-99, 99])]) {
      const want = [...a].reverse();
      out.push(
        ...play<ChainScene>(
          "linked-list-reversal",
          { head: a.join() },
          `Reversed: ${row(want)}`,
          (s) => {
            const { f, bad } = s;
            const node = (id: string) => f.nodes.find((v) => v.id === id)!;
            const follow = (id: string): number[] => {
              const v = node(id);
              const next = f.links.find((l) => l.from === id);
              return v.kind === "null" ? [] : [Number(v.text), ...(next ? follow(next.to) : [NaN])];
            };
            const at = (name: string): string | undefined =>
              f.pointers.find((p) => p.name === name)?.node;
            const turned = f.nodes.filter((v) => v.kind === "value" && v.row === 1).length;
            if (f.readout[0] !== `${turned} of ${a.length} turned`) bad("readout");
            const front = f.stage === "turn" ? at("curr")! : at("prev")!;
            if (!same(follow(front), a.slice(0, turned).reverse())) bad("the reversed list");
            const rest = f.stage === "turn" ? at("next")! : at("curr");
            if (rest && !same(follow(rest), a.slice(turned))) bad("the old list");
            for (const l of f.links) {
              const [x, y] = [node(l.from), node(l.to)];
              if (x.row !== y.row || y.col !== x.col + 1)
                bad("an arrow does not go one to the right");
            }
            if (f.stage === "done") return void (rest && bad("curr is still shown"));
            const on = f.pointers.map((p) => Number(node(p.node).text)).filter((v) => !isNaN(v));
            const before = f.stage === "turn" ? [Number(node(at("prev")!).text)] : [];
            lit(s.nums, [...on, ...before], [], bad);
          },
        ).out,
      );
    }
    expect(only(out)).toEqual([]);
  });
});

describe("counting sort", () => {
  it("counts, adds up and places every value where a stable sort puts it", () => {
    const out: string[] = [];
    for (const a of lists(17, 500, [1, 8], [0, 7])) {
      const want = sorted(a);
      /* oracle: place of input i = how many are smaller, plus equal ones before it */
      const place = a.map(
        (v, i) => a.filter((w) => w < v).length + a.slice(0, i).filter((w) => w === v).length,
      );
      let read = 0;
      let added = 0;
      let placed = 0;
      let lowered = 0;
      out.push(
        ...play<CountRowsScene>(
          "counting-sort",
          { values: a.join() },
          `Sorted: ${row(want)}`,
          (s) => {
            const { f, bad, nums } = s;
            if (f.stage === "count") read += 1;
            if (f.stage === "add") added += 1;
            if (f.stage === "place") placed += 1;
            if (f.stage === "lower") lowered += 1;
            f.counts.forEach((c, v) => {
              const own = a.slice(0, read).filter((w) => w === v).length;
              const upTo = a.filter((w) => w <= v).length;
              const taken = a.slice(a.length - lowered).filter((w) => w === v).length;
              const total = added >= v && read === a.length ? upTo - taken : own;
              if (c.value !== total) bad(`counter ${v} shows ${c.value}, not ${total}`);
            });
            const drawn = f.output.map((o) => [o.from, o.slot]);
            const wantOut = a
              .map((_, i) => [i, place[i]!])
              .reverse()
              .slice(0, placed);
            if (!same(drawn, wantOut)) bad("output");
            for (const o of f.output)
              if (o.text !== f.input[o.from]!.text) bad("a tile changed its name");
            f.input.forEach((t, i) => {
              const twins = a.filter((v) => v === a[i]).length;
              const nth = a.slice(0, i).filter((v) => v === a[i]).length;
              if (t.text !== `${a[i]}${twins > 1 ? "abcdefgh"[nth] : ""}`) bad("input name");
            });
            if (f.stage === "count") {
              const i = read - 1;
              if (f.read?.from !== i || f.read.to !== a[i]) bad("line of the value read");
              if (!same(nums, [a[i], a[i], f.counts[a[i]!]!.value])) bad("sentence");
            }
            if (f.stage === "add") {
              const [x, y, z, w, v] = nums;
              const now = f.counts[added]!.value;
              if (x! + y! !== z || z !== now || w !== now || v !== added) bad("sentence");
              if (f.counts[added]!.state !== "active" || f.counts[added - 1]!.state !== "frontier")
                bad("lit counters");
            }
            if (f.stage === "lower") {
              const v = a[a.length - lowered]!;
              const more = a.slice(0, a.length - lowered).includes(v);
              if (!same(nums, [v, f.counts[v]!.value, v])) bad("sentence");
              if (s.say.includes(`the next ${v} goes one place earlier`) !== more)
                bad("more to come?");
              if (s.say.includes(`No other ${v} is left`) === more) bad("none left?");
            }
            if (f.stage === "place") {
              const i = a.length - placed;
              if (f.write?.from !== a[i] || f.write.to !== place[i]) bad("line to the output");
              if (!same(nums, [a[i], a[i], place[i]! + 1, place[i]])) bad("sentence");
            }
          },
        ).out,
      );
    }
    expect(only(out)).toEqual([]);
    refuses("counting-sort", { values: "3, -1" }, "from 0 to 7");
  });
});

/* ---------------- trees ---------------- */

const val = (f: TreeStageScene, id: string): number =>
  Number(f.nodes.find((n) => n.id === id)!.text);
/** in-order from the columns, and each node's parent from the edges */
const drawnTree = (f: TreeStageScene): string => {
  const kids = (id: string) =>
    f.edges.filter((e) => e.from === id).map((e) => f.nodes.find((n) => n.id === e.to)!);
  const show = (id: string): string => {
    const me = f.nodes.find((n) => n.id === id)!;
    const l = kids(id).filter((k) => k.slot < me.slot);
    const r = kids(id).filter((k) => k.slot > me.slot);
    if (l.length > 1 || r.length > 1) return "two children on one side";
    return `(${l[0] ? show(l[0].id) : ""}${me.text}${r[0] ? show(r[0].id) : ""})`;
  };
  const root = f.nodes.find((n) => n.level === 0);
  return root ? show(root.id) : "";
};
/** Oracle: the root is the first value, and each side is the tree of the values that belong there. */
const bst = (a: number[]): string =>
  a.length === 0
    ? ""
    : `(${bst(a.slice(1).filter((v) => v < a[0]!))}${a[0]}${bst(a.slice(1).filter((v) => v > a[0]!))})`;
const heightOf = (a: number[]): number =>
  a.length === 0
    ? 0
    : 1 +
      Math.max(
        heightOf(a.slice(1).filter((v) => v < a[0]!)),
        heightOf(a.slice(1).filter((v) => v > a[0]!)),
      );
const inserts = (seed: number, runs: number): number[][] =>
  lists(seed, runs, [1, 8], [-30, 30]).filter((a) => heightOf(a) <= 5);
const on = (f: TreeStageScene, ...states: CellState[]): number[] =>
  [...f.nodes, ...f.shelves.flatMap((s) => s.items)]
    .filter((n) => states.includes(n.state))
    .map((n) => Number(n.text));

describe("bst insertion", () => {
  it("walks the only possible way and grows the right tree", () => {
    const out: string[] = [];
    let twins = 0;
    for (const a of inserts(23, 500)) {
      const set = [...new Set(a)];
      const extra = a.length - set.length;
      twins += extra;
      const h = heightOf(a);
      const want = `${set.length} ${set.length === 1 ? "node" : "nodes"} on ${h} ${h === 1 ? "level" : "levels"}${extra ? `, ${extra} repeated` : ""}`;
      let done = 0;
      let bounds: [number, number] = [-Infinity, Infinity];
      out.push(
        ...play<TreeStageScene>("bst-insert", { values: a.join() }, want, (s) => {
          const { f, bad } = s;
          const x = a[done]!;
          if (f.stage === "attach" || f.stage === "twin") done += 1;
          const here = f.stage === "twin" ? a.slice(0, done - 1) : a.slice(0, done);
          if (drawnTree(f) !== bst(here)) bad(`tree is ${drawnTree(f)}`);
          const waiting = f.shelves[0]!.items.map((i) => Number(i.text));
          if (!same(waiting, a.slice(f.stage === "twin" ? done - 1 : done))) bad("values waiting");
          if (f.stage === "compare") {
            const node = f.nodes.find((n) => n.state === "active")!;
            const v = Number(node.text);
            if (v <= bounds[0] || v >= bounds[1]) bad("this node is off the way");
            if (!same(s.nums, [x, v])) bad("sentence");
            if (s.say.includes("smaller") !== x < v || s.say.includes("left") !== x < v)
              bad("side");
            const kids = f.edges.filter((e) => e.from === node.id).map((e) => val(f, e.to));
            const free = !kids.some((k) => k < v === x < v);
            if (s.say.includes("free") !== free) bad("free place");
            if (x < v) bounds = [bounds[0], v];
            else bounds = [v, bounds[1]];
            const way = f.edges.filter((e) => e.tone === "path").length;
            if (way !== node.level) bad("lit way");
          }
          if (f.stage === "attach" || f.stage === "twin") bounds = [-Infinity, Infinity];
          if (f.stage === "attach" || f.stage === "compare" || f.stage === "twin")
            lit(s.nums, on(f, "active", "frontier", "visited"), [], bad);
          if (f.stage === "attach" && f.edges.length > 0) {
            const e = f.edges.find((k) => k.to === f.nodes.find((n) => n.state === "active")!.id)!;
            if (e && !same(s.nums, [val(f, e.to), val(f, e.from)])) bad("wrong parent named");
          }
        }).out,
      );
    }
    expect(only(out)).toEqual([]);
    expect(twins).toBeGreaterThan(20);
    refuses("bst-insert", { values: "1,2,3,4,5,6" }, "deeper than 5");
  });
});

describe("bst traversals", () => {
  it("writes the three orders and keeps the real call stack", () => {
    const out: string[] = [];
    /* oracle: built from the list of values, not from a walk over nodes */
    const orders: Record<string, (a: number[]) => number[]> = {
      "in-order": (a) => sorted([...new Set(a)]),
      "pre-order": (a) =>
        a.length === 0
          ? []
          : [
              a[0]!,
              ...orders["pre-order"]!(a.filter((v) => v < a[0]!)),
              ...orders["pre-order"]!(a.filter((v) => v > a[0]!)),
            ],
      "post-order": (a) =>
        a.length === 0
          ? []
          : [
              ...orders["post-order"]!(a.filter((v) => v < a[0]!)),
              ...orders["post-order"]!(a.filter((v) => v > a[0]!)),
              a[0]!,
            ],
    };
    for (const a of inserts(29, 160))
      for (const [order, want] of Object.entries(orders)) {
        const list = want(a);
        let count = 0;
        out.push(
          ...play<TreeStageScene>("bst-traversals", { values: a.join(), order }, row(list), (s) => {
            const { f, bad } = s;
            if (drawnTree(f) !== bst(a)) bad("tree");
            const [open, written] = f.shelves.map((x) => x.items.map((i) => Number(i.text)));
            if (f.stage === "write") count += 1;
            if (!same(written, list.slice(0, count))) bad(`written ${written!.join()}`);
            if (f.stage === "setup" || f.stage === "done") return;
            const now = f.nodes.find((n) => n.state === "active")!;
            const way: number[] = [];
            for (
              let id: string | undefined = now.id;
              id;
              id = f.edges.find((e) => e.to === id)?.from
            )
              way.unshift(val(f, id));
            if (!same(open, way)) bad(`open calls ${open!.join()}, way ${way.join()}`);
            lit(
              s.nums,
              way,
              f.stage === "close"
                ? f.edges.filter((e) => e.from === now.id).map((e) => val(f, e.to))
                : [],
              bad,
            );
            if (f.stage === "close" && s.nums[1] !== Number(now.text))
              bad("back to the wrong node");
            if (f.stage === "write" && s.nums[0] !== list[count - 1]) bad("wrong node written");
          }).out,
        );
      }
    expect(only(out)).toEqual([]);
    refuses("bst-traversals", { values: "1", order: "sideways" }, "in-order");
  });
});

describe("level order", () => {
  it("serves nodes by level, with the true queue at every step", () => {
    const r = rng(31);
    const out: string[] = [];
    for (let k = 0; k < 400; k += 1) {
      /* a random tree as a set of places: root 1, children 2p and 2p + 1 */
      const places = [1];
      for (let i = r(8); i > 0; i -= 1) {
        const p = places[r(places.length)]! * 2 + r(2);
        if (!places.includes(p) && p < 32) places.push(p);
      }
      const at = new Map(sorted(places).map((p) => [p, r(199) - 99]));
      const items: string[] = [];
      let level = [1];
      while (level.some((p) => at.has(p))) {
        items.push(...level.map((p) => (at.has(p) ? String(at.get(p)) : "null")));
        level = level.filter((p) => at.has(p)).flatMap((p) => [2 * p, 2 * p + 1]);
      }
      const order = [...at.keys()];
      let taken = 0;
      let joined = 1;
      out.push(
        ...play<TreeStageScene>(
          "level-order",
          { root: items.join() },
          row(order.map((p) => at.get(p)!)),
          (s) => {
            const { f, bad } = s;
            if (f.stage === "take") taken += 1;
            const now = order[taken - 1]!;
            const kids = [2 * now, 2 * now + 1].filter((p) => at.has(p));
            if (f.stage === "join") joined += kids.length;
            const show = (ps: number[]): number[] => ps.map((p) => at.get(p)!);
            const [queue, seen] = f.shelves.map((x) => x.items.map((i) => Number(i.text)));
            if (!same(queue, show(order.slice(taken, joined)))) bad(`queue ${queue!.join()}`);
            if (!same(seen, show(order.slice(0, taken)))) bad("order");
            if (f.stage === "take") {
              if (s.nums[0] !== at.get(now)) bad("wrong node");
              const first = taken === 1 || Math.clz32(order[taken - 2]!) !== Math.clz32(now);
              if (s.nums.length !== (first ? 2 : 1)) bad("first on its level");
              if (first && s.nums[1] !== 32 - Math.clz32(now)) bad("level number");
            }
            if (f.stage === "join") {
              if (!same(s.nums, [...show(kids), at.get(now)])) bad("children");
              if (f.edges.filter((e) => e.tone === "path").length !== kids.length) bad("lit edges");
            }
          },
        ).out,
      );
    }
    expect(only(out)).toEqual([]);
  });
});

describe("heap insertion", () => {
  it("swaps only upwards and always shows tree and array alike", () => {
    const r = rng(37);
    const out: string[] = [];
    let rises = 0;
    for (let k = 0; k < 600; k += 1) {
      const heap: number[] = [];
      for (let i = k % 3 ? 4 + r(4) : r(8); i > 0; i -= 1) {
        const p = heap.length === 0 ? -20 : heap[Math.floor((heap.length - 1) / 2)]!;
        heap.push(p + r(12));
      }
      const x = r(50) - 30;
      /* oracle: along the way to the root, the values larger than x each step down one place */
      const way = [heap.length];
      while (way[way.length - 1]! > 0) way.push(Math.floor((way[way.length - 1]! - 1) / 2));
      const want = [...heap, x];
      let steps = 0;
      while (steps + 1 < way.length && heap[way[steps + 1]!]! > x) {
        want[way[steps]!] = heap[way[steps + 1]!]!;
        steps += 1;
      }
      want[way[steps]!] = x;
      rises += steps;
      let swaps = 0;
      out.push(
        ...play<TreeStageScene>(
          "heap-insert",
          { heap: heap.join(), x: String(x) },
          `Heap: ${row(want)}`,
          (s) => {
            const { f, bad } = s;
            if (f.stage === "swap") swaps += 1;
            const array = f.shelves[1]!.items.map((i) => Number(i.text));
            const now = [...heap, x];
            for (let i = 0; i < swaps; i += 1) now[way[i]!] = heap[way[i + 1]!]!;
            now[way[swaps]!] = x;
            if (!same(array, f.stage === "setup" ? heap : now)) bad(`array ${array.join()}`);
            /* the tree, read by level and column, is the array */
            const tree = [...f.nodes].sort((a, z) => a.level - z.level || a.slot - z.slot);
            if (
              !same(
                tree.map((n) => Number(n.text)),
                array,
              )
            )
              bad("tree and array differ");
            tree.forEach((n, i) => {
              if (n.badge !== String(i)) bad(`index beside ${n.text}`);
              const e = f.edges.find((k2) => k2.to === n.id);
              const up = tree[Math.floor((i - 1) / 2)];
              if (i > 0 && e?.from !== up!.id) bad(`parent of index ${i}`);
            });
            const at = way[swaps]!;
            const lit1 = on(f, "active", "frontier");
            if (f.stage === "append") lit(s.nums, [x], [at], bad);
            if (f.stage === "compare") {
              const up = array[Math.floor((at - 1) / 2)]!;
              lit(s.nums, lit1, [], bad);
              if (!same(s.nums.slice(0, 1), [up])) bad("wrong parent named");
              if (s.say.includes("may stay") !== up <= x) bad("verdict");
              if (f.readout[0] !== `parent of ${at} is ${Math.floor((at - 1) / 2)}`) bad("readout");
            }
            if (
              f.stage === "swap" &&
              !same(s.nums, [x, at, array[way[swaps - 1]!], way[swaps - 1]])
            )
              bad("sentence");
            if (f.stage === "done" && swaps !== steps) bad("number of swaps");
          },
        ).out,
      );
    }
    expect(only(out)).toEqual([]);
    expect(rises).toBeGreaterThan(200);
    refuses("heap-insert", { heap: "5, 3", x: "1" }, "not a min-heap");
  });
});

describe("hash table", () => {
  it("puts every key in the right chain and compares only that chain", () => {
    const r = rng(41);
    const out: string[] = [];
    let compared = 0;
    for (let k = 0; k < 600; k += 1) {
      const size = 3 + r(4);
      const ops = Array.from({ length: 1 + r(8) }, () => ({
        add: r(3) > 0,
        key: r(k % 2 ? 1000 : 15),
      }));
      const adds = [...new Set(ops.filter((o) => o.add).map((o) => o.key))];
      const text = ops.map((o) => `${o.add ? "add" : "find"} ${o.key}`).join(", ");
      const chain = (upto: number, b: number): number[] => [
        ...new Set(
          ops
            .slice(0, upto)
            .filter((o) => o.add && o.key % size === b)
            .map((o) => o.key),
        ),
      ];
      const full = Array.from({ length: size }, (_, b) => chain(8, b).length);
      if (Math.max(...full) > 4) {
        refuses("hash-table-chaining", { ops: text, size: String(size) }, "more than 4");
        continue;
      }
      const finds = ops.flatMap((o, i) =>
        o.add ? [] : [`${o.key} ${chain(i, o.key % size).includes(o.key)}`],
      );
      const want = `${adds.length} ${adds.length === 1 ? "key" : "keys"} stored${finds.length ? `; found: ${finds.join(", ")}` : ""}`;
      let call = -1;
      let looked = 0;
      out.push(
        ...play<BucketsScene>(
          "hash-table-chaining",
          { ops: text, size: String(size) },
          want,
          (s) => {
            const { f, bad } = s;
            if (f.stage === "setup") return;
            if (f.stage === "hash") {
              call += 1;
              looked = 0;
            }
            const past = f.stage === "put" || f.stage === "done" ? call + 1 : call;
            f.chains.forEach((c, b) => {
              if (
                !same(
                  c.map((x) => Number(x.text)),
                  chain(past, b),
                )
              )
                bad(`chain ${b}`);
            });
            if (f.stage === "done") {
              if (s.nums[0] !== Math.max(...full)) bad("longest chain");
              return;
            }
            const { key, add } = ops[call]!;
            const b = key % size;
            if (f.current !== call) bad("wrong call is lit");
            if (
              !same(
                f.buckets.map((x) => x === "active"),
                f.buckets.map((_, i) => i === b),
              )
            )
              bad("lit bucket");
            if (f.readout[0] !== `${key} mod ${size} = ${b}`) bad("readout");
            const lits = f.chains.flat().filter((x) => x.state !== "visited");
            if (f.stage === "compare" || f.stage === "match") {
              const at = f.chains[b]![looked]!;
              looked += 1;
              compared += 1;
              if (lits.length !== 1 || lits[0] !== at) bad("lit key");
              if ((at.state === "found") !== (Number(at.text) === key)) bad("verdict");
              if (f.walked!.links !== looked) bad("lit arrows");
              lit(s.nums, [Number(at.text), key], [], bad);
              if (
                s.say.includes("Follow") !== (f.stage === "compare" && looked < f.chains[b]!.length)
              )
                bad("is there more?");
            }
            if (f.stage === "put" && (lits.length !== 1 || Number(lits[0]!.text) !== key))
              bad("new key");
            if (f.stage === "miss" && (add || chain(call, b).includes(key))) bad("wrong miss");
            if (f.stage === "miss" && looked !== chain(call, b).length) bad("stopped early");
          },
        ).out,
      );
    }
    expect(only(out)).toEqual([]);
    expect(compared).toBeGreaterThan(300);
  });
});

describe("union-find", () => {
  it("keeps the true groups, flattens every climb and hangs small under large", () => {
    const r = rng(43);
    const out: string[] = [];
    let flat = 0;
    for (let k = 0; k < 600; k += 1) {
      // every eighth run builds the tallest tree there is, so a climb has two nodes to re-point
      const tall = k % 8 === 0;
      const n = tall ? 8 : k % 3 ? 5 + r(4) : 1 + r(8);
      const mixed = Array.from({ length: k % 3 ? 8 : 1 + r(8) }, () => {
        const a = r(n);
        return n === 1 || r(4) === 0 ? [a] : [a, (a + 1 + r(n - 1)) % n];
      });
      const pairs = [
        [0, 1],
        [2, 3],
        [4, 5],
        [6, 7],
        [0, 2],
        [4, 6],
        [0, 4],
      ];
      const ops = tall ? [...pairs, [r(8)]] : mixed;
      /* oracle: labels painted over, no parents */
      const label = Array.from({ length: n }, (_, v) => v);
      const paint = (a: number, b: number): void => {
        const [x, y] = [label[a]!, label[b]!];
        label.forEach((l, v) => l === y && (label[v] = x));
      };
      const groups = (): string =>
        [...new Set(label)]
          .map((l) => `{${label.flatMap((x, v) => (x === l ? [v] : [])).join(", ")}}`)
          .sort()
          .join(" ");
      const text = ops.map((o) => (o.length === 1 ? `find ${o[0]}` : o.join("-"))).join(", ");
      for (const o of ops) if (o.length === 2) paint(o[0]!, o[1]!);
      const end = groups();
      label.forEach((_, v) => (label[v] = v));
      const root = (p: number[], v: number): number => (p[v] === v ? v : root(p, p[v]!));
      const deep = (p: number[], v: number): number => (p[v] === v ? 0 : 1 + deep(p, p[v]!));
      out.push(
        ...play<ForestScene>("union-find", { n: String(n), ops: text }, `Groups: ${end}`, (s) => {
          const { f, bad, prev } = s;
          const at = f.track.findIndex((t) => t.state === "active");
          if (f.stage === "join") {
            const [a, b] = ops[at]!;
            paint(a!, b!);
            const child = f.hot[0]!;
            const top = f.parent[child]!;
            const count = (v: number): number =>
              prev!.parent.filter((_, w) => root(prev!.parent, w) === v).length;
            if (count(child) > count(top)) bad("the larger tree was hung under the smaller");
            if (!same(s.nums.slice(-2), [child, top])) bad("sentence");
            const equal = count(child) === count(top);
            if (
              equal
                ? s.nums[0] !== count(top)
                : !same(s.nums.slice(1, 3), [count(top), count(child)])
            )
              bad("sizes in the sentence");
          }
          const shown = [...new Set(f.parent.map((_, v) => root(f.parent, v)))]
            .map(
              (l) =>
                `{${f.parent.flatMap((_, v) => (root(f.parent, v) === l ? [v] : [])).join(", ")}}`,
            )
            .sort()
            .join(" ");
          if (shown !== groups()) bad(`groups ${shown}`);
          if (
            f.readout[0] !==
            `${new Set(label).size} ${new Set(label).size === 1 ? "group" : "groups"}`
          )
            bad("readout");
          if (Math.max(...f.parent.map((_, v) => deep(f.parent, v))) + 1 > f.levels) bad("levels");
          if (f.stage === "find") {
            const x = s.nums[0]!;
            if (!ops[at]!.includes(x)) bad("finds another node");
            const path = [x];
            while (f.parent[path.at(-1)!] !== path.at(-1)) path.push(f.parent[path.at(-1)!]!);
            if (!same(f.hot, path.slice(0, -1))) bad("lit way");
            if (path.length > 1 && !same(s.nums.slice(1, 1 + path.length), path))
              bad("way in words");
            if (f.states[path.at(-1)!] !== "active") bad("root is not lit");
          }
          if (f.stage === "flatten") {
            flat += 1;
            for (const v of f.hot)
              if (f.parent[v] !== root(prev!.parent, v)) bad("not at the root");
            if (!same(s.nums, [...f.hot, f.parent[f.hot[0]!]])) bad("sentence");
          }
          if (f.stage === "same" && label[ops[at]![0]!] !== label[ops[at]![1]!])
            bad("not the same");
        }).out,
      );
    }
    expect(only(out)).toEqual([]);
    expect(flat).toBeGreaterThan(50);
    refuses("union-find", { n: "3", ops: "0-3" }, "does not exist");
  });
});

/* ---------------- tables ---------------- */

const total = (v: number[]): number => v.reduce((s, x) => s + x, 0);
describe("one-dimensional table", () => {
  it("fills the best run ending at every index and lights the largest one", () => {
    const out: string[] = [];
    for (const a of [...lists(47, 500, [1, 8], [-9, 9]), ...lists(53, 100, [1, 8], [-99, 99])]) {
      /* oracle: try every start */
      const best = a.map((_, i) =>
        Math.max(...a.slice(0, i + 1).map((_, k) => total(a.slice(k, i + 1)))),
      );
      const top = Math.max(...best);
      const mod = getModule("dp-1d")!;
      const parsed = mod.validate({ values: a.join() });
      const run = parsed.ok ? mod.run(parsed.parsed) : null;
      let filled = 0;
      out.push(
        ...play<DpRowScene>("dp-1d", { values: a.join() }, run!.result, (s: Seen<DpRowScene>) => {
          const { f, bad } = s;
          if (f.stage === "seed" || f.stage === "choose") filled += 1;
          if (
            !same(
              f.values,
              a.map((_, i) => (i < filled ? String(best[i]) : null)),
            )
          )
            bad("row best");
          const i = f.stage === "weigh" ? filled : filled - 1;
          if (f.stage === "weigh" || f.stage === "choose") {
            const ext = best[i - 1]! + a[i]!;
            if (f.cards![0]!.sub !== String(a[i]) || !f.cards![1]!.sub.endsWith(` = ${ext}`))
              bad("cards");
            if (f.states[i] !== "active" || f.states[i - 1] !== "frontier") bad("lit cells");
          }
          if (f.stage === "choose") {
            const fresh = a[i]! > best[i - 1]! + a[i]!;
            if (f.links[0]!.strong === fresh) bad("arrow");
            if (f.cards!.findIndex((c) => c.state === "active") !== (fresh ? 0 : 1)) bad("choice");
            if (s.nums.at(-1) !== best[i]) bad("sentence");
          }
          if (f.stage === "done") {
            const run1 = a.filter((_, k) => f.states[k] === "found");
            if (total(run1) !== top || !s.say.includes(String(top))) bad("lit run");
            const first = a.findIndex((_, k) => f.states[k] === "found");
            if (
              run!.result !== `Largest sum = ${top}, indexes ${first} to ${first + run1.length - 1}`
            )
              bad("result");
            if (!same(run1, a.slice(first, first + run1.length))) bad("run has a gap");
          }
        }).out,
      );
    }
    expect(only(out)).toEqual([]);
  });
});

describe("two-dimensional table", () => {
  it("holds the cheapest total of every cell and lights a path that costs it", () => {
    const r = rng(59);
    const out: string[] = [];
    for (let k = 0; k < 400; k += 1) {
      const [rows, cols] = [1 + r(4), 1 + r(5)];
      const g = Array.from({ length: rows }, () =>
        Array.from({ length: cols }, () => r(k % 2 ? 10 : 3)),
      );
      /* oracle: every path, one by one */
      const all = (y: number, x: number): number[] =>
        y === 0 && x === 0
          ? [g[0]![0]!]
          : [...(y ? all(y - 1, x) : []), ...(x ? all(y, x - 1) : [])].map((v) => v + g[y]![x]!);
      const best = g.flatMap((line, y) => line.map((_, x) => Math.min(...all(y, x))));
      const raw = g.map((line) => line.join(" ")).join("; ");
      let filled = 0;
      out.push(
        ...play<DpGridScene>("dp-2d", { grid: raw }, `Cheapest path = ${best.at(-1)}`, (s) => {
          const { f, bad } = s;
          if (f.stage === "seed" || f.stage === "fill") filled += 1;
          if (
            !same(
              f.values,
              best.map((v, i) => (i < filled ? v : null)),
            )
          )
            bad("table");
          if (!same(f.costs, g.flat())) bad("costs");
          if (f.stage === "fill") {
            const { r: y, c: x } = f.current!;
            if (y * cols + x !== filled - 1) bad("wrong cell");
            if (f.sources.length !== Number(y > 0) + Number(x > 0)) bad("sources");
            const from = f.sources.find((q) => q.chosen)!;
            const low = Math.min(...f.sources.map((q) => best[q.r * cols + q.c]!));
            if (best[from.r * cols + from.c] !== low) bad("the dearer side was chosen");
            if (!same(s.nums.slice(-3), [low, g[y]![x], best[filled - 1]])) bad("sentence");
          }
          if (f.stage === "done") {
            const paid = f.trail.map((q) => g[q.r]![q.c]!);
            if (total(paid) !== best.at(-1) || f.trail.length !== rows + cols - 1) bad("path");
            f.trail.slice(1).forEach((q, i) => {
              const p = f.trail[i]!;
              if (q.r - p.r + q.c - p.c !== 1 || q.r < p.r || q.c < p.c) bad("path jumps");
            });
          }
        }).out,
      );
    }
    expect(only(out)).toEqual([]);
    refuses("dp-2d", { grid: "1 2; 3" }, "same number");
  });
});
