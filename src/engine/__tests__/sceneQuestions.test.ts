import { describe, expect, it } from "vitest";
import { problems } from "@/data/problems";
import { resolveCodeLine } from "@/engine/builder";
import { getModuleForProblem } from "@/engine/registry";
import { legendLabel, runLegendRows } from "@/components/viz/tokens";

/** How each question's own test input becomes player input, and its answer the player's result. */
type Node = { val: number; next: Node | null };
const list = (v: number[], pos = -1): Node | null => {
  const nodes: Node[] = v.map((val) => ({ val, next: null }));
  nodes.forEach((x, i) => (x.next = nodes[i + 1] ?? (pos >= 0 ? nodes[pos]! : null)));
  return nodes[0] ?? null;
};
const values = (head: Node | null): number[] => {
  const out: number[] = [];
  for (let x = head; x; x = x.next) out.push(x.val);
  return out;
};
interface Branch {
  val: number;
  left: Branch | null;
  right: Branch | null;
}
const items = (v: unknown): string => (v as Array<number | null>).map(String).join(", ");
const tree = (v: unknown): Branch | null => {
  const spare = (v as Array<number | null>).map((val) =>
    val === null ? null : { val, left: null, right: null },
  ) as Array<Branch | null>;
  const kids = spare.slice(1);
  for (const node of spare)
    if (node) [node.left, node.right] = [kids.shift() ?? null, kids.shift() ?? null];
  return spare[0] ?? null;
};
const untree = (root: unknown): Array<number | null> => {
  const out: Array<number | null> = [];
  const queue = [root as Branch | null];
  for (const v of queue) {
    out.push(v ? v.val : null);
    if (v) queue.push(v.left, v.right);
  }
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  return out;
};
const csv = (v: unknown): string => (v as number[]).join(", ");
const show = (v: unknown): string => `[${csv(v)}]`;
type Args = unknown[];
type Op = [string, number?];
const calls = (ops: Args): Record<string, string> => ({
  ops: (ops as Op[]).map((o) => o.join(" ")).join(", "),
});
/** Runs a list of calls on an object built from a class listing. */
const drive = (made: unknown, ops: unknown): unknown[] =>
  (ops as Op[]).map(([name, ...rest]) => {
    const self = made as Record<string, (...v: unknown[]) => unknown>;
    return self[name]!(...rest) ?? null;
  });

const CASES: Record<
  string,
  {
    raw: (a: Args) => Record<string, string>;
    result: (expected: unknown) => string;
    /** arguments for the JavaScript listing, when they are not the test input itself */
    args?: (a: Args) => Args;
    read?: (out: unknown) => unknown;
    tooLong?: (a: Args) => boolean;
    /** a class question: one long test case instead of several */
    isClass?: true;
  }
