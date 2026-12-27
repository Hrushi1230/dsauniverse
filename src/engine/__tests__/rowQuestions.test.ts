import { describe, expect, it } from "vitest";
import { getModuleForProblem } from "@/engine/registry";
import type { TileRowScene } from "@/engine/types";
import { lists, numbersIn, play, row, type Seen } from "./questionSweep";

const cells = (f: TileRowScene): number[] => {
  const out: number[] = [];
  for (const t of f.tiles) out[t.slot] = Number(t.text);
  return out;
};
const at = (f: TileRowScene, name: string): number | undefined =>
  f.pointers.find((p) => p.name === name)?.index;
const zone = (f: TileRowScene, label: string): number[] => {
  const z = f.zones?.find((x) => x.label === label);
  return z ? cells(f).slice(z.from, z.to + 1) : [];
};
const slotsIn = (f: TileRowScene, state: string): number[] =>
  Object.entries(f.states)
    .filter(([, s]) => s === state)
    .map(([i]) => Number(i));

/** One tile per slot, coloured as its slot, and nothing jumps unless the step says so. */
function common({ f, bad }: Seen<TileRowScene>): void {
  if (
    f.tiles
      .map((t) => t.slot)
      .sort((a, z) => a - z)
      .join() !== [...Array(f.size).keys()].join()
  )
    bad("slots");
  if (new Set(f.tiles.map((t) => t.id)).size !== f.tiles.length) bad("two tiles share an id");
  for (const t of f.tiles) if (t.state !== f.states[t.slot]) bad(`tile ${t.id} colour`);
}

