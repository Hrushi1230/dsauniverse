import { describe, expect, it } from "vitest";
import { getModuleForProblem } from "@/engine/registry";
import type { DpRowScene, StairsScene } from "@/engine/types";
import { lists, numbersIn, play, rng } from "./questionSweep";

const cellsIn = (states: Record<number, string>, want: string): number[] =>
  Object.keys(states)
    .map(Number)
    .filter((i) => states[i] === want);

describe("climbing stairs", () => {
  // list the routes themselves instead of adding counts
  const routes = (n: number): number => {
    let found = 0;
    for (let mask = 0; mask < 2 ** n; mask += 1) {
      // each bit string without two 1s in a row is one way to pick which hops are doubled
      if (n > 0 && mask >= 2 ** (n - 1)) break;
      if ((mask & (mask << 1)) === 0) found += 1;
    }
    return found;
  };
  it("every stair holds the number of routes to it", () => {
    const failures: string[] = [];
    for (let n = 1; n <= 10; n += 1) {
      let filled = 1;
      const { out } = play<StairsScene>(
        "climbing-stairs",
        { n: String(n) },
        `Ways = ${routes(n)}`,
        ({ f, bad, nums, say }) => {
          if (f.stage === "fill") {
            filled += 1;
            const i = f.current!;
            const [a, z] = [routes(i - 1), routes(i - 2)];
            if (i !== filled || f.hops.join() !== [i - 1, i - 2].join()) bad("hops");
            if (nums.join() !== [i, i - 1, i - 2, a, z, a + z].join()) bad("sentence");
            if (f.readout[0] !== `${a} + ${z} = ${a + z}`) bad("sum");
            if (cellsIn(f.states, "frontier").join() !== [i - 2, i - 1].join()) bad("sources");
            if (cellsIn(f.states, "active").join() !== String(i)) bad("current");
          } else if (f.hops.length > 0) bad("stale hops");
          f.ways.forEach((v, i) => {
            if (v !== (i <= filled ? routes(i) : null)) bad(`step ${i} holds ${v}`);
            if ((f.states[i] === "idle") !== i > filled) bad(`step ${i} colour`);
          });
          if (f.stage === "done") {
            if (cellsIn(f.states, "found").join() !== String(n)) bad("top colour");
            if (nums.join() !== [n, routes(n)].join() || !/ways?\.$/.test(say)) bad("sentence");
          }
        },
      );
      if (filled !== n) out.push(`n ${n}: stopped at ${filled}`);
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("house robber", () => {
  /** every set of houses without neighbours */
  const richest = (nums: number[]): number => {
    let top = 0;
    for (let m = 0; m < 2 ** nums.length; m += 1)
      if ((m & (m << 1)) === 0)
        top = Math.max(
          top,
          nums.reduce((s, v, i) => s + (m & (1 << i) ? v : 0), 0),
        );
    return top;
  };
  it("weighs the right two totals and ends with a legal, best set of houses", () => {
    const failures: string[] = [];
    for (const nums of [...lists(31, 350, [1, 8], [0, 6]), ...lists(32, 150, [1, 8], [0, 200])]) {
      const upTo = (i: number): number => (i < 0 ? 0 : richest(nums.slice(0, i + 1)));
      let i = -1;
      const { out } = play<DpRowScene>(
        "house-robber",
        { nums: nums.join() },
        `Most money = ${richest(nums)}`,
        ({ f, bad, nums: said, say }) => {
          if (f.stage === "weigh") i += 1;
          const known = f.stage === "weigh" ? i - 1 : i;
          f.values.forEach((v, h) => {
            if (v !== (h <= known ? String(upTo(h)) : null)) bad(`best ${h} is ${v}`);
          });
          if (f.inputs.join() !== nums.join()) bad("money");
          if (f.stage === "setup") return;
          if (f.stage === "done") {
            const set = cellsIn(f.states, "found");
            if (set.some((h, k) => k > 0 && h - set[k - 1]! < 2)) bad("neighbours robbed");
            if (set.reduce((s, h) => s + nums[h]!, 0) !== richest(nums)) bad("set is not the best");
            if (set.length + cellsIn(f.states, "excluded").length !== nums.length) bad("colours");
            if (
              set.length > 1 &&
              said.join() !== [...set, ...set.map((h) => nums[h]), richest(nums)].join()
            )
              bad("sentence");
            if (set.length === 1 && said.join() !== [set[0], richest(nums)].join()) bad("sentence");
            if (f.links.length > 0) bad("stale arrows");
            return;
          }
          const [skip, before] = [upTo(i - 1), upTo(i - 2)];
          const take = before + nums[i]!;
          const [a, z] = f.cards!;
          if (a!.sub !== String(skip) || z!.sub !== `${before} + ${nums[i]} = ${take}`)
            bad("cards");
          const want = [i - 1, i - 2].filter((x) => x >= 0);
          if (f.links.map((l) => l.from).join() !== want.join() || f.links.some((l) => l.to !== i))
            bad("arrows");
          if (cellsIn(f.states, "active").join() !== String(i)) bad("current");
          if (cellsIn(f.states, "frontier").join() !== want.reverse().join()) bad("sources");
          if (f.stage === "weigh") {
            if (said.join() !== [i, skip, before, nums[i], take].join()) bad("sentence");
            if (f.links.some((l) => l.strong)) bad("decided too early");
          } else {
            const robs = take > skip;
            if ((z!.state === "active") !== robs || (a!.state === "active") === robs) bad("choice");
            for (const l of f.links)
              if (l.strong !== (l.from === (robs ? i - 2 : i - 1))) bad("arrow");
            if (say.includes("robbing house") !== robs) bad("sentence");
            const lead = take === skip ? [skip] : robs ? [take, skip] : [skip, take];
            if (said.join() !== [...lead, i, i, upTo(i)].join()) bad("numbers");
          }
        },
      );
      if (i !== nums.length - 1) out.push(`${nums}: stopped at ${i}`);
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("coin change", () => {
  /** breadth first over amounts: the number of rounds is the number of coins */
  const fewest = (coins: number[], amount: number): number => {
    let reach = new Set([0]);
    for (let used = 0; used <= amount; used += 1) {
      if (reach.has(amount)) return used;
      reach = new Set(
        [...reach].flatMap((x) => coins.map((c) => x + c)).filter((x) => x <= amount),
      );
    }
    return -1;
  };
  it("solves every amount, shows every coin's offer, and pays with a real pile", () => {
    const failures: string[] = [];
    const r = rng(33);
    for (let k = 0; k < 450; k += 1) {
      const span = k % 3 === 0 ? 14 : 6;
      const coins = [...new Set(Array.from({ length: 1 + r(4) }, () => 1 + r(span)))];
      const amount = r(13);
      const answer = fewest(coins, amount);
      let a = 0;
      const { out } = play<DpRowScene>(
        "coin-change",
        { coins: coins.join(), amount: String(amount) },
        `Coins = ${answer}`,
        ({ f, bad, nums, say, detail }) => {
          if (f.stage === "fill") a += 1;
          f.values.forEach((v, x) => {
            const low = fewest(coins, x);
            if (v !== (x > a ? null : low < 0 ? "∞" : String(low))) bad(`amount ${x} holds ${v}`);
          });
          f.piles!.forEach((pile, x) => {
            const low = x > a ? 0 : Math.max(0, fewest(coins, x));
            if (pile.length !== low) bad(`amount ${x} shows ${pile.length} coins`);
            if (low > 0 && pile.reduce((s, c) => s + c, 0) !== x)
              bad(`pile ${x} is not worth ${x}`);
            if (pile.some((c) => !coins.includes(c)))
              bad(`pile ${x} has a coin that does not exist`);
            // the picture says: the pile the strong arrow comes from, plus the best coin on top
            const best = f.links.find((l) => l.strong && l.to === x);
            if (best && pile.join() !== [...f.piles![best.from]!, x - best.from].join())
              bad(`pile ${x} is not the pile at the arrow plus one coin`);
          });
          if (f.pileRoom !== Math.max(...f.values.map((_, x) => Math.max(0, fewest(coins, x)))))
            bad("room for piles");
          if (f.cards!.map((c) => c.text).join() !== coins.join()) bad("coins");
          const fit = coins.filter((c) => c <= a);
          if (f.stage === "fill") {
            const low = fewest(coins, a);
            if (cellsIn(f.states, "active").join() !== String(a)) bad("current");
            if (
              f.links.map((l) => `${l.from}>${l.to}`).join() !==
              fit.map((c) => `${a - c}>${a}`).join()
            )
              bad("arrows");
            if (f.links.length > f.linkRoom) bad("room for arrows");
            const strong = f.links.filter((l) => l.strong);
            if (strong.length !== (low < 0 ? 0 : 1)) bad("best coin");
            f.cards!.forEach((c, i) => {
              const from = coins[i]! > a ? -2 : fewest(coins, a - coins[i]!);
              const sub = from === -2 ? "too big" : from < 0 ? "no way" : `${from}+1=${from + 1}`;
              if (c.sub !== sub) bad(`coin ${c.text} says ${c.sub}`);
              const best = strong[0]?.from === a - coins[i]!;
              if (c.state !== (from < 0 ? "excluded" : best ? "active" : "frontier"))
                bad("coin colour");
            });
            if (low < 0) {
              if (!say.includes("cannot be paid")) bad("sentence");
              if (say.startsWith("Every coin") !== (fit.length === 0)) bad("reason");
            } else {
              const c = a - strong[0]!.from;
              if (fewest(coins, a - c) !== low - 1) bad("best coin is not best");
              if (nums.join() !== [a, c, a - c, low - 1, a, low].join()) bad("sentence");
              if (fit.length > 1 && numbersIn(detail)[0] !== fit.length) bad("detail");
            }
          }
          if (f.stage === "done" && answer > 0) {
            const stops = [...f.links.map((l) => l.from), amount].sort((x, y) => x - y);
            const pile = f.links.map((l) => l.to - l.from);
            if (stops[0] !== 0 || pile.length !== answer) bad("pile");
            if (pile.some((c) => !coins.includes(c))) bad("a coin that does not exist");
            if (cellsIn(f.states, "found").join() !== stops.join()) bad("stops");
            f.cards!.forEach((c) => {
              const used = pile.filter((x) => x === Number(c.text)).length;
              if (c.sub !== (used ? `x ${used}` : "")) bad("coin count");
            });
            if (answer > 1 && nums.join() !== [0, ...pile, amount, answer].join()) bad("sentence");
          }
          if (f.stage === "done" && answer < 0 && (f.links.length > 0 || !say.includes("-1")))
            bad("impossible");
        },
      );
      if (a !== amount) out.push(`${coins} ${amount}: stopped at ${a}`);
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("longest increasing subsequence", () => {
  /** try every subset that ends at i */
  const longest = (nums: number[], i: number): number => {
    let top = 1;
    for (let m = 0; m < 2 ** i; m += 1) {
      const run = [...nums.slice(0, i).filter((_, j) => m & (1 << j)), nums[i]!];
      if (run.every((v, k) => k === 0 || run[k - 1]! < v)) top = Math.max(top, run.length);
    }
    return top;
  };
  it("finds the true length for every bar and a real rising run", () => {
    const failures: string[] = [];
    for (const nums of [...lists(34, 350, [1, 8], [0, 7]), ...lists(35, 150, [1, 8], [-99, 999])]) {
      const truth = nums.map((_, i) => longest(nums, i));
      const answer = Math.max(...truth);
      let i = -1;
      const { out } = play<DpRowScene>(
        "longest-increasing-subsequence",
        { nums: nums.join() },
        `Length = ${answer}`,
        ({ f, bad, nums: said, say, detail }) => {
          const current = cellsIn(f.states, "active");
          if (f.stage === "look" || f.stage === "set") i = current[0]!;
          const known = f.stage === "look" ? i - 1 : f.stage === "done" ? 99 : i;
          f.values.forEach((v, k) => {
            if (v !== (k <= known ? String(truth[k]) : null)) bad(`len ${k} is ${v}`);
          });
          if (f.stage === "setup") return;
          if (f.stage === "done") {
            const run = cellsIn(f.states, "found");
            if (run.length !== answer) bad("run length");
            if (run.some((k, j) => j > 0 && nums[run[j - 1]!]! >= nums[k]!))
              bad("run does not rise");
            if (
              f.links.map((l) => `${l.from}>${l.to}`).join() !==
              run
                .slice(1)
                .map((k, j) => `${run[j]}>${k}`)
                .join()
            )
              bad("arrows");
            if (answer > 1 && said.join() !== [answer, ...run.map((k) => nums[k])].join())
              bad("sentence");
            if (detail.includes("does not have to end") && run.at(-1) === nums.length - 1)
              bad("detail");
            return;
          }
          const smaller = nums.flatMap((v, j) => (j < i && v < nums[i]! ? [j] : []));
          if (current.length !== 1) bad("current");
          if (cellsIn(f.states, "frontier").join() !== smaller.join()) bad("smaller bars");
          if (cellsIn(f.states, "excluded").length !== i - smaller.length) bad("ruled out bars");
          if (f.stage === "look") {
            if (f.links.length > 0) bad("arrow too early");
            const tail = smaller.map((j) => nums[j]);
            const lead = smaller.length > 1 ? [nums[i], smaller.length] : [nums[i]];
            if (said.join() !== [...lead, ...tail].join()) bad("sentence");
          } else {
            const l = f.links[0];
            if (!l !== (truth[i] === 1) || f.links.length > 1) bad("arrow");
            if (l && (l.to !== i || !smaller.includes(l.from) || truth[l.from] !== truth[i]! - 1))
              bad("arrow from the wrong bar");
            const want = l ? [nums[l.from], truth[l.from], nums[i], truth[i]] : [nums[i], 1];
            if (said.join() !== want.join() || say.includes("of its own") === Boolean(l))
              bad("sentence");
          }
        },
      );
      if (i !== nums.length - 1) out.push(`${nums}: stopped at ${i}`);
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("one-dimensional inputs", () => {
  it.each([
    ["climbing-stairs", [{ n: "" }, { n: "0" }, { n: "11" }, { n: "2.5" }]],
    [
      "house-robber",
      [{ nums: "" }, { nums: "-1" }, { nums: "201" }, { nums: "1,2,3,4,5,6,7,8,9" }],
    ],
    [
      "coin-change",
      [
        { coins: "0", amount: "3" },
        { coins: "1,1", amount: "3" },
        { coins: "1,2,3,4,5", amount: "3" },
        { coins: "1", amount: "13" },
        { coins: "1", amount: "-1" },
        { coins: "1", amount: "" },
      ],
    ],
    [
      "longest-increasing-subsequence",
      [{ nums: "" }, { nums: "1000" }, { nums: "1,2,3,4,5,6,7,8,9" }],
    ],
  ])("%s refuses what it cannot draw", (slug, raws) => {
    for (const raw of raws as Array<Record<string, string>>)
      expect([raw, getModuleForProblem(slug)!.validate(raw).ok]).toEqual([raw, false]);
  });
});