> = {
  "longest-substring-without-repeating-characters": {
    raw: ([s]) => ({ s: s as string }),
    result: (e) => `Longest length = ${e}`,
  },
  "two-sum": {
    raw: ([n, t]) => ({ numbers: csv(n), target: String(t) }),
    result: (e) => `Positions ${show(e)}`,
  },
  "valid-palindrome": {
    raw: ([s]) => ({ s: s as string }),
    result: String,
    // "A man, a plan, a canal: Panama" is wider than the strip can draw
    tooLong: ([s]) => (s as string).length > 16,
  },
  "valid-parentheses": { raw: ([s]) => ({ s: s as string }), result: String },
  "trapping-rain-water": {
    raw: ([h]) => ({ height: csv(h) }),
    result: (e) => `Trapped water = ${e}`,
  },
  "reverse-linked-list": {
    raw: ([h]) => ({ head: csv(h) }),
    result: (e) => `Reversed: ${show(e)}`,
    args: ([h]) => [list(h as number[])],
    read: (o) => values(o as Node),
  },
  "middle-of-linked-list": {
    raw: ([h]) => ({ head: csv(h) }),
    result: (e) => `From the middle: ${show(e)}`,
    args: ([h]) => [list(h as number[])],
    read: (o) => values(o as Node),
  },
  "merge-two-sorted-lists": {
    raw: ([a, b]) => ({ list1: csv(a), list2: csv(b) }),
    result: (e) => `Merged: ${show(e)}`,
    args: ([a, b]) => [list(a as number[]), list(b as number[])],
    read: (o) => values(o as Node),
  },
  "linked-list-cycle": {
    raw: ([h, pos]) => ({ head: csv(h), pos: String(pos) }),
    result: String,
    args: ([h, pos]) => [list(h as number[], pos as number)],
  },
  "remove-nth-node-from-end": {
    raw: ([h, n]) => ({ head: csv(h), n: String(n) }),
    result: show,
    args: ([h, n]) => [list(h as number[]), n],
    read: (o) => values(o as Node),
  },
  "binary-tree-level-order": {
    raw: ([t]) => ({ root: items(t) }),
    result: (e) => `[${(e as number[][]).map(show).join(", ")}]`,
    args: ([t]) => [tree(t)],
  },
  "maximum-depth-of-binary-tree": {
    raw: ([t]) => ({ root: items(t) }),
    result: (e) => `Depth = ${e}`,
    args: ([t]) => [tree(t)],
  },
  "invert-binary-tree": {
    raw: ([t]) => ({ root: items(t) }),
    result: (e) => `Inverted: [${items(e)}]`,
    args: ([t]) => [tree(t)],
    read: untree,
  },
  "lowest-common-ancestor-bst": {
    raw: ([t, p, q]) => ({ root: items(t), p: String(p), q: String(q) }),
    result: (e) => `LCA = ${e}`,
    args: ([t, p, q]) => [tree(t), { val: p }, { val: q }],
    read: (o) => (o as Branch).val,
  },
  "validate-binary-search-tree": {
    raw: ([t]) => ({ root: items(t) }),
    result: String,
    args: ([t]) => [tree(t)],
  },
  // these two are handed the level-order array itself, so no `args`
  "diameter-of-binary-tree": {
    raw: ([t]) => ({ root: items(t) }),
    result: (e) => `Diameter = ${e}`,
  },
  "binary-tree-right-side-view": {
    raw: ([t]) => ({ root: items(t) }),
    result: (e) => `View: ${show(e)}`,
  },
  "unique-paths": {
    raw: ([m, n]) => ({ m: String(m), n: String(n) }),
    result: (e) => `Paths = ${e}`,
    tooLong: ([m, n]) => Math.max(m as number, n as number) > 7,
  },
  "longest-common-subsequence": {
    raw: ([a, z]) => ({ text1: a as string, text2: z as string }),
    result: (e) => `LCS length = ${e}`,
    tooLong: ([a, z]) => (a as string).length > 6 || (z as string).length > 8,
  },
  "edit-distance": {
    raw: ([a, z]) => ({ word1: a as string, word2: z as string }),
    result: (e) => `Edit distance = ${e}`,
    tooLong: ([a, z]) => (a as string).length > 6 || (z as string).length > 8,
  },
  "move-zeroes": { raw: ([n]) => ({ nums: csv(n) }), result: show },
  "remove-duplicates-from-sorted-array": {
    raw: ([n]) => ({ nums: csv(n) }),
    result: (e) => `k = ${e}`,
  },
  "sort-colors": { raw: ([n]) => ({ nums: csv(n) }), result: show },
  "three-sum": {
    raw: ([n]) => ({ nums: csv(n) }),
    result: (e) => `[${(e as number[][]).map(show).join(", ")}]`,
  },
  "min-stack": { raw: calls, result: (e) => `[${items(e)}]`, isClass: true },
  "implement-queue-using-stacks": { raw: calls, result: (e) => `[${items(e)}]`, isClass: true },
  "evaluate-reverse-polish-notation": {
    raw: ([t]) => ({ tokens: (t as string[]).join(" ") }),
    result: (e) => `Value = ${e}`,
  },
  "binary-search-classic": {
    raw: ([n, t]) => ({ nums: csv(n), target: String(t) }),
    result: (e) => `Index = ${e}`,
  },
  "linear-search-find-target": {
    raw: ([n, t]) => ({ nums: csv(n), target: String(t) }),
    result: (e) => `Index = ${e}`,
  },
  "bubble-sort-steps": { raw: ([n]) => ({ nums: csv(n) }), result: (e) => `Swaps = ${e}` },
  "insertion-sort-list": { raw: ([n]) => ({ nums: csv(n) }), result: (e) => `Sorted: ${show(e)}` },
  "course-schedule": {
    raw: ([n, p]) => ({
      n: String(n),
      pairs: (p as number[][]).map((x) => x.join("-")).join(", "),
    }),
    result: (e) => `Can finish = ${e}`,
  },
  "network-delay-time": {
    raw: ([t, n, k]) => ({
      times: (t as number[][]).map(([u, v, w]) => `${u}-${v}:${w}`).join(", "),
      n: String(n),
      k: String(k),
    }),
    result: (e) => `Time = ${e}`,
  },
  "climbing-stairs": {
    raw: ([n]) => ({ n: String(n) }),
    result: (e) => `Ways = ${e}`,
    tooLong: ([n]) => (n as number) > 10,
  },
  "house-robber": { raw: ([n]) => ({ nums: csv(n) }), result: (e) => `Most money = ${e}` },
  "coin-change": {
    raw: ([c, a]) => ({ coins: csv(c), amount: String(a) }),
    result: (e) => `Coins = ${e}`,
    tooLong: ([, a]) => (a as number) > 12,
  },
  "longest-increasing-subsequence": {
    raw: ([n]) => ({ nums: csv(n) }),
    result: (e) => `Length = ${e}`,
  },
  "number-of-connected-components": {
    raw: ([n, e]) => ({
      n: String(n),
      edges: (e as number[][]).map((x) => x.join("-")).join(", "),
    }),
    result: (e) => `Components = ${e}`,
  },
  "daily-temperatures": { raw: ([t]) => ({ temperatures: csv(t) }), result: show },
  "two-sum-hash-map": {
    raw: ([n, t]) => ({ nums: csv(n), target: String(t) }),
    result: (e) => `Indices ${show(e)}`,
  },
  "group-anagrams": {
    raw: ([w]) => ({ strs: (w as string[]).map((x) => (x === "" ? '""' : x)).join(", ") }),
    result: (e) =>
      `[${(e as string[][]).map((g) => `[${g.map((w) => `"${w}"`).join(", ")}]`).join(", ")}]`,
  },
};

