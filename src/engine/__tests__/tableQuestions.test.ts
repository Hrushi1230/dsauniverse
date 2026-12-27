import { describe, expect, it } from "vitest";
import { getModuleForProblem } from "@/engine/registry";
import type { DpGridScene } from "@/engine/types";

type Cell = { r: number; c: number };
function sweep(
  slug: string,
  raw: Record<string, string>,
  want: string,
  /** the true value of a cell, worked out without a table */
  truth: (r: number, c: number) => number,
  each: (f: DpGridScene, text: string, bad: (what: string) => void, detail: string) => void,
): string[] {
  const out: string[] = [];
  const tag = JSON.stringify(raw);
  const mod = getModuleForProblem(slug)!;
  const v = mod.validate(raw);
  if (!v.ok) return [`${tag}: refused, ${v.error}`];
  const run = mod.run(v.parsed);
  if (run.result !== want) out.push(`${tag}: ${run.result}, expected ${want}`);
  let filled = -1;
  for (const st of run.steps) {
    const f = st.frame as DpGridScene;
    const cols = f.colLabels.length;
    const bad = (what: string): void =>
      void out.push(`${tag} step ${st.i + 1} (${f.stage}): ${what} | ${st.narration}`);
    if (st.phase !== f.stage) bad("phase is not the stage");
    if (f.values.length !== cols * f.rowLabels.length) bad("table size");
    f.values.forEach((x, i) => {
      if (x !== null && x !== truth(Math.floor(i / cols), i % cols)) bad(`cell ${i} holds ${x}`);
      if ((x === null) !== (f.states[i] === "idle")) bad(`cell ${i} colour`);
    });
    const longest = Math.max(
      ...run.steps.flatMap((s) =>
        (s.frame as DpGridScene).values.map((x) => String(x ?? 0).length),
      ),
    );
    if (f.digits !== longest) bad("digits");
    const count = f.values.filter((x) => x !== null).length;
    if (count < filled) bad("a cell was emptied");
    filled = count;
    if (f.current) {
      const { r, c } = f.current;
      if (f.states[r * cols + c] !== "active") bad("current colour");
      for (const s of f.sources) {
        if (f.values[s.r * cols + s.c] === null) bad("reads an empty cell");
        if (s.r > r || s.c > c || r - s.r > 1 || c - s.c > 1) bad("source is not a neighbour");
        if (f.states[s.r * cols + s.c] !== "frontier") bad("source colour");
      }
    }
    each(f, st.narration, bad, st.detail ?? "");
  }
  if (filled !== (run.steps[0]!.frame as DpGridScene).values.length) out.push(`${tag}: unfinished`);
  return out;
}
const nums = (s: string): number[] => (s.match(/\d+/g) ?? []).map(Number);

