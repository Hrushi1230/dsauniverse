import { describe, expect, it } from "vitest";
import { getModuleForProblem } from "@/engine/registry";
import type { AlgorithmRun, CellState, StripScene } from "@/engine/types";

function runOn(slug: string, raw: Record<string, string>): AlgorithmRun {
  const mod = getModuleForProblem(slug)!;
  const v = mod.validate(raw);
  if (!v.ok) throw new Error(`${slug} ${JSON.stringify(raw)}: ${v.error}`);
  return mod.run(v.parsed);
}
const frames = (run: AlgorithmRun) => run.steps.map((s) => ({ ...s, f: s.frame as StripScene }));

/** Every string over `letters` with length `from`..`to`. */
function* words(letters: string, from: number, to: number): Generator<string> {
  for (let n = from; n <= to; n += 1) {
    const total = letters.length ** n;
    for (let code = 0; code < total; code += 1) {
      let c = code;
      let w = "";
      for (let i = 0; i < n; i += 1) {
        w += letters[c % letters.length];
        c = Math.floor(c / letters.length);
      }
      yield w;
    }
  }
}
const idx = (f: StripScene, name: string): number | undefined =>
  f.pointers.find((p) => p.name === name)?.index;
const noRepeat = (s: string): boolean => new Set(s).size === s.length;
const at = (f: StripScene, state: CellState): number[] =>
  Object.keys(f.states)
    .map(Number)
    .filter((i) => f.states[i] === state);

describe("longest substring without repeating characters", () => {
  function brute(s: string): number {
    let best = 0;
    for (let i = 0; i < s.length; i += 1)
      for (let j = i + 1; j <= s.length; j += 1)
        if (noRepeat(s.slice(i, j))) best = Math.max(best, j - i);
    return best;
  }

  function problemsIn(s: string): string[] {
    const out: string[] = [];
    const run = runOn("longest-substring-without-repeating-characters", { s });
    if (run.result !== `Longest length = ${brute(s)}`) out.push(`"${s}": ${run.result}`);
    let lastLeft = 0;
    for (const { f, narration, i } of frames(run)) {
      const bad = (what: string): void => void out.push(`"${s}" step ${i + 1}: ${what}`);
      const inside = f.lens ? s.slice(f.lens.from, f.lens.to + 1) : "";
      if (!noRepeat(inside)) bad(`window "${inside}" has a repeat`);
      if (f.stage !== "done") {
        if (f.tray!.items.map((t) => t.text).join("") !== inside) bad("set is not the window");
        if (f.readout[0]!.text !== `window ${inside.length}`) bad("window length");
      }
      const best = f.best ? f.best.to - f.best.from + 1 : 0;
      if (!f.readout.some((r) => r.mark === "best" && r.text === `best ${best}`)) bad("best");
      if (f.best && !noRepeat(s.slice(f.best.from, f.best.to + 1))) bad("best has a repeat");
      const right = idx(f, "right");
      const left = idx(f, "left");
      if (left !== undefined) {
        if (left < lastLeft) bad("left moved back");
        lastLeft = left;
      }
      if (f.stage === "repeat") {
        const arc = f.arcs[0]!;
        if (arc.to !== right || s[arc.from] !== s[arc.to]) bad("arc does not join equal letters");
        if (arc.from < left! || arc.from >= right!) bad("repeat is outside the window");
        if (!narration.includes(`index ${arc.to} `) || !narration.includes(`index ${arc.from},`))
          bad(narration);
      }
      if (f.stage === "drop") {
        const still = s.slice(left, right).includes(s[right!]!);
        if (still !== f.arcs.length > 0) bad("clash shown wrongly");
        if (still === narration.includes("gone")) bad(narration);
      }
      if (f.stage === "grow" && inside.at(-1) !== s[right!]) bad("letter was not added");
      if (f.stage === "record") {
        const before = brute(s.slice(0, right!));
        if (best <= before) bad("a tie was recorded as a new best");
        const claim = before === 0 ? `Length ${best} is the first` : `beats the best of ${before},`;
        if (!narration.includes(claim)) bad(narration);
      }
      if (f.stage === "record" || f.stage === "done")
        if (best !== brute(s.slice(0, (right ?? s.length) + 1))) bad("best is not best so far");
      if (f.stage === "done" && best > 0) {
        const text = s.slice(f.best!.from, f.best!.to + 1);
        if (!narration.includes(`"${text}", length ${best}`)) bad(narration);
        if (at(f, "found").length !== best) bad("found cells");
      }
      for (let k = 0; k < s.length && f.stage !== "done"; k += 1) {
        const st = f.states[k];
        if (k < left! !== (st === "visited")) bad(`cell ${k} is ${st}`);
        const within = f.lens !== null && k >= f.lens.from && k <= f.lens.to;
        if ((st === "active") !== (within && !f.arcs.some((a) => a.from === k)))
          bad(`cell ${k} is ${st}`);
      }
    }
    return out;
  }

  it("matches brute force on every text over 3 letters up to length 8, frame by frame", () => {
    const failures: string[] = [];
    let runs = 0;
    for (const s of words("ab ", 0, 7)) {
      failures.push(...problemsIn(s));
      runs += 1;
    }
    for (const s of words("abcd", 6, 6)) failures.push(...problemsIn(s));
    expect(failures.slice(0, 5)).toEqual([]);
    expect(runs).toBe((3 ** 8 - 1) / 2);
  }, 60_000);

  it("matches it on 12-letter texts", () => {
    let seed = 3;
    const next = (): number => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const failures: string[] = [];
    for (let t = 0; t < 600; t += 1)
      failures.push(
        ...problemsIn(
          Array.from({ length: 12 }, () => "abcdefg!"[Math.floor(next() * 8)]).join(""),
        ),
      );
    expect(failures.slice(0, 5)).toEqual([]);
  }, 60_000);
});

