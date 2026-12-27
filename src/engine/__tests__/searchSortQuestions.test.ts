import { describe, expect, it } from "vitest";
import { getModuleForProblem } from "@/engine/registry";
import type { BarSwapScene, CardsScene, HalvingScene } from "@/engine/types";
import { lists, play, rng } from "./questionSweep";

const first = (failures: string[]): string[] => failures.slice(0, 5);

describe("classic binary search", () => {
  it("only rules out numbers that cannot be the target, and finds it", () => {
    const failures: string[] = [];
    const r = rng(51);
    for (let k = 0; k < 900; k += 1) {
      const n = 1 + r(12);
      const wide = k % 2 ? 108 : 14;
      const pool = new Set<number>();
      while (pool.size < n) pool.add(r(wide) - 9);
      const nums = [...pool].sort((a, z) => a - z);
      const target = k % 3 ? nums[r(n)]! : r(wide + 6) - 12;
      const answer = nums.indexOf(target);
      let looks = 0;
      const { out } = play<HalvingScene>(
        "binary-search-classic",
        { nums: nums.join(), target: String(target) },
        `Index = ${answer}`,
        ({ f, prev, bad, nums: said, say }) => {
          const row = f.rows.at(-1)!;
          if (f.readout[0] !== `target ${target}`) bad("target");
          if (f.rows.length > f.capacity) bad("more rows than there is room for");
          f.rows.forEach((one, i) => {
            one.cells.forEach((s, j) => {
              const v = nums[one.lo + j]!;
              if (s === "excluded" && v === target) bad("ruled the target out");
              if (s === "found" && v !== target) bad("found the wrong number");
              if (f.states[i * n + one.lo + j] !== s) bad("states");
            });
            if (one.cells.includes(i < f.rows.length - 1 ? "frontier" : "idle")) bad("live row");
            // a finished row must hold exactly one checked middle
            if (i < f.rows.length - 1) {
              const at = one.cells.indexOf("visited");
              if (at !== Math.floor((one.cells.length - 1) / 2)) bad(`row ${i} middle`);
              const kept = one.cells.flatMap((s, j) => (s === "idle" ? [one.lo + j] : []));
              const next = f.rows[i + 1]!;
              if (kept.join() !== next.cells.map((_, j) => next.lo + j).join()) bad("survivors");
            }
          });
          const lo = row.lo;
          const hi = lo + row.cells.length - 1;
          if (f.stage === "setup" && said.join() !== [target, n].join()) bad("sentence");
          if (f.stage === "look") {
            looks += 1;
            const mid = Math.floor((lo + hi) / 2);
            if (row.cells.indexOf("active") !== mid - lo) bad("middle");
            const want = lo === hi ? [looks, mid, nums[mid]] : [looks, lo, hi, mid, nums[mid]];
            if (said.join() !== want.join()) bad("sentence");
            if (f.readout[1] !== `${hi - lo + 1} number${hi === lo ? "" : "s"} left`) bad("left");
          }
          if (f.stage === "cut") {
            const was = prev!.rows.at(-1)!;
            const mid = was.lo + was.cells.indexOf("active");
            const small = nums[mid]! < target;
            const left = nums.filter(
              (_, i) => i >= was.lo && i < was.lo + was.cells.length && (small ? i > mid : i < mid),
            ).length;
            if (say.includes("too small") !== small || say.includes("before it") !== small)
              bad("side");
            if (said.join() !== [nums[mid], mid, ...(left ? [left] : [])].join()) bad("sentence");
            if (f.readout[1] !== `${left} number${left === 1 ? "" : "s"} left`) bad("left");
          }
          if (f.stage === "found" && said.join() !== [target, answer].join()) bad("sentence");
          if (f.stage === "missing") {
            if (said.join() !== [target, -1].join()) bad("sentence");
            if (row.cells.includes("frontier")) bad("something is still possible");
          }
        },
      );
      if (looks > Math.floor(Math.log2(n)) + 1) out.push(`${nums}: ${looks} looks`);
      failures.push(...out);
    }
    expect(first(failures)).toEqual([]);
  });
});

