/**
 * Pure helpers for the practice test runner.
 *
 * Nothing here touches the DOM, a Worker or a store: everything is a pure
 * function so it can be unit tested in Node. The Worker plumbing lives in
 * `src/hooks/useTestRunner.ts`.
 */

import type { ProblemJudge, ProblemTest } from "@/content/types";
import { IO_PREAMBLE_SOURCE, type ProblemIo } from "@/lib/problem-io";

export type RunnerLang = "js" | "ts" | "py";

export type TestOutcome = "idle" | "pass" | "fail" | "error";

export interface TestResult {
  id: string;
  outcome: TestOutcome;
  /** Serialized actual value, or the error message when `outcome === 'error'`. */
  actual: string;
  expected: string;
  ms: number | null;
  logs?: string[];
}

export interface RunSummary {
  passed: number;
  total: number;
  totalMs: number;
  verdict: "accepted" | "failed" | "error";
}

/* ------------------------------ formatting ------------------------------ */

/** Compact, deterministic display form for a test value. */
export function formatValue(value: unknown): string {
  if (value === undefined) return "undefined";
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

/** Human-readable "Input: …" text for a test row. */
export function formatArgs(input: unknown[]): string {
  return input.map(formatValue).join(", ");
}

/** Structural equality with NaN treated as equal to NaN. */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === "number" && typeof b === "number") {
    return Number.isNaN(a) && Number.isNaN(b);
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    // By index, not `every`: that skips holes, so `new Array(3)` would equal anything.
    for (let i = 0; i < a.length; i += 1) if (!deepEqual(a[i], b[i])) return false;
    return true;
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const ka = Object.keys(a as Record<string, unknown>);
    const kb = Object.keys(b as Record<string, unknown>);
    if (ka.length !== kb.length) return false;
    return ka.every(
      (k) =>
        Object.prototype.hasOwnProperty.call(b, k) &&
        deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]),
    );
  }
  return false;
}

/** The value with every order the problem leaves open put into one fixed order. */
function canonical(value: unknown, order: ProblemJudge["order"]): unknown {
  if (!order || !Array.isArray(value)) return value;
  const byText = (list: unknown[]): unknown[] =>
    [...list].sort((a, b) => {
      const [x, y] = [formatValue(a), formatValue(b)];
      return x < y ? -1 : x > y ? 1 : 0;
    });
  return byText(
    order === "any-groups" ? value.map((g) => (Array.isArray(g) ? byText(g) : g)) : value,
  );
}

/* ------------------------------ entry point ------------------------------ */

const DECLARED = [
  /(?:^|\n)\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)/,
  /(?:^|\n)\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\b/,
  /(?:^|\n)\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\(|[A-Za-z_$][\w$]*\s*=>)/,
  /(?:^|\n)\s*(?:export\s+)?class\s+([A-Za-z_$][\w$]*)/,
];

/**
 * Name of the function or class to grade, or null when nothing is declared.
 *
 * `wanted` is the name in the problem's starter code. When the user still declares
 * it, that is the one graded wherever it stands, so helpers may come first.
 */
export function entryName(code: string, wanted?: string | null): string | null {
  if (wanted) {
    const name = wanted.replace(/\$/g, "\\$");
    const declared = new RegExp(
      `(?:^|[\\s;}])(?:function\\s*\\*?|class|const|let|var)\\s+${name}(?![\\w$])`,
    );
    if (declared.test(code)) return wanted;
  }
  for (const pattern of DECLARED) {
    const match = pattern.exec(code);
    if (match?.[1]) return match[1];
  }
  return null;
}

/* ------------------------------ TS stripping ------------------------------ */

import { transform } from "sucrase";

/**
 * Remove TypeScript-only syntax so the source can run as plain JavaScript.
 * Uses sucrase for robust handling of generics, `as const`, `satisfies`,
 * parameter properties, arrow return types, and all other TS constructs.
 */
export function stripTypes(src: string): string {
  return transform(src, {
    transforms: ["typescript"],
    disableESTransforms: true,
  }).code;
}

/* ------------------------------ worker source ------------------------------ */

export interface RunRequest {
  code: string;
  lang: RunnerLang;
  entry: string;
  tests: ProblemTest[];
}

/**
 * Source of the sandbox worker that executes user code against the tests.
 *
 * `io` describes how to turn a test's flat JSON into the `TreeNode`/`ListNode`
 * arguments the starter code declares, and how to turn the return value back
 * into something comparable with `expected`. Omit it and inputs are applied raw,
 * which is what most catalog problems want.
 *
 * `judge` covers problems that are not a plain function call; see `ProblemJudge`.
 */
