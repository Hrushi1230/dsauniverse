import { describe, expect, it } from "vitest";
import { getModuleForProblem } from "@/engine/registry";
import { lists, play, row } from "@/engine/__tests__/questionSweep";
import type { ColumnsScene, PickBarsScene, TreeStageScene } from "@/engine/types";

/* Every expected value is worked out here another way than the module does it, and every frame is
   read back from what is drawn. */

const same = (a: unknown, z: unknown): boolean => JSON.stringify(a) === JSON.stringify(z);
const refuses = (slug: string, raw: Record<string, string>, says: string): void => {
  const v = getModuleForProblem(slug)!.validate(raw);
  expect(v.ok, JSON.stringify(raw)).toBe(false);
  if (!v.ok) expect(v.error).toContain(says);
};

describe("selection sort after k passes", () => {
  /** Oracle: take the first smallest out; the front one left fills its hole. Holds input indices. */
  const after = (a: number[], k: number): number[] => {
    const front: number[] = [];
    let rest = a.map((_, i) => i);
    for (let p = 0; p < k; p += 1) {
      const low = Math.min(...rest.map((i) => a[i]!));
      const hole = rest.findIndex((i) => a[i] === low);
      front.push(rest[hole]!);
      rest[hole] = rest[0]!;
      rest = rest.slice(1);
    }
    return [...front, ...rest];
  };

  it("picks the first smallest number in every pass and stops after k", () => {
    const out: string[] = [];
    let ties = 0;
    let jumps = 0;
    lists(5, 500, [1, 7], [-9, 9]).forEach((a, t) => {
      const n = a.length;
      const k = t % (n + 1);
      const end = after(a, k);
      let looked = 0;
      let done = 0;
      out.push(
        ...play<PickBarsScene>(
          "selection-sort-k-passes",
          { nums: a.join(), k: String(k) },
          `Array: ${row(end.map((i) => a[i]!))}`,
          ({ f, say, nums, detail, bad }) => {
            const closing = f.stage === "swap" || f.stage === "stay";
            const start = after(a, done);
            if (closing) done += 1;
            const now = after(a, done);
            const bars = [...f.bars].sort((x, z) => x.slot - z.slot);
            if (
              !same(
                bars.map((x) => x.id),
                now.map((i) => `bar-${i}`),
              )
            )
              bad("wrong order of bars");
            if (bars.some((x, i) => x.value !== a[now[i]!])) bad("a bar changed its number");
            if (
              !same(
                f.picks,
                Array.from({ length: k }, (_, p) => (p < done ? a[end[p]!] : null)),
              )
            )
              bad("picks");
            const v = (slot: number): number => a[now[slot]!]!;
            const lit = (s: string): number[] =>
              bars.flatMap((x) => (x.state === s ? [x.slot] : []));
            if (f.stage === "start") {
              looked = done;
              if (f.smallest !== done || !same(lit("frontier"), [done])) bad("start");
              if (!same(nums, done === n - 1 ? [done, v(done)] : [done, v(done), done]))
                bad("sentence");
            }
            if (f.stage === "compare") {
              looked += 1;
              const seen = Array.from({ length: looked - done }, (_, i) => done + i);
              const low = Math.min(...seen.map(v));
              const was = seen.find((s) => v(s) === low)!;
              const x = v(looked);
              if (f.smallest !== (x < low ? looked : was)) bad("tag");
              if (!same([lit("active"), lit("frontier")], [[looked], [was]])) bad("lit bars");
              if (!same(nums, x < low ? [x, low, x] : x === low ? [x, low] : [x, low, low]))
                bad("sentence");
              const word = x < low ? "smaller than" : x === low ? "equal to" : "larger than";
              if (!say.includes(word)) bad("verdict");
              if (x === low) ties += 1;
            }
            if (closing) {
              const p = done - 1;
              const hole = start.indexOf(now[p]!);
              if (looked !== n - 1) bad("did not look at every number");
              if ((f.stage === "stay") !== (hole === p)) bad("needless swap");
              if (!same(nums, hole === p ? [v(p), p] : [v(p), v(hole), v(p), p, v(hole), hole]))
                bad("sentence");
              if (hole !== p && !same(lit("active"), [hole])) bad("moved bar");
              const jumped = start.slice(p + 1, hole).some((i) => a[i] === a[start[p]!]);
              if (detail.includes("jumped") !== (hole !== p && jumped)) bad("jump note");
              if (jumped && hole !== p) jumps += 1;
            }
            if (f.stage !== "done" && bars.some((x, i) => i < done && x.state !== "sorted"))
              bad("front colour");
            if (f.stage === "done") {
              if (done !== k) bad(`${done} passes`);
              const says = now.map((i) => a[i]!);
              if (!same(nums.slice(-n), says)) bad("sentence");
            }
          },
        ).out,
      );
    });
    expect(out.slice(0, 5)).toEqual([]);
    expect(Math.min(ties, jumps)).toBeGreaterThan(20);
    refuses("selection-sort-k-passes", { nums: "1,2", k: "3" }, "from 0 to 2");
    refuses("selection-sort-k-passes", { nums: "1,2", k: "" }, "from 0 to 2");
    refuses("selection-sort-k-passes", { nums: "1,2,3,4,5,6,7,8", k: "1" }, "at most 7");
  });
});

