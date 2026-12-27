import { describe, expect, it } from "vitest";
import { problems } from "@/data/problems";
import type { Problem } from "@/content/types";
import {
  deepEqual,
  entryName,
  stripTypes,
  summarize,
  toResults,
  workerSource,
  type TestResult,
} from "@/lib/runner";
import { referenceSolutions } from "./referenceSolutions";

/** Grades code exactly as the page does: same worker source, same comparison. */
function grade(problem: Problem, code: string): TestResult[] {
  const js = stripTypes(code);
  const entry = entryName(js, entryName(problem.starterCode.js));
  if (!entry) throw new Error("no entry");
  let message: unknown = null;
  const self: {
    performance: { now: () => number };
    onmessage?: (e: unknown) => void;
    postMessage: (d: unknown) => void;
  } = {
    performance: { now: () => 0 },
    // as in the browser, what cannot be cloned cannot be posted
    postMessage: (d) => {
      message = structuredClone(d);
    },
  };
  const kept = { random: Math.random, now: Date.now, log: console.log };
  try {
    new Function("self", workerSource(js, entry, problem.io, problem.judge))(self);
    self.onmessage!({ data: { tests: problem.tests } });
  } finally {
    Math.random = kept.random;
    Date.now = kept.now;
    console.log = kept.log;
  }
  const done = message as { kind: string; results: Parameters<typeof toResults>[1] };
  expect(done.kind).toBe("done");
  return toResults(problem.tests, done.results, problem.judge);
}

const find = (slug: string): Problem => problems.find((p) => p.slug === slug)!;
const verdict = (slug: string, code: string): string => summarize(grade(find(slug), code)).verdict;

describe.each(problems.map((p) => [p.slug, p] as const))("%s", (slug, problem) => {
  it("accepts a correct answer", () => {
    const wrong = grade(problem, referenceSolutions[slug]!).filter((r) => r.outcome !== "pass");
    expect(wrong).toEqual([]);
  });

  it("rejects the starter code and answers that only know the visible cases", () => {
    for (const lang of ["js", "ts"] as const) {
      expect(summarize(grade(problem, problem.starterCode[lang])).verdict, lang).not.toBe(
        "accepted",
      );
    }
    const visible = problem.tests.filter((t) => !t.hidden);
    const hidden = problem.tests.filter((t) => t.hidden);
    expect(hidden.length).toBeGreaterThanOrEqual(4);
    // Whatever single answer is given for unseen input, some hidden case differs.
    for (const guess of problem.tests) {
      expect(hidden.every((t) => deepEqual(t.expected, guess.expected))).toBe(false);
    }
    // No hidden case repeats a visible one, or each other.
    const inputs = [...visible, ...hidden].map((t) => JSON.stringify(t.input));
    expect(new Set(inputs).size).toBe(inputs.length);
    expect(new Set(problem.tests.map((t) => t.id)).size).toBe(problem.tests.length);
  });
});

describe("which code is graded", () => {
  const body = "{ let a = 1, b = 1; while (--n) [a, b] = [b, a + b]; return b; }";
  it.each([
    ["a function", `function climbStairs(n) ${body}`],
    ["var f = function", `var climbStairs = function (n) ${body}`],
    ["an arrow", `const climbStairs = (n) => ${body}`],
    ["an arrow without brackets", `const climbStairs = n => ${body}`],
    ["a typed arrow", `const climbStairs: (n: number) => number = (n) => ${body}`],
    ["a helper first", `function help() { return "helper"; }\nfunction climbStairs(n) ${body}`],
    ["a class first", `class Box {}\nfunction climbStairs(n) ${body}`],
    ["a renamed function", `function ways(n) ${body}`],
  ])("accepts %s", (_, code) => {
    expect(verdict("climbing-stairs", code)).toBe("accepted");
  });

  it("finds nothing in an empty editor", () => {
    expect(entryName("// todo", "climbStairs")).toBeNull();
  });

  it("does not mistake a longer name for the wanted one", () => {
    expect(entryName("function searchAll() {}\nfunction find() {}", "search")).toBe("searchAll");
  });
});

describe("wrong answers are rejected", () => {
  it.each([
    [
      "sort-colors",
      "a sorted copy, array untouched",
      "function sortColors(a) { return [...a].sort(); }",
    ],
    [
      "remove-duplicates-from-sorted-array",
      "only the count",
      "function removeDuplicates(a) { return new Set(a).size; }",
    ],
    ["clone-graph", "the original graph", "function cloneGraph(n) { return n; }"],
    [
      "clone-graph",
      "a shallow copy",
      "function cloneGraph(n) { return n && new Node(n.val, n.neighbors); }",
    ],
    [
      "clone-graph",
      "a copy without arrows",
      "function cloneGraph(n) { return n && new Node(n.val); }",
    ],
    ["group-anagrams", "one big group", "function groupAnagrams(w) { return [w]; }"],
    [
      "group-anagrams",
      "every word alone",
      "function groupAnagrams(w) { return w.map((x) => [x]); }",
    ],
    ["two-sum-hash-map", "one index twice", "function twoSum(a, t) { return [0, 0]; }"],
    [
      "top-k-frequent-elements",
      "the first k",
      "function topKFrequent(a, k) { return a.slice(0, k); }",
    ],
    [
      "daily-temperatures",
      "an array of holes",
      "function dailyTemperatures(t) { return new Array(t.length); }",
    ],
    ["first-bad-version", "always the last", "function solution(bad) { return (n) => n; }"],
    [
      "implement-queue-using-stacks",
      "a stack",
      "class MyQueue { a = []; push(x) { this.a.push(x); } pop() { return this.a.pop(); } peek() { return this.a.at(-1); } empty() { return !this.a.length; } }",
    ],
    [
      "min-stack",
      "the smallest ever pushed",
      "class MinStack { a = []; m = Infinity; push(x) { this.a.push(x); this.m = Math.min(this.m, x); } pop() { this.a.pop(); } top() { return this.a.at(-1); } getMin() { return this.m; } }",
    ],
  ])("%s: %s", (slug, _, code) => {
    expect(verdict(slug, code)).not.toBe("accepted");
  });

  it("explains what went wrong", () => {
    const first = (slug: string, code: string): string => grade(find(slug), code)[0]!.actual;
    expect(first("clone-graph", "function cloneGraph(n) { return n; }")).toMatch(/Not a deep copy/);
    expect(first("min-stack", "class MinStack { push() {} }")).toMatch(/No method named getMin/);
    expect(first("climbing-stairs", "function climbStairs() { return () => 1; }")).toMatch(
      /returned a function/,
    );
    expect(first("climbing-stairs", "async function climbStairs() { return 1; }")).toMatch(
      /promise/,
    );
    expect(
      first(
        "remove-duplicates-from-sorted-array",
        "function removeDuplicates(a) { return new Set(a).size; }",
      ),
    ).toBe("2, but nums starts [1,1] instead of [1,2]");
  });

  it("fails only the test whose value cannot be posted", () => {
    const rows = grade(
      find("climbing-stairs"),
      "function climbStairs(n) { return n === 2 ? { f() {} } : n; }",
    );
    expect(rows.map((r) => r.outcome).slice(0, 3)).toEqual(["error", "pass", "pass"]);
  });
});