describe("unique paths", () => {
  // count routes by walking them, not by adding cells
  const walk = (r: number, c: number): number =>
    r < 0 || c < 0 ? 0 : r === 0 && c === 0 ? 1 : walk(r - 1, c) + walk(r, c - 1);
  const choose = (n: number, k: number): number => (k === 0 ? 1 : (choose(n - 1, k - 1) * n) / k);
  it("every square holds the number of routes to it", () => {
    expect(walk(5, 6)).toBe(choose(11, 5));
    const failures: string[] = [];
    for (let m = 1; m <= 7; m += 1)
      for (let n = 1; n <= 7; n += 1)
        failures.push(
          ...sweep(
            "unique-paths",
            { m: String(m), n: String(n) },
            `Paths = ${choose(m + n - 2, m - 1)}`,
            (r, c) => choose(r + c, r),
            (f, say, bad) => {
              if (f.stage === "fill") {
                const { r, c } = f.current!;
                const up = choose(r + c - 1, r - 1);
                const left = choose(r + c - 1, r);
                if (nums(say).join() !== [r, c, up, left, up + left].join()) bad("sentence");
                if (f.readout[0] !== `${up} + ${left} = ${up + left}`) bad("sum");
                if (
                  f.sources.map((s) => `${s.r},${s.c}`).join(" ") !== `${r - 1},${c} ${r},${c - 1}`
                )
                  bad("sources");
              }
              if (f.stage === "done" && f.states[f.values.length - 1] !== "found") bad("answer");
            },
          ),
        );
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}
function words(seed: number, min: number): Array<[string, string]> {
  const rand = rng(seed);
  const word = (max: number, letters: string): string =>
    Array.from(
      { length: min + Math.floor(rand() * (max - min + 1)) },
      () => letters[Math.floor(rand() * letters.length)],
    ).join("");
  return Array.from({ length: 260 }, (_, i) => {
    const letters = i % 3 === 0 ? "ab" : i % 3 === 1 ? "abcd" : "abcdefgh";
    return [word(6, letters), word(8, letters)];
  });
}
const step = (a: Cell, z: Cell): string => `${z.r - a.r}${z.c - a.c}`;

describe("longest common subsequence", () => {
  const isSub = (s: string, t: string): boolean => {
    let i = 0;
    for (const ch of t) if (ch === s[i]) i += 1;
    return i === s.length;
  };
  /** tries every subset of the first text's letters */
  const brute = (a: string, z: string): number => {
    let best = 0;
    for (let mask = 0; mask < 1 << a.length; mask += 1) {
      const s = [...a].filter((_, i) => mask & (1 << i)).join("");
      if (s.length > best && isSub(s, z)) best = s.length;
    }
    return best;
  };
  it("every cell is the best for its two prefixes and the arrows spell a real answer", () => {
    const failures = words(3, 1).flatMap(([a, z]) => {
      const memo = new Map<string, number>();
      const truth = (r: number, c: number): number => {
        const key = `${r},${c}`;
        if (!memo.has(key)) memo.set(key, brute(a.slice(0, r), z.slice(0, c)));
        return memo.get(key)!;
      };
      const best = truth(a.length, z.length);
      return sweep(
        "longest-common-subsequence",
        { text1: a, text2: z },
        `LCS length = ${best}`,
        truth,
        (f, say, bad) => {
          if (f.current) {
            const { r, c } = f.current;
            const same = a[r - 1] === z[c - 1];
            if ((f.stage === "match") !== same) bad("match claim");
            const from = f.sources.map((s) => step(s, f.current!)).join(" ");
            if (from !== (same ? "11" : "10 01")) bad("arrows");
            for (const s of f.sources)
              if (s.chosen !== (truth(s.r, s.c) + (same ? 1 : 0) === truth(r, c)))
                bad("thick arrow");
            const said = nums(say);
            if (said[said.length - 1] !== truth(r, c) && !say.includes(`${truth(r, c)} from`))
              bad("value in the sentence");
            if (/from above/.test(say) && truth(r - 1, c) <= truth(r, c - 1)) bad("not from above");
            if (/from the left/.test(say) && truth(r - 1, c) >= truth(r, c - 1))
              bad("not from left");
          }
          if (f.stage === "done") {
            const letters = f.trail
              .slice(1)
              .flatMap((p, i) => (step(f.trail[i]!, p) === "11" ? [[a[p.r - 1], z[p.c - 1]]] : []));
            if (letters.some(([x, y]) => x !== y)) bad("diagonal without a match");
            const word = letters.map(([x]) => x).join("");
            if (word.length !== best || !isSub(word, a) || !isSub(word, z)) bad(`spells ${word}`);
            if (best > 0 && !say.includes(`"${word}"`)) bad("word in the sentence");
            if (f.trail.slice(1).some((p, i) => !["11", "10", "01"].includes(step(f.trail[i]!, p))))
              bad("trail jumps");
          }
        },
      );
    });
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("edit distance", () => {
  /** fewest edits = letters outside the best alignment, tried with a growing budget */
  const within = (a: string, z: string, k: number): boolean => {
    if (Math.abs(a.length - z.length) > k) return false;
    if (a === "" || z === "") return true;
    if (a[0] === z[0]) return within(a.slice(1), z.slice(1), k);
    return (
      k > 0 &&
      (within(a.slice(1), z, k - 1) ||
        within(a, z.slice(1), k - 1) ||
        within(a.slice(1), z.slice(1), k - 1))
    );
  };
  const brute = (a: string, z: string): number => {
    let k = 0;
    while (!within(a, z, k)) k += 1;
    return k;
  };
  it("every cell is the true distance and the arrows really turn one word into the other", () => {
    const failures = [...words(4, 0), ["", ""] as [string, string]].flatMap(([a, z]) => {
      const memo = new Map<string, number>();
      const truth = (r: number, c: number): number => {
        const key = `${r},${c}`;
        if (!memo.has(key)) memo.set(key, brute(a.slice(0, r), z.slice(0, c)));
        return memo.get(key)!;
      };
      const best = truth(a.length, z.length);
      return sweep(
        "edit-distance",
        { word1: a, word2: z },
        `Edit distance = ${best}`,
        truth,
        (f, say, bad, detail) => {
          if (f.current) {
            const { r, c } = f.current;
            const same = a[r - 1] === z[c - 1];
            if ((f.stage === "match") !== same) bad("match claim");
            const from = f.sources.map((s) => step(s, f.current!)).join(" ");
            if (from !== (same ? "11" : "11 10 01")) bad("arrows");
            const names: Record<string, string> = {
              "11": "replace",
              "10": "delete",
              "01": "insert",
            };
            for (const s of f.sources) {
              const wins = truth(s.r, s.c) + (same ? 0 : 1) === truth(r, c);
              if (s.chosen !== wins) bad("thick arrow");
              if (!same && say.includes(names[step(s, f.current)]!) !== wins) bad("named edit");
            }
          }
          if (f.stage === "done") {
            // carry out the drawn route
            let word = "";
            let cost = 0;
            const said: string[] = [];
            f.trail.slice(1).forEach((p, i) => {
              const way = step(f.trail[i]!, p);
              const edited = way !== "11" || a[p.r - 1] !== z[p.c - 1];
              if (edited) cost += 1;
              if (way === "10") said.push(`delete ${a[p.r - 1]}`);
              else if (way === "01") said.push(`insert ${z[p.c - 1]}`);
              else if (edited) said.push(`replace ${a[p.r - 1]} with ${z[p.c - 1]}`);
              if (way === "11") word += edited ? z[p.c - 1] : a[p.r - 1];
              else if (way === "01") word += z[p.c - 1];
              else if (way !== "10") bad("trail jumps");
              const lit = f.states[p.r * f.colLabels.length + p.c] === "found";
              if (lit !== (edited || i === f.trail.length - 2)) bad("edit colour");
            });
            if (word !== z || cost !== best) bad(`route makes ${word} in ${cost}`);
            if (cost > 0 && !detail.includes(`: ${said.join(", ")}.`)) bad("listed edits");
            if (f.trail[0]!.r + f.trail[0]!.c !== 0) bad("route does not start at the corner");
          }
        },
      );
    });
    expect(failures.slice(0, 5)).toEqual([]);
  });
});