describe("how many numbers are smaller", () => {
  it("lights exactly the smaller numbers and adds the totals up", () => {
    const out: string[] = [];
    for (const a of lists(13, 500, [1, 8], [0, 9])) {
      const less = (v: number): number => a.filter((w) => w < v).length;
      const top = Math.max(...a);
      let dropped = 0;
      let totals = 0;
      let read = 0;
      out.push(
        ...play<ColumnsScene>(
          "count-smaller-numbers",
          { nums: a.join() },
          `Smaller: ${row(a.map(less))}`,
          ({ f, nums, bad }) => {
            if (f.stage === "count") dropped += 1;
            if (f.stage === "zero" || f.stage === "total") totals += 1;
            if (f.stage === "answer") read += 1;
            if (f.columns !== top + 1 || f.below.length !== top + 1) bad("columns");
            /* each block stands in the column of its number, on the equal ones before it */
            const want = a
              .slice(0, dropped)
              .map((v, i) => [i, v, a.slice(0, i).filter((w) => w === v).length]);
            if (
              !same(
                f.blocks.map((b) => [b.from, b.column, b.level]),
                want,
              )
            )
              bad("blocks");
            if (f.blocks.some((b) => b.level >= f.peak)) bad("column higher than its space");
            f.below.forEach((b, v) => {
              if ((b?.value ?? null) !== (v < totals ? less(v) : null)) bad(`total of ${v}`);
            });
            f.answers.forEach((x, i) => {
              if ((x?.value ?? null) !== (i < read ? less(a[i]!) : null)) bad(`answer ${i}`);
            });
            const amber = f.blocks.filter((b) => b.state === "frontier");
            if (f.stage === "count") {
              const x = a[dropped - 1]!;
              if (!same(nums, [x, x, want.filter((w) => w[1] === x).length])) bad("sentence");
              if (f.input[dropped - 1]!.state !== "active") bad("lit number");
            }
            if (f.stage === "total") {
              const v = totals - 1;
              const own = a.filter((w) => w === v - 1).length;
              if (!same(nums, [v, less(v - 1), own, v - 1, less(v)])) bad("sentence");
              if (amber.length !== own || amber.some((b) => b.column !== v - 1)) bad("lit blocks");
              if (f.below[v - 1]!.state !== "frontier" || f.below[v]!.state !== "active")
                bad("lit totals");
            }
            if (f.stage === "answer") {
              const x = a[read - 1]!;
              if (!same(nums, [x, x, less(x)])) bad("sentence");
              if (amber.length !== less(x) || amber.some((b) => a[b.from]! >= x))
                bad("the lit blocks are not the smaller numbers");
              if (f.below[x]!.state !== "active" || f.input[read - 1]!.state !== "active")
                bad("lit cells");
            }
            if (f.stage === "done") {
              if (read !== a.length) bad("answers missing");
              if (!same(nums, a.map(less))) bad("sentence");
            }
          },
        ).out,
      );
    }
    expect(out.slice(0, 5)).toEqual([]);
    refuses("count-smaller-numbers", { nums: "3, 10" }, "from 0 to 9");
    refuses("count-smaller-numbers", { nums: "3, -1" }, "from 0 to 9");
  });
});

