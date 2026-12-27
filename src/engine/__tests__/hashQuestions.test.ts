import { describe, expect, it } from "vitest";
import { getModuleForProblem } from "@/engine/registry";
import type { BinsScene, LedgerScene } from "@/engine/types";
import { lists, numbersIn, play, rng, row } from "./questionSweep";

describe("two sum with a hash map", () => {
  it("asks for the right partner and only ever knows the values behind it", () => {
    const failures: string[] = [];
    const r = rng(21);
    const inputs = [...lists(22, 400, [2, 7], [-5, 6]), ...lists(23, 150, [2, 7], [-99, 99])];
    for (const [k, nums] of inputs.entries()) {
      const target = k % 4 === 0 ? r(12) - 4 : nums[r(nums.length)]! + nums[r(nums.length)]!;
      // the earliest second index wins, with the latest earlier partner
      let want: [number, number] | null = null;
      for (let j = 1; j < nums.length && !want; j += 1)
        for (let i = j - 1; i >= 0 && !want; i -= 1)
          if (nums[i]! + nums[j]! === target) want = [i, j];
      const { out } = play<LedgerScene>(
        "two-sum-hash-map",
        { nums: nums.join(), target: String(target) },
        want ? `Indices ${row(want)}` : "No pair",
        ({ f, bad, say, nums: said }) => {
          if (f.nums.join() !== nums.join() || f.readout[0] !== `target ${target}`) bad("input");
          if (f.capacity !== new Set(nums).size) bad("room");
          if (f.current === null) {
            if (f.need || (f.stage === "done" && f.rows.length !== f.capacity)) bad("end");
            return;
          }
          const i = f.current;
          const upto = nums.slice(0, f.stage === "store" ? i + 1 : i);
          const truth = [...new Set(upto)].map((v) => `${v}:${upto.lastIndexOf(v)}`);
          if (f.rows.map((x) => `${x.value}:${x.at}`).join() !== truth.join()) bad("ledger");
          const need = target - nums[i]!;
          for (let j = 0; j < nums.length; j += 1) {
            const pair = f.stage === "hit" && want!.includes(j);
            if (f.states[j] !== (pair ? "found" : j === i ? "active" : j < i ? "visited" : "idle"))
              bad(`value ${j} colour`);
          }
          if (f.stage === "store") {
            if (f.need || said[0] !== nums[i]) bad("store");
            const old = nums.slice(0, i).lastIndexOf(nums[i]!);
            if (said.join() !== (old < 0 ? [nums[i], i] : [nums[i], old, i]).join())
              bad("sentence");
            return;
          }
          if (f.need?.value !== need) bad("need");
          const sum = numbersIn(f.readout[1]!.replace(" - ", " , "));
          if (sum.join() !== [target, nums[i], need].join()) bad("sum");
          const known = nums.slice(0, i).includes(need);
          if (f.stage === "need") {
            if (said.join() !== [nums[i], i, need, target].join() || f.need!.checked)
              bad("sentence");
          } else {
            if (known !== (f.stage === "hit") || !f.need!.checked) bad("wrong branch");
            if (known) {
              if (f.rows[f.need!.hit!]!.value !== need) bad("hit row");
              if (said.join() !== [need, want![0], ...want!].join()) bad("sentence");
            } else {
              if (f.need!.hit !== null) bad("hit row");
              if (said[0] !== need || say.includes("still empty") !== (i === 0)) bad("sentence");
            }
          }
        },
      );
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("group anagrams", () => {
  // letter counts, not sorting, decide who belongs together
  const counts = (w: string): string =>
    [..."abcdefghijklmnopqrstuvwxyz"].map((c) => w.split(c).length - 1).join();
  it("bins a word with exactly its anagrams and lays out its true key", () => {
    const r = rng(24);
    const failures: string[] = [];
    for (let k = 0; k < 500; k += 1) {
      const letters = k % 3 === 0 ? "ab" : k % 3 === 1 ? "abc" : "stopen";
      const words = Array.from({ length: 1 + r(6) }, () =>
        Array.from({ length: r(k % 5 === 0 ? 6 : 4) }, () => letters[r(letters.length)]).join(""),
      );
      const groups: number[][] = [];
      words.forEach((w, i) => {
        const g = groups.find((x) => counts(words[x[0]!]!) === counts(w));
        if (g) g.push(i);
        else groups.push([i]);
      });
      const want = `[${groups.map((g) => `[${g.map((i) => `"${words[i]}"`).join(", ")}]`).join(", ")}]`;
      const raw = { strs: words.map((w) => (w === "" ? '""' : w)).join(", ") };
      let last = -1;
      const { out } = play<BinsScene>("group-anagrams", raw, want, ({ f, prev, bad, say }) => {
        const placed = f.stage === "drop" ? f.current!.word : f.stage === "done" ? 99 : last;
        const shown = groups.map((g) => g.filter((i) => i <= placed)).filter((g) => g.length > 0);
        if (f.bins.map((b) => b.words.join()).join("|") !== shown.map((g) => g.join()).join("|"))
          bad("bins");
        for (const b of f.bins) {
          if (counts(b.key) !== counts(words[b.words[0]!]!)) bad("key letters");
          if ([...b.key].some((c, i) => i > 0 && b.key[i - 1]! > c)) bad("key order");
        }
        if (f.binCount !== groups.length) bad("room for bins");
        if (f.binDepth !== Math.max(...groups.map((g) => g.length))) bad("room in bins");
        words.forEach((_, i) => {
          const cur = f.current?.word;
          const c =
            i === cur ? "active" : i < (cur ?? (f.stage === "done" ? 99 : 0)) ? "visited" : "idle";
          if (f.states[i] !== c) bad(`word ${i} colour`);
        });
        if (!f.current) return void (f.bench.length > 0 && bad("bench left full"));
        const word = words[f.current.word]!;
        const read = [...f.bench]
          .sort((a, z) => a.slot - z.slot)
          .map((l) => l.text)
          .join("");
        if (counts(read) !== counts(word)) bad("bench letters");
        if (f.stage === "spread" && (read !== word || f.sorted || !say.includes(`"${word}"`)))
          bad("spread");
        if (f.stage !== "spread") {
          if ([...read].some((c, i) => i > 0 && read[i - 1]! > c) || !f.sorted) bad("not sorted");
          if (word !== "" && !say.includes(`"${read}"`)) bad("key in the sentence");
        }
        if (f.stage === "sort" && prev!.stage === "spread")
          for (const l of f.bench)
            if (prev!.bench.find((p) => p.id === l.id)?.text !== l.text) bad("letter replaced");
        if (f.stage === "drop") {
          last = f.current.word;
          const bin = f.bins[f.current.bin!]!;
          if (bin.words.at(-1) !== last || bin.key !== read) bad("wrong bin");
          if (say.includes("open one") !== (bin.words.length === 1)) bad("new bin");
          if (bin.words.length > 1 && !say.includes(`"${words[bin.words[0]!]}" there`))
            bad("joins");
        } else if (f.current.bin !== null) bad("bin lit too early");
      });
      if (last !== words.length - 1) out.push(`${raw.strs}: stopped at ${last}`);
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("hash inputs", () => {
  it("refuses what it cannot draw", () => {
    const two = getModuleForProblem("two-sum-hash-map")!;
    for (const [nums, target] of [
      ["1", "2"],
      ["1,2,3,4,5,6,7,8", "3"],
      ["1,2", ""],
      ["1,2", "1.5"],
      ["1,2", "199"],
      ["1,100", "5"],
    ])
      expect(two.validate({ nums: nums!, target: target! }).ok).toBe(false);
    const bins = getModuleForProblem("group-anagrams")!;
    for (const strs of ["", "a,,b", "abcdef", "A", "a,b,c,d,e,f,g", "a b"])
      expect([strs, bins.validate({ strs }).ok]).toEqual([strs, false]);
  });
});