describe("two sum on a sorted list", () => {
  function problemsIn(numbers: number[], target: number): string[] {
    const out: string[] = [];
    const pairs: string[] = [];
    numbers.forEach((a, i) =>
      numbers.forEach((c, j) => {
        if (i < j && a + c === target) pairs.push(`Positions [${i + 1}, ${j + 1}]`);
      }),
    );
    const run = runOn("two-sum", { numbers: numbers.join(","), target: String(target) });
    if (!pairs.includes(run.result)) out.push(`[${numbers}] ${target}: ${run.result}`);
    for (const { f, narration, i } of frames(run)) {
      const bad = (what: string): void =>
        void out.push(`[${numbers}] ${target} step ${i + 1}: ${what} | ${narration}`);
      const lo = idx(f, "lo")!;
      const hi = idx(f, "hi")!;
      const sum = numbers[lo]! + numbers[hi]!;
      if (lo >= hi) bad("pointers crossed");
      // whatever has been ruled out can never be part of an answer
      const alive = numbers.slice(lo, hi + 1);
      if (!alive.some((v, k) => alive.indexOf(target - v, k + 1) !== -1)) bad("answer was lost");
      if (at(f, "excluded").length !== numbers.length - alive.length) bad("ruled-out colours");
      if (f.stage === "sum") {
        if (!f.bridge!.label.endsWith(`= ${sum}`)) bad("bridge sum");
        if (!narration.startsWith(f.bridge!.label)) bad("sentence and bridge differ");
        const word = sum === target ? "exactly" : sum < target ? "below" : "above";
        if (!narration.includes(word)) bad("wrong verdict");
        const sign = sum === target ? "=" : sum < target ? "<" : ">";
        if (f.readout[0]!.text !== `${sum} ${sign} target ${target}`) bad("readout");
      }
      if (f.stage === "move") {
        const moved = narration.includes("must grow") ? numbers[lo] : numbers[hi];
        if (!narration.endsWith(`to ${moved}.`)) bad("wrong new value");
      }
    }
    return out;
  }

  it("finds a real pair and never drops it, on every sorted list from -2..3 up to 6 numbers", () => {
    const failures: string[] = [];
    let runs = 0;
    const walk = (v: number[]): void => {
      if (v.length >= 2) {
        const sums = new Set(v.flatMap((a, i) => v.slice(i + 1).map((c) => a + c)));
        for (const t of sums) {
          failures.push(...problemsIn(v, t));
          runs += 1;
        }
      }
      if (v.length < 6) for (let x = v.at(-1) ?? -2; x <= 3; x += 1) walk([...v, x]);
    };
    walk([]);
    expect(failures.slice(0, 5)).toEqual([]);
    expect(runs).toBeGreaterThan(3000);
  }, 60_000);

  it("explains bad input", () => {
    const mod = getModuleForProblem("two-sum")!;
    const check = (numbers: string, target: string) => mod.validate({ numbers, target }).ok;
    expect(check("3, 1", "4")).toBe(false);
    expect(check("1, 2", "9")).toBe(false);
    expect(check("4", "8")).toBe(false);
    expect(check("1, 2.5", "3")).toBe(false);
    expect(check("1, 2", "")).toBe(false);
    expect(check("1,2,3,4,5,6,7,8,9,10,11", "3")).toBe(false);
  });
});