export function workerSource(
  code: string,
  entry: string,
  io?: ProblemIo,
  judge?: ProblemJudge,
): string {
  const argCodecs = io ? JSON.stringify(io.args) : "null";
  const returnCodec = io ? JSON.stringify(io.returns) : '"raw"';
  return `
delete self.fetch;
delete self.XMLHttpRequest;
delete self.WebSocket;
delete self.indexedDB;

var __dateNow = Date.now;
var __now = self.performance ? function () { return self.performance.now(); } : function () { return __dateNow(); };
Math.random = () => 0.5;
Date.now = () => 0;

var __logs = [];
console.log = function() {
  if (__logs.length < 50) {
    var args = Array.prototype.slice.call(arguments);
    var msg = args.map(function(a) { 
      try { return typeof a === 'object' ? JSON.stringify(a) : String(a); } 
      catch (e) { return String(a); }
    }).join(" ");
    __logs.push(msg);
  } else if (__logs.length === 50) {
    __logs.push("... [console output truncated] ...");
  }
};

${IO_PREAMBLE_SOURCE}

/* A plain copy that can be compared and posted: typed arrays and sets become arrays. */
function __plain(value) {
  if (typeof value === 'function') throw new Error('Your code returned a function, not a value');
  if (typeof value === 'symbol') throw new Error('Your code returned a symbol, not a value');
  if (value instanceof Promise) throw new Error('Your code returned a promise. Return the value itself');
  if ((ArrayBuffer.isView(value) && !(value instanceof DataView)) || value instanceof Set || Array.isArray(value)) {
    return Array.from(value, __plain);
  }
  return value;
}

/* One instance, one result per call. A method that returns nothing gives null. */
function __runCalls(Type, calls, voids) {
  var target = new Type();
  return calls.map(function (call) {
    var name = call[0];
    if (typeof target[name] !== 'function') throw new Error('No method named ' + name + ' was found');
    var out = target[name].apply(target, call.slice(1));
    return out === undefined || voids.indexOf(name) >= 0 ? null : out;
  });
}

${code}

self.onmessage = function (event) {
  var data = event.data;
  var results = [];
  var fn = typeof ${entry} === 'function' ? ${entry} : null;
  var __argCodecs = ${argCodecs};
  var __returnCodec = ${returnCodec};
  var __judge = ${JSON.stringify(judge ?? {})};

  if (!fn) {
    self.postMessage({ kind: 'compile-error', message: 'No function named ' + "${entry}" + ' was found.' });
    return;
  }
  
  for (var i = 0; i < data.tests.length; i += 1) {
    var test = data.tests[i];
    var started = __now();
    __logs = [];
    try {
      var __inputs = __marshalArgs(JSON.parse(JSON.stringify(test.input)), __argCodecs);
      var __raw;
      if (__judge.call === 'class') {
        __raw = __runCalls(fn, __inputs, __judge.voidMethods || []);
      } else if (__judge.call === 'first-bad-version') {
        var __bad = __inputs[1];
        var __solve = fn(function (version) { return version >= __bad; });
        if (typeof __solve !== 'function') throw new Error('Return the inner function(n), as in the starter code');
        __raw = __solve(__inputs[0]);
      } else {
        __raw = fn.apply(null, __inputs);
      }
      if (__judge.answer === 'in-place') __raw = __inputs[0];
      var __took = __now() - started;
      var actual = __raw === undefined ? null : __plain(__marshalReturn(__raw, __returnCodec));
      var __row = {
        id: test.id,
        ok: true,
        actual: actual,
        undef: __raw === undefined,
        ms: __took,
        logs: __logs.slice()
      };
      if (__judge.answer === 'kept-unique' && typeof __raw === 'number') {
        __row.kept = __plain(__inputs[0].slice(0, Math.max(0, __raw)));
      }
      /* A value that cannot be posted must fail its own test, not the whole run. */
      if (typeof structuredClone === 'function') structuredClone(__row);
      results.push(__row);
    } catch (err) {
      results.push({ 
        id: test.id, 
        ok: false, 
        message: String(err && err.message ? err.message : err), 
        ms: __now() - started,
        logs: __logs.slice()
      });
    }
  }
  self.postMessage({ kind: 'done', results: results });
};
`;
}

/** Convert raw worker output into display rows. */
export function toResults(
  tests: ProblemTest[],
  raw: Array<{
    id: string;
    ok: boolean;
    actual?: unknown;
    undef?: boolean;
    message?: string;
    ms: number;
    logs?: string[];
    /** `kept-unique` only: the first `k` slots of the first argument after the call */
    kept?: unknown[];
  }>,
  judge?: ProblemJudge,
): TestResult[] {
  return tests.map((test) => {
    const row = raw.find((r) => r.id === test.id);
    const expected = formatValue(test.expected);
    if (!row) return { id: test.id, outcome: "idle", actual: "—", expected, ms: null };
    if (!row.ok) {
      return {
        id: test.id,
        outcome: "error",
        actual: row.message ?? "Runtime error",
        expected,
        ms: Math.round(row.ms),
        logs: row.logs,
      };
    }
    const actual = row.undef ? undefined : row.actual;
    const right = deepEqual(
      canonical(actual, judge?.order),
      canonical(test.expected, judge?.order),
    );
    const unique = judge?.answer === "kept-unique" ? [...new Set(test.input[0] as unknown[])] : [];
    const keptWrong = judge?.answer === "kept-unique" && right && !deepEqual(row.kept, unique);
    return {
      id: test.id,
      outcome: right && !keptWrong ? "pass" : "fail",
      actual: keptWrong
        ? `${formatValue(actual)}, but nums starts ${formatValue(row.kept)} instead of ${formatValue(unique)}`
        : formatValue(actual),
      expected,
      ms: Math.round(row.ms),
      logs: row.logs,
    };
  });
}

/** Aggregate verdict for a finished run. */
export function summarize(results: TestResult[]): RunSummary {
  const total = results.length;
  const passed = results.filter((r) => r.outcome === "pass").length;
  const totalMs = results.reduce((sum, r) => sum + (r.ms ?? 0), 0);
  const errored = results.some((r) => r.outcome === "error");
  return {
    passed,
    total,
    totalMs: Math.round(totalMs),
    verdict: passed === total && total > 0 ? "accepted" : errored ? "error" : "failed",
  };
}

/** XP awarded for a first-time solve: full value, reduced after failed attempts. */
export function solveXp(baseXp: number, attempts: number, hintsUsed: number): number {
  const attemptPenalty = Math.min(Math.max(attempts - 1, 0) * 0.1, 0.4);
  const hintPenalty = Math.min(hintsUsed * 0.1, 0.3);
  return Math.max(
    Math.round(baseXp * (1 - attemptPenalty - hintPenalty)),
    Math.round(baseXp * 0.3),
  );
}