describe("find target in an unsorted array", () => {
  it("shows a card's number only once it is turned, and stops at the first match", () => {
    const failures: string[] = [];
    const r = rng(52);
    for (const nums of [
      ...lists(53, 400, [1, 10], [0, 9]),
      ...lists(54, 100, [1, 10], [-99, 99]),
    ]) {
      const target = r(3) ? nums[r(nums.length)]! : r(12);
      let answer = -1;
      for (let i = nums.length - 1; i >= 0; i -= 1) if (nums[i] === target) answer = i;
      let open = -1;
      const { out } = play<CardsScene>(
        "linear-search-find-target",
        { nums: nums.join(), target: String(target) },
        `Index = ${answer}`,
        ({ f, bad, nums: said, say }) => {
          if (f.stage === "turn" || f.stage === "match") open += 1;
          const held = f.cards.filter((c) => c.held);
          if (held.length !== 1 || held[0]!.text !== String(target)) bad("held card");
          if (held[0]!.slot !== Math.max(0, open)) bad("held card is elsewhere");
          f.cards.forEach((c, i) => {
            if (f.states[i] !== c.state) bad("states");
            if (c.held) return;
            const up = i <= open;
            if (c.slot !== i || c.text !== (up ? String(nums[i]) : "?")) bad(`card ${i}`);
            if (f.marks![i] !== (!up ? "" : nums[i] === target ? "yes" : "no")) bad(`mark ${i}`);
            if ((c.state === "found") !== (up && i === answer)) bad(`match colour ${i}`);
            if ((c.state === "idle") !== !up) bad(`idle colour ${i}`);
          });
          if (f.stage === "turn") {
            if (said.join() !== [open, nums[open], target].join() || !say.includes("not"))
              bad("sentence");
            if (f.readout[1] !== `turned ${open + 1} of ${nums.length}`) bad("readout");
          }
          if (f.stage === "match" && said.join() !== [open, target, open].join()) bad("sentence");
          if (f.stage === "missing" && said.join() !== [target, -1].join()) bad("sentence");
        },
      );
      if (open !== (answer < 0 ? nums.length - 1 : answer)) out.push(`${nums}: opened ${open}`);
      failures.push(...out);
    }
    expect(first(failures)).toEqual([]);
  });
});

describe("count swaps in bubble sort", () => {
  it("counts every wrong-way pair once, and moves only neighbours", () => {
    const failures: string[] = [];
    for (const nums of [...lists(55, 350, [1, 7], [0, 6]), ...lists(56, 100, [1, 7], [-99, 999])]) {
      const n = nums.length;
      // the number of swaps is the number of pairs in the wrong order: no sorting needed
      const wrong = (v: number[]): number =>
        v.reduce((s, x, i) => s + v.slice(i + 1).filter((y) => x > y).length, 0);
      const total = wrong(nums);
      const sorted = [...nums].sort((a, z) => a - z);
      let seen = 0;
      const perPass: number[] = [];
      const { out } = play<BarSwapScene>(
        "bubble-sort-steps",
        { nums: nums.join() },
        `Swaps = ${total}`,
        ({ f, prev, bad, nums: said, say }) => {
          const line = (g: BarSwapScene): BarSwapScene["bars"] =>
            [...g.bars].sort((a, z) => a.slot - z.slot);
          const now = line(f);
          const values = now.map((b) => b.value);
          if (f.stage === "swap") {
            seen += 1;
            perPass[f.pass!] = (perPass[f.pass!] ?? 0) + 1;
          }
          if (f.pass !== null) perPass[f.pass] ??= 0;
          if (f.tally.some((v, i) => v !== (perPass[i] ?? null))) bad("swaps in the wrong pass");
          if (wrong(values) !== total - seen) bad("the count is not what is left to fix");
          const counted = f.tally.reduce<number>((s, v) => s + (v ?? 0), 0);
          if (counted !== seen || f.readout[0] !== `swaps ${seen}`) bad("tally");
          const pair = now.flatMap((b, i) =>
            b.state === "active" || b.state === "frontier" ? [i] : [],
          );
          now.forEach((b, i) => {
            if (f.states[Number(b.id.slice(4))] !== b.state) bad("states");
            if (b.state === "sorted" && b.value !== sorted[i])
              bad(`${b.value} is not in its place`);
          });
          if (f.stage === "compare" || f.stage === "swap") {
            if (pair.length !== 2 || pair[1]! - pair[0]! !== 1) return bad("not one pair");
            const before = line(f.stage === "swap" ? prev! : f);
            const [x, y] = [before[pair[0]!]!.value, before[pair[1]!]!.value];
            if (f.stage === "compare") {
              if (said.join() !== [f.pass! + 1, x, y].join()) bad("sentence");
              if (say.includes("must swap") !== x > y || say.includes("equal") !== (x === y))
                bad("verdict");
            } else {
              if (x <= y) bad("needless swap");
              const want = [...before.map((b) => b.id)];
              [want[pair[0]!], want[pair[1]!]] = [want[pair[1]!]!, want[pair[0]!]!];
              if (want.join() !== now.map((b) => b.id).join()) bad("other bars moved");
              if (said.join() !== [x, y, f.tally[f.pass!], seen].join()) bad("sentence");
            }
          } else {
            if (prev && prev.stage !== "compare" && line(prev).some((b, i) => b.id !== now[i]!.id))
              bad("moved without a swap");
            if (f.stage === "pass") {
              const p = f.pass!;
              if (said.join() !== [p + 1, f.tally[p], sorted[n - 1 - p]].join()) bad("sentence");
              if (now.slice(n - 1 - p).some((b) => b.state !== "sorted")) bad("tail colour");
            }
          }
          if (f.stage === "done") {
            if (values.join() !== sorted.join()) bad("not sorted");
            const parts = n > 2 ? [...f.tally, total, total] : [total];
            if (said.join() !== parts.join()) bad("sentence");
          }
        },
      );
      failures.push(...out);
    }
    expect(first(failures)).toEqual([]);
  });
});