describe("move zeroes", () => {
  it("copies every kept value in order and says so", () => {
    const failures: string[] = [];
    for (const nums of [...lists(1, 300, [1, 10], [-2, 3]), ...lists(2, 80, [1, 10], [-99, 99])]) {
      const kept = nums.filter((x) => x !== 0);
      const want = [...kept, ...nums.filter((x) => x === 0)];
      let read = 0;
      const { out } = play<TileRowScene>("move-zeroes", { nums: nums.join() }, row(want), (s) => {
        common(s);
        const { f, bad, nums: said, say } = s;
        const now = cells(f);
        if (f.stage === "skip" || f.stage === "copy") {
          read += 1;
          const i = read - 1;
          const before = nums.slice(0, i).filter((x) => x !== 0).length;
          const isZero = nums[i] === 0;
          const front = before + (isZero ? 0 : 1);
          if (isZero !== (f.stage === "skip")) bad("wrong branch");
          if (at(f, "read") !== i || at(f, "write") !== before) bad("pointers");
          if (zone(f, "kept").join() !== kept.slice(0, front).join()) bad("kept zone");
          if (f.readout.join() !== `kept ${front},zeros ${i + 1 - front}`) bad("readout");
          if (slotsIn(f, "excluded").some((k) => k < front || k > i)) bad("free slots");
          for (let k = front; k <= i; k += 1)
            if (f.states[k] !== (isZero && k === i ? "frontier" : "excluded")) bad(`slot ${k}`);
          for (let k = i + 1; k < nums.length; k += 1)
            if (now[k] !== nums[k] || f.states[k] !== "idle") bad(`unread slot ${k}`);
          const tile = f.tiles.find((t) => t.slot === before)!;
          if (!isZero) {
            const moved = i !== before;
            if (f.states[before] !== "active") bad("written slot colour");
            if ((tile.from ?? before) !== i) bad("copy comes from the wrong slot");
            const expected = moved ? [nums[i], 0, i, before] : [nums[i], 0, before];
            if (said.join() !== expected.join()) bad("sentence");
          } else if (said.join() !== [0, i, before].join()) bad("sentence");
        }
        if (f.stage === "fill") {
          if (now.join() !== want.join()) bad("row");
          if (slotsIn(f, "active").length !== nums.length - kept.length) bad("filled slots");
          if (said.join() !== [0, nums.length - kept.length].join()) bad("sentence");
          if (nums.length - kept.length === 1 ? !say.endsWith("1 slot.") : !say.endsWith("slots."))
            bad("plural");
        }
        if (f.stage === "done" && !say.includes(row(want))) bad("sentence");
      });
      if (read !== nums.length) out.push(`${row(nums)}: read ${read} values`);
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("remove duplicates", () => {
  it("keeps one of each and compares with the last kept value", () => {
    const failures: string[] = [];
    const rows = [...lists(3, 300, [1, 10], [-3, 3]), ...lists(4, 80, [1, 10], [-99, 99])];
    for (const nums of rows.map((v) => v.sort((a, z) => a - z))) {
      const unique = [...new Set(nums)];
      let i = 0;
      const { out } = play<TileRowScene>(
        "remove-duplicates-from-sorted-array",
        { nums: nums.join() },
        `k = ${unique.length}`,
        (s) => {
          common(s);
          const { f, bad, nums: said, say } = s;
          if (f.stage === "skip" || f.stage === "copy") i += 1;
          const k = new Set(nums.slice(0, i + 1)).size;
          if (zone(f, "unique").join() !== unique.slice(0, k).join()) bad("unique zone");
          if (f.readout[0] !== `k = ${k}`) bad("readout");
          if (
            cells(f)
              .slice(i + 1)
              .join() !== nums.slice(i + 1).join()
          )
            bad("unread values");
          if (f.stage === "done") {
            if (slotsIn(f, "found").length !== k) bad("answer colour");
            if (!say.includes(`k = ${k}`) || !say.includes(row(unique))) bad("sentence");
            return;
          }
          if (slotsIn(f, "frontier").join() !== String(k - 1)) bad("last kept colour");
          if (slotsIn(f, "visited").length !== k - 1) bad("kept colour");
          if (f.stage === "setup") return;
          const same = nums[i] === nums[i - 1];
          if (same !== (f.stage === "skip")) bad("wrong branch");
          if (at(f, "i") !== i) bad("i");
          if (at(f, "k") !== (same ? (k < nums.length ? k : undefined) : k - 1)) bad("k");
          for (let c = k; c <= i; c += 1)
            if (f.states[c] !== (same && c === i ? "active" : "excluded")) bad(`slot ${c}`);
          for (let c = i + 1; c < nums.length; c += 1)
            if (f.states[c] !== "idle") bad(`unread slot ${c}`);
          const tile = f.tiles.find((t) => t.slot === k - 1)!;
          if (!same && (tile.from ?? k - 1) !== i) bad("copy comes from the wrong slot");
          const want = same
            ? [i, nums[i]]
            : i === k - 1
              ? [nums[i], nums[i - 1], i]
              : [nums[i], nums[i - 1], i, k - 1];
          if (said.join() !== want.join()) bad("sentence");
        },
      );
      if (i !== nums.length - 1) out.push(`${row(nums)}: read ${i}`);
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("sort colors", () => {
  it("keeps the fences true after every step", () => {
    const failures: string[] = [];
    const colour = ["active", "frontier", "visited"];
    for (const nums of lists(5, 400, [1, 10], [0, 2])) {
      const n = nums.length;
      const want = [...nums].sort();
      let unknown = n;
      const { out } = play<TileRowScene>("sort-colors", { nums: nums.join() }, row(want), (s) => {
        common(s);
        const { f, prev, bad, say, nums: said } = s;
        const now = cells(f);
        if ([...now].sort().join() !== want.join()) bad("values lost");
        now.forEach((v, i) => {
          if (f.states[i] !== colour[v]) bad(`slot ${i} colour`);
        });
        f.tiles.forEach((t) => {
          if (Number(t.text) !== nums[Number(t.id.slice(1))]) bad("tile changed its value");
        });
        // the zones say what is known: check them against the values themselves
        const parts = ["0s", "1s", "?", "2s"].map((z) => zone(f, z));
        if (parts.flat().length !== n) bad("zones do not cover the row");
        if (parts[0]!.some((v) => v !== 0) || parts[1]!.some((v) => v !== 1)) bad("low side");
        if (parts[3]!.some((v) => v !== 2)) bad("high side");
        if (f.readout[0] !== `unsorted ${parts[2]!.length}`) bad("readout");
        if (f.stage !== "done") {
          const mid = parts[0]!.length + parts[1]!.length;
          const spots = { low: parts[0]!.length, mid, high: mid + parts[2]!.length - 1 };
          for (const [name, i] of Object.entries(spots))
            if (at(f, name) !== (i >= 0 && i < n ? i : undefined)) bad(`${name} pointer`);
          if (f.stage === "look") {
            if (said.join() !== [mid, now[mid]].join()) bad("sentence");
            if (parts[2]!.length !== unknown) bad("looked twice");
          }
          if (f.stage === "swap" || f.stage === "stay") {
            if (parts[2]!.length !== unknown - 1) bad("no progress");
            unknown = parts[2]!.length;
            const old = cells(prev!);
            const moved = old.flatMap((_, i) =>
              f.tiles.find((t) => t.slot === i)!.id !== prev!.tiles.find((t) => t.slot === i)!.id
                ? [i]
                : [],
            );
            if (f.stage === "stay" && moved.length > 0) bad("a tile moved");
            if (f.stage === "swap") {
              const from = at(prev!, "mid")!;
              const to = moved.find((x) => x !== from)!;
              if (moved.length !== 2 || !moved.includes(from)) bad("not one swap with mid");
              if (said.join() !== [old[from], from, old[to], to].join()) bad("sentence");
              if (!say.includes(at(f, "mid") === from ? "mid stays" : "low and mid both"))
                bad("mid");
            }
          }
        }
      });
      if (unknown !== 0) out.push(`${row(nums)}: ${unknown} left`);
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("three sum", () => {
  it("finds exactly the different triples, and every ruled out value is really out", () => {
    const failures: string[] = [];
    const inputs = [...lists(6, 400, [3, 8], [-4, 4]), ...lists(7, 150, [3, 8], [-20, 20])];
    for (const nums of inputs) {
      const v = [...nums].sort((a, z) => a - z);
      const n = v.length;
      const truth = new Set<string>();
      for (let a = 0; a < n; a += 1)
        for (let b = a + 1; b < n; b += 1)
          for (let c = b + 1; c < n; c += 1)
            if (v[a]! + v[b]! + v[c]! === 0) truth.add(row([v[a]!, v[b]!, v[c]!]));
      const want = [...truth];
      const { out, run } = play<TileRowScene>(
        "three-sum",
        { nums: nums.join() },
        `[${want.join(", ")}]`,
        (s) => {
          common(s);
          const { f, prev, bad, say, detail, nums: said } = s;
          if (prev?.stage === "hit") {
            // the listing steps over every copy of the two values it just used
            const [pl, ph] = [at(prev, "lo")!, at(prev, "hi")!];
            const same = at(f, "i") === at(prev, "i") && f.stage !== "done";
            if (same && (v[at(f, "lo")!] === v[pl] || v[at(f, "hi")!] === v[ph]))
              bad("stopped on a repeat");
          }
          if (cells(f).join() !== (f.stage === "setup" ? nums : v).join()) bad("row");
          if (f.finds!.capacity !== Math.max(1, truth.size)) bad("room for the triples");
          const i = at(f, "i");
          const lo = at(f, "lo");
          const hi = at(f, "hi");
          if (f.stage === "skip" && (i === undefined || v[i] !== v[i - 1] || said[0] !== v[i]))
            bad("skipped a new value");
          if (f.stage === "anchor") {
            if (i! > 0 && v[i!] === v[i! - 1]) bad("used a value twice");
            if (lo !== i! + 1 || hi !== n - 1) bad("pointers");
            if (said.join() !== [v[i!], 0 - v[i!]!].join()) bad("sentence");
          }
          if (f.stage === "sum" || f.stage === "hit") {
            const three = [v[i!]!, v[lo!]!, v[hi!]!];
            const sum = three[0]! + three[1]! + three[2]!;
            if (!(i! < lo! && lo! < hi!)) bad("pointer order");
            if (f.link!.slots.join() !== [i, lo, hi].join()) bad("link");
            if (numbersIn(f.link!.label).join() !== [...three, sum].join()) bad("link label");
            if (f.readout[1] !== `pair ${three[1]! + three[2]!}`) bad("pair");
            if ((sum === 0) !== (f.stage === "hit")) bad("wrong branch");
            if (sum === 0 && !say.includes(three.join(", "))) bad("sentence");
            if (sum !== 0) {
              if (said[0] !== sum || say.includes("lo moves") !== sum < 0) bad("direction");
              // the reason given must hold: the best partner left is still not enough
              const [limit, out1] = numbersIn(detail);
              if (limit !== (sum < 0 ? v[hi!] : v[lo!]) || out1 !== (sum < 0 ? v[lo!] : v[hi!]))
                bad("reason");
            }
            const saved = f.finds!.items.map((t) => row(t.split(",")));
            for (const t of saved) if (!truth.has(t)) bad(`false triple ${t}`);
            // values outside lo..hi must have no unsaved partner for this i
            for (const k of slotsIn(f, "excluded"))
              for (let m = i! + 1; m < n; m += 1)
                if (m !== k && v[i!]! + v[k]! + v[m]! === 0) {
                  const t = row([v[i!]!, v[k]!, v[m]!].sort((a, z) => a - z));
                  if (!saved.includes(t)) bad(`ruled out ${v[k]} but ${t} is missing`);
                }
            const colour = f.stage === "hit" ? "found" : "frontier";
            if (f.states[lo!] !== colour || f.states[hi!] !== colour) bad("pair colour");
            if (f.states[i!] !== (f.stage === "hit" ? "found" : "active")) bad("anchor colour");
          } else if (f.link) bad("stale link");
          if (f.stage === "done") {
            const shown = f.finds!.items.map((t) => (t === "none" ? t : row(t.split(","))));
            if (shown.join() !== (want.length === 0 ? "none" : want.join())) bad("answer list");
          }
        },
      );
      const anchors = run!.steps.filter((x) => x.phase === "anchor" || x.phase === "skip").length;
      if (anchors !== n - 2) out.push(`${row(nums)}: ${anchors} first values`);
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("row inputs", () => {
  it.each([
    ["move-zeroes", ["", "1,2,3,4,5,6,7,8,9,10,11", "100", "1.5"]],
    ["remove-duplicates-from-sorted-array", ["", "2,1", "1,2,3,4,5,6,7,8,9,10,11", "-100"]],
    ["sort-colors", ["", "3", "-1", "0,1,2,0,1,2,0,1,2,0,1"]],
    ["three-sum", ["", "1,2", "1,2,3,4,5,6,7,8,9", "1,2,21"]],
  ])("%s refuses what it cannot draw", (slug, raws) => {
    for (const nums of raws) expect(getModuleForProblem(slug)!.validate({ nums }).ok).toBe(false);
  });
  it("reads -0 as 0", () => {
    const v = getModuleForProblem("move-zeroes")!.validate({ nums: "-0, 1" });
    expect(v.ok && getModuleForProblem("move-zeroes")!.run(v.parsed).result).toBe("[1, 0]");
  });
});