describe("valid palindrome", () => {
  function problemsIn(s: string): string[] {
    const out: string[] = [];
    const clean = [...s].filter((c) => /[a-z0-9]/i.test(c)).map((c) => c.toLowerCase());
    const want = clean.join("") === [...clean].reverse().join("");
    const run = runOn("valid-palindrome", { s });
    if (run.result !== String(want)) out.push(`"${s}": ${run.result}`);
    for (const { f, narration, i } of frames(run)) {
      const bad = (what: string): void =>
        void out.push(`"${s}" step ${i + 1}: ${what} | ${narration}`);
      for (const a of f.arcs) {
        const same = s[a.from]!.toLowerCase() === s[a.to]!.toLowerCase();
        if (same !== (a.tone !== "clash")) bad(`arc ${a.from}-${a.to} is ${a.tone}`);
        // both ends sit at mirrored places once skipped characters are ignored
        const before = [...s.slice(0, a.from)].filter((c) => /[a-z0-9]/i.test(c)).length;
        const after = [...s.slice(a.to + 1)].filter((c) => /[a-z0-9]/i.test(c)).length;
        if (before !== after) bad("arc does not join mirrored letters");
      }
      for (const k of at(f, "excluded")) if (/[a-z0-9]/i.test(s[k]!)) bad("skipped a real letter");
      const pairs = f.arcs.filter((a) => a.tone === "match").length;
      if (f.readout[0]!.text !== `matched pairs ${pairs}`) bad("pair count");
      if (f.stage === "match" || f.stage === "differ") {
        const [l, r] = [idx(f, "l")!, idx(f, "r")!];
        if (!narration.includes(`"${s[l]}" at index ${l} and "${s[r]}" at index ${r}`))
          bad("names");
        if (narration.includes("capitals") !== (s[l] !== s[r] && f.stage === "match")) bad("case");
      }
      if (f.stage === "done" && !narration.toLowerCase().includes(want ? "true" : "false"))
        bad("verdict");
    }
    return out;
  }

  it("matches a clean-and-reverse check on every text over a, A, b and comma up to 7 characters", () => {
    const failures: string[] = [];
    let runs = 0;
    for (const s of words("aAb,", 1, 6)) {
      failures.push(...problemsIn(s));
      runs += 1;
    }
    for (const s of words("a ,", 7, 7)) failures.push(...problemsIn(s));
    for (const s of ["Step on no pets", "No 'x' in Nixon", "race a car", "0P", "1a1", " "])
      failures.push(...problemsIn(s));
    expect(failures.slice(0, 5)).toEqual([]);
    expect(runs).toBe((4 ** 7 - 4) / 3);
  }, 60_000);
});

describe("valid parentheses", () => {
  /** Oracle that uses no stack: delete touching pairs until nothing changes. */
  function valid(s: string): boolean {
    let now = s;
    for (;;) {
      const next = now.replace(/\(\)|\[\]|\{\}/g, "");
      if (next === now) return now === "";
      now = next;
    }
  }

  function problemsIn(s: string): string[] {
    const out: string[] = [];
    const run = runOn("valid-parentheses", { s });
    if (run.result !== String(valid(s))) out.push(`"${s}": ${run.result}`);
    for (const { f, narration, i } of frames(run)) {
      const bad = (what: string): void =>
        void out.push(`"${s}" step ${i + 1}: ${what} | ${narration}`);
      for (const a of f.arcs) {
        const pair = ["()", "[]", "{}"].includes(s[a.from]! + s[a.to]!);
        if (a.tone === "match" && (!pair || !valid(s.slice(a.from, a.to + 1)))) bad("false pair");
        if (a.tone === "clash" && pair) bad("clash on real partners");
      }
      const items = f.tray!.items;
      // the stack plus the closed pairs account for every bracket read so far
      const matched = f.arcs.filter((a) => a.tone === "match").length;
      if (f.readout[0]!.text !== `open ${items.length}`) bad("open count");
      if (f.readout[1]!.text !== `closed pairs ${matched}`) bad("pair count");
      if (items.some((t) => !"([{".includes(t.text) || s[t.at] !== t.text)) bad("stack content");
      if (items.some((t, k) => k > 0 && t.at <= items[k - 1]!.at)) bad("stack order");
      const now = idx(f, "now");
      if ((f.stage === "push" || f.stage === "pop") && items.length + 2 * matched !== now! + 1)
        bad("a bracket went missing");
      if (f.stage === "push" && items.at(-1)!.at !== now) bad("push did not land on top");
      if (f.stage === "check" && f.arcs.at(-1)!.from !== items.at(-1)!.at) bad("not the top");
      if (f.stage === "done" && !/(: true\.|return false\.)$/.test(narration)) bad("no verdict");
      if (f.stage === "done" && narration.endsWith("true.") !== valid(s)) bad("verdict");
    }
    return out;
  }

  it("matches a stack-free oracle on every bracket text up to 6 long", () => {
    const failures: string[] = [];
    let runs = 0;
    for (const s of words("()[]{}", 1, 5)) {
      failures.push(...problemsIn(s));
      runs += 1;
    }
    for (const s of words("()[]", 6, 7)) failures.push(...problemsIn(s));
    for (const s of ["((([[{}]])))", "((((((((((((", "()()()()()()", "{[()]}()"])
      failures.push(...problemsIn(s));
    expect(failures.slice(0, 5)).toEqual([]);
    expect(runs).toBe((6 ** 6 - 6) / 5);
  }, 90_000);
});