describe("building a min-heap", () => {
  /** Oracle: a new number pushes the larger ones on its way to the root one place down. */
  const insert = (h: number[], x: number, limit = Infinity): number[] => {
    const next = [...h, x];
    let hole = h.length;
    for (let s = 0; hole > 0 && s < limit; s += 1) {
      const p = ((hole + 1) >> 1) - 1;
      if (next[p]! <= x) break;
      next[hole] = next[p]!;
      next[p] = x;
      hole = p;
    }
    return next;
  };

  it("inserts every number and lets it rise exactly as far as it must", () => {
    const out: string[] = [];
    let equal = 0;
    for (const a of lists(29, 500, [1, 7], [-12, 12])) {
      let turn = 0;
      let rises = 0;
      let old: number[] = [];
      let settled = true;
      out.push(
        ...play<TreeStageScene>(
          "build-min-heap",
          { nums: a.join() },
          `Heap: ${row(a.reduce<number[]>((h, x) => insert(h, x), []))}`,
          ({ f, say, nums, detail, bad }) => {
            if (f.stage === "append") {
              if (turn > 0) old = insert(old, a[turn - 1]!);
              if (!settled) bad("the number before has not finished");
              turn += 1;
              rises = 0;
              settled = turn === 1;
            }
            if (f.stage === "swap") rises += 1;
            const x = a[turn - 1]!;
            const now = turn === 0 ? [] : insert(old, x, rises);
            const array = f.shelves[1]!.items.map((i) => Number(i.text));
            if (!same(array, now)) bad(`heap is ${array.join()}`);
            if (
              !same(
                f.shelves[0]!.items.map((i) => Number(i.text)),
                a.slice(turn),
              )
            )
              bad("numbers waiting");
            const tree = [...f.nodes].sort((p, q) => p.level - q.level || p.slot - q.slot);
            if (
              !same(
                tree.map((v) => Number(v.text)),
                array,
              )
            )
              bad("tree and array differ");
            tree.forEach((v, i) => {
              if (v.badge !== String(i)) bad(`index beside ${v.text}`);
              const e = f.edges.find((k) => k.to === v.id);
              if (i > 0 && e?.from !== tree[((i + 1) >> 1) - 1]!.id) bad(`parent of index ${i}`);
            });
            /* where x stands: up from the end, one parent per swap */
            let i = turn - 1;
            for (let s = 0; s < rises; s += 1) i = ((i + 1) >> 1) - 1;
            const p = ((i + 1) >> 1) - 1;
            const lit = (s: string): number[] =>
              tree.flatMap((v, at) => (v.state === s ? [at] : []));
            if (["append", "compare", "swap"].includes(f.stage) && !same(lit("active"), [i]))
              bad("lit number");
            if (f.stage === "append" && !same(nums, i === 0 ? [x, x, 0] : [x, i])) bad("sentence");
            if (f.stage === "compare") {
              const above = array[p]!;
              if (!same(lit("frontier"), [p])) bad("lit parent");
              if (say.includes("must rise") !== above > x) bad("verdict");
              const want = above > x ? [above, x, x] : above === x ? [x, x, i] : [above, x, x, i];
              if (!same(nums, want)) bad("sentence");
              if (above <= x) settled = true;
              if (above === x) equal += 1;
            }
            if (f.stage === "swap") {
              if (i === 0) settled = true;
              const from = lit("frontier")[0]!;
              if (((from + 1) >> 1) - 1 !== i) bad("swapped with another node");
              if (!same(nums, [x, i, array[from], from])) bad("sentence");
              if (say.includes("the root") !== (i === 0)) bad("root");
            }
            if (f.stage === "done") {
              if (turn !== a.length || !settled) bad("not finished");
              if (!same(nums, array)) bad("sentence");
              const ordered = same(
                array,
                [...array].sort((m, z) => m - z),
              );
              if (detail.includes("happens to be sorted") !== ordered) bad("sorted note");
            }
          },
        ).out,
      );
    }
    expect(out.slice(0, 5)).toEqual([]);
    expect(equal).toBeGreaterThan(20);
    refuses("build-min-heap", { nums: "1,2,3,4,5,6,7,8" }, "at most 7");
  });
});