describe.each(Object.entries(CASES))("%s", (slug, c) => {
  const mod = getModuleForProblem(slug)!;
  const question = problems.find((p) => p.slug === slug)!;

  it("agrees with every test case of the question", () => {
    let played = 0;
    for (const t of question.tests) {
      if (c.tooLong?.(t.input as Args)) continue;
      const v = mod.validate(c.raw(t.input as Args));
      // The generated hidden cases may be larger than a drawing can hold.
      if (!v.ok && /^h\d/.test(t.id)) continue;
      if (!v.ok) throw new Error(`${JSON.stringify(t.input)}: ${v.error}`);
      expect(mod.run(v.parsed).result, JSON.stringify(t.input)).toBe(c.result(t.expected));
      played += 1;
    }
    expect(played).toBeGreaterThanOrEqual(c.isClass ? 1 : 2);
  });

  it("its JavaScript listing really solves the question", () => {
    const v = mod.validate(mod.presets[0]!.values);
    if (!v.ok) throw new Error(v.error);
    const code = mod.run(v.parsed).codeByLang.js.join("\n");
    const name = /(?:function|class) (\w+)/.exec(code)![1]!;
    const solve = new Function(`${code}; return ${name};`)() as (...a: Args) => unknown;
    for (const t of question.tests) {
      const input = structuredClone(t.input) as Args;
      const out = c.isClass
        ? drive(Reflect.construct(solve, []), input)
        : solve(...(c.args ? c.args(input) : input));
      expect(c.read ? c.read(out) : out, JSON.stringify(input)).toEqual(t.expected);
    }
  });

  it("runs every preset with a true legend, real code lines and sentences that end", () => {
    for (const preset of mod.presets) {
      const v = mod.validate(preset.values);
      if (!v.ok) throw new Error(`${preset.label}: ${v.error}`);
      const run = mod.run(v.parsed);
      expect(run.truncated).toBe(false);
      for (const row of runLegendRows(
        run.steps.map((s) => s.frame),
        slug,
      ))
        // its own wording, not the generic fallback ("Ruled out" is right for both)
        if (row.label !== "Ruled out")
          expect(row.label).not.toBe(legendLabel("no-such-slug", row.state));
      for (const s of run.steps) {
        expect(s.narration).toMatch(/\.$/);
        expect(s.narration).not.toMatch(/undefined|NaN|null,? null/);
        for (const lang of ["js", "ts", "py"] as const)
          expect(resolveCodeLine(run, lang, s.codeLine)).not.toBeNull();
      }
    }
  });

  it("refuses input it could not draw", () => {
    const first = mod.inputs[0]!.name;
    const base = mod.presets[0]!.values;
    const long = Array(26)
      .fill("(")
      .join(first === "s" ? "" : ",");
    expect(mod.validate({ ...base, [first]: long }).ok).toBe(false);
    expect(mod.validate({ ...base, [first]: first === "s" ? "é" : "1, x" }).ok).toBe(false);
  });
});