describe("insertion sort with cards", () => {
  it("keeps every card, holds one, and leaves the left part in order", () => {
    const failures: string[] = [];
    for (const nums of [...lists(57, 350, [1, 8], [0, 6]), ...lists(58, 100, [1, 8], [-99, 999])]) {
      const n = nums.length;
      const sorted = [...nums].sort((a, z) => a - z);
      let i = 0;
      const { out } = play<CardsScene>(
        "insertion-sort-list",
        { nums: nums.join() },
        `Sorted: [${sorted.join(", ")}]`,
        ({ f, prev, bad, nums: said, say }) => {
          if (f.stage === "lift") i += 1;
          const line = [...f.cards].sort((a, z) => a.slot - z.slot);
          if (line.some((c, k) => c.slot !== k)) return bad("two cards in one place");
          f.cards.forEach((c, k) => {
            if (c.id !== `card-${k}` || c.text !== String(nums[k])) bad("a card changed");
            if (f.states[k] !== c.state) bad("states");
          });
          const key = f.cards[i]!;
          const held = f.cards.filter((c) => c.held);
          const lifted = f.stage === "lift" || f.stage === "slide";
          if (held.length !== (lifted ? 1 : 0) || (lifted && held[0] !== key)) bad("held card");
          const left = line.slice(0, i + 1).filter((c) => !c.held);
          if (left.some((c, k) => k > 0 && Number(left[k - 1]!.text) > Number(c.text)))
            bad("left part is not in order");
          // equal cards keep their order
          if (left.some((c, k) => k > 0 && left[k - 1]!.text === c.text && left[k - 1]!.id > c.id))
            bad("equal cards crossed");
          if (line.slice(i + 1).some((c, k) => c.id !== `card-${i + 1 + k}`))
            bad("right part moved");
          if (f.stage === "done" || f.stage === "setup") {
            const want = f.stage === "setup" ? [nums[0]] : sorted;
            if (said.join() !== want.join()) bad("sentence");
            return;
          }
          if (key.state !== "active") bad("key colour");
          line.forEach((c, k) => {
            if (c !== key && k > i && c.state !== "idle") bad("reached too early");
          });
          const other = line.filter((c) => c.state === "frontier");
          if (f.stage === "lift") {
            if (key.slot !== i || other.length > 0) bad("lift");
            if (said.join() !== [nums[i], i, ...(i > 1 ? [i] : [])].join()) bad("sentence");
          }
          if (f.stage === "slide") {
            const was = prev!.cards.find((c) => c.id === other[0]?.id);
            if (other.length !== 1 || was!.slot !== key.slot) return bad("the wrong card slid");
            if (other[0]!.slot !== key.slot + 1) bad("slid too far");
            if (Number(other[0]!.text) <= nums[i]!) bad("a card slid that is not larger");
            if (said.join() !== [other[0]!.text, nums[i], key.slot].join()) bad("sentence");
          }
          if (f.stage === "drop") {
            if (prev!.cards[i]!.slot !== key.slot) bad("dropped somewhere else");
            const stop = key.slot > 0 ? line[key.slot - 1]! : null;
            if (stop && Number(stop.text) > nums[i]!) bad("dropped too early");
            if (other.length !== (stop ? 1 : 0) || (stop && other[0] !== stop)) bad("neighbour");
            const same = stop?.text === key.text;
            const want = !stop
              ? [key.text, 0]
              : same
                ? [stop.text, key.text, key.slot]
                : [stop.text, key.text, key.text, key.slot];
            if (said.join() !== want.join()) bad("sentence");
            if (
              say.includes("equal") !== same ||
              say.includes("goes back") !== (!!stop && key.slot === i)
            )
              bad("words");
          }
        },
      );
      if (i !== n - 1) out.push(`${nums}: stopped at ${i}`);
      failures.push(...out);
    }
    expect(first(failures)).toEqual([]);
  });
});

it.each([
  [
    "binary-search-classic",
    [
      ["3,1", "1"],
      ["1,1", "1"],
      ["1,2", ""],
      ["1,2", "1.5"],
      ["100", "1"],
    ],
  ],
  [
    "linear-search-find-target",
    [
      ["1,2", "100"],
      ["1,2", ""],
      ["", "1"],
      ["1,x", "1"],
    ],
  ],
  [
    "bubble-sort-steps",
    [
      ["1,2,3,4,5,6,7,8", ""],
      ["", ""],
      ["1000", ""],
    ],
  ],
  [
    "insertion-sort-list",
    [
      ["1,2,3,4,5,6,7,8,9", ""],
      ["", ""],
      ["1.5", ""],
    ],
  ],
])("%s refuses what it cannot draw", (slug, raws) => {
  for (const [nums, target] of raws)
    expect([
      nums,
      getModuleForProblem(slug)!.validate({ nums: nums!, target: target! }).ok,
    ]).toEqual([nums, false]);
});
