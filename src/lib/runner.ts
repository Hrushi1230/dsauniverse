/**
 * Pure helpers for the practice test runner.
 *
 * Nothing here touches the DOM, a Worker or a store: everything is a pure
 * function so it can be unit tested in Node. The Worker plumbing lives in
 * `src/hooks/useTestRunner.ts`.
 */

import type { ProblemTest } from '@/data/types';

export type RunnerLang = 'js' | 'ts' | 'py';

export type TestOutcome = 'idle' | 'pass' | 'fail' | 'error';

export interface TestResult {
  id: string;
  outcome: TestOutcome;
  /** Serialized actual value, or the error message when `outcome === 'error'`. */
  actual: string;
  expected: string;
  ms: number | null;
}

export interface RunSummary {
  passed: number;
  total: number;
  totalMs: number;
  verdict: 'accepted' | 'failed' | 'error';
}

/* ------------------------------ formatting ------------------------------ */

/** Compact, deterministic display form for a test value. */
export function formatValue(value: unknown): string {
  if (value === undefined) return 'undefined';
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

/** Human-readable "Input: …" text for a test row. */
export function formatArgs(input: unknown[]): string {
  return input.map(formatValue).join(', ');
}

/** Structural equality with NaN treated as equal to NaN. */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') {
    return Number.isNaN(a) && Number.isNaN(b);
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((v, i) => deepEqual(v, b[i]));
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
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

/* ------------------------------ entry point ------------------------------ */

/** First top-level function name declared in the source, or null. */
export function entryName(code: string): string | null {
  const fn = /(?:^|\n)\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/.exec(code);
  if (fn?.[1]) return fn[1];
  const arrow = /(?:^|\n)\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(/.exec(
    code,
  );
  return arrow?.[1] ?? null;
}

/* ------------------------------ TS stripping ------------------------------ */

type Ctx = 'params' | 'object' | 'block' | 'index';

const TERMINATORS: Record<string, true> = { ',': true, ')': true, ';': true, '\n': true };

/**
 * Remove TypeScript-only syntax so the source can run as plain JavaScript.
 * Handles parameter/return/variable annotations, `interface`/`type` aliases,
 * `as` assertions and non-null `!`. It is intentionally conservative: object
 * literal keys and template/string contents are never touched.
 */
export function stripTypes(src: string): string {
  let out = '';
  let i = 0;
  const stack: Ctx[] = [];

  const lastMeaningful = (): string => {
    for (let k = out.length - 1; k >= 0; k -= 1) {
      const ch = out[k]!;
      if (ch !== ' ' && ch !== '\t' && ch !== '\n' && ch !== '\r') return ch;
    }
    return '';
  };

  const skipDeclaration = (from: number): number => {
    // `interface X { … }` — skip to the matching closing brace.
    let j = from;
    while (j < src.length && src[j] !== '{') j += 1;
    let depth = 0;
    for (; j < src.length; j += 1) {
      if (src[j] === '{') depth += 1;
      else if (src[j] === '}') {
        depth -= 1;
        if (depth === 0) return j + 1;
      }
    }
    return src.length;
  };

  while (i < src.length) {
    const ch = src[i]!;

    // strings + template literals: copy verbatim
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      out += ch;
      i += 1;
      while (i < src.length) {
        out += src[i];
        if (src[i] === '\\') {
          out += src[i + 1] ?? '';
          i += 2;
          continue;
        }
        if (src[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }

    // comments: copy verbatim
    if (ch === '/' && src[i + 1] === '/') {
      const end = src.indexOf('\n', i);
      const stop = end === -1 ? src.length : end;
      out += src.slice(i, stop);
      i = stop;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i);
      const stop = end === -1 ? src.length : end + 2;
      out += src.slice(i, stop);
      i = stop;
      continue;
    }

    // type-only declarations
    if (/[\s;{}]|^$/.test(lastMeaningful() === '' ? '' : lastMeaningful()) || out === '') {
      if (src.startsWith('interface', i) && /\s/.test(src[i + 9] ?? '')) {
        i = skipDeclaration(i + 9);
        continue;
      }
      const alias = /^type\s+[A-Za-z_$][\w$]*\s*(<[^=]*>)?\s*=/.exec(src.slice(i));
      if (alias) {
        let j = i + alias[0].length;
        let depth = 0;
        while (j < src.length) {
          const c = src[j]!;
          if (c === '{' || c === '(' || c === '[' || c === '<') depth += 1;
          else if (c === '}' || c === ')' || c === ']' || c === '>') depth -= 1;
          else if (depth <= 0 && (c === ';' || c === '\n')) break;
          j += 1;
        }
        i = j + 1;
        continue;
      }
    }

    // bracket bookkeeping
    if (ch === '(') {
      stack.push('params');
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '[') {
      stack.push('index');
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '{') {
      const prev = lastMeaningful();
      stack.push('=(,:[?'.includes(prev) || prev === 'n' ? 'object' : 'block');
      out += ch;
      i += 1;
      continue;
    }
    if (ch === ')' || ch === ']' || ch === '}') {
      stack.pop();
      out += ch;
      i += 1;
      continue;
    }

    // non-null assertion
    if (ch === '!' && src[i + 1] !== '=' && /[\w$)\]]/.test(lastMeaningful())) {
      i += 1;
      continue;
    }

    // `as Type`
    if (src.startsWith('as ', i) && /[\w$)\]"'`]/.test(lastMeaningful())) {
      let j = i + 3;
      while (j < src.length && /[\w$<>[\]|&.\s]/.test(src[j]!) && src[j] !== '\n') j += 1;
      i = j;
      continue;
    }

    // optional parameter / property marker
    if (ch === '?' && src[i + 1] === ':' && stack[stack.length - 1] === 'params') {
      i += 1;
      continue;
    }

    // annotations
    if (ch === ':') {
      const ctx = stack[stack.length - 1];
      const inObjectLiteral = ctx === 'object' || ctx === 'index';
      if (!inObjectLiteral) {
        let j = i + 1;
        let depth = 0;
        while (j < src.length) {
          const c = src[j]!;
          if (c === '{' && depth === 0) {
            // `: { a: number }` is an inline object type; a bare `{` after the
            // annotation text is the function body and ends the annotation.
            if (src.slice(i + 1, j).trim() !== '') break;
            let braces = 0;
            for (; j < src.length; j += 1) {
              if (src[j] === '{') braces += 1;
              else if (src[j] === '}') {
                braces -= 1;
                if (braces === 0) {
                  j += 1;
                  break;
                }
              }
            }
            continue;
          }
          if (c === '(' || c === '[' || c === '<' || c === '{') depth += 1;
          else if (c === ')' && depth === 0) break;
          else if (c === ')' || c === ']' || c === '>' || c === '}') depth -= 1;
          else if (depth === 0 && (TERMINATORS[c] || c === '=')) break;
          j += 1;
        }
        i = j;

        continue;
      }
    }

    out += ch;
    i += 1;
  }

  return out;
}

/* ------------------------------ worker source ------------------------------ */

export interface RunRequest {
  code: string;
  lang: RunnerLang;
  entry: string;
  tests: ProblemTest[];
}

/** Source of the sandbox worker that executes user code against the tests. */
export function workerSource(): string {
  return `
self.onmessage = function (event) {
  var data = event.data;
  var results = [];
  var fn;
  try {
    var factory = new Function(data.code + "\\nreturn typeof " + data.entry + " === 'function' ? " + data.entry + " : null;");
    fn = factory();
  } catch (err) {
    self.postMessage({ kind: 'compile-error', message: String(err && err.message ? err.message : err) });
    return;
  }
  if (!fn) {
    self.postMessage({ kind: 'compile-error', message: 'No function named ' + data.entry + ' was found.' });
    return;
  }
  for (var i = 0; i < data.tests.length; i += 1) {
    var test = data.tests[i];
    var started = (self.performance || Date).now();
    try {
      var actual = fn.apply(null, JSON.parse(JSON.stringify(test.input)));
      results.push({ id: test.id, ok: true, actual: actual === undefined ? null : actual, undef: actual === undefined, ms: (self.performance || Date).now() - started });
    } catch (err) {
      results.push({ id: test.id, ok: false, message: String(err && err.message ? err.message : err), ms: (self.performance || Date).now() - started });
    }
  }
  self.postMessage({ kind: 'done', results: results });
};
`;
}

/** Convert raw worker output into display rows. */
export function toResults(
  tests: ProblemTest[],
  raw: Array<{ id: string; ok: boolean; actual?: unknown; undef?: boolean; message?: string; ms: number }>,
): TestResult[] {
  return tests.map((test) => {
    const row = raw.find((r) => r.id === test.id);
    const expected = formatValue(test.expected);
    if (!row) return { id: test.id, outcome: 'idle', actual: '—', expected, ms: null };
    if (!row.ok) {
      return { id: test.id, outcome: 'error', actual: row.message ?? 'Runtime error', expected, ms: Math.round(row.ms) };
    }
    const actual = row.undef ? undefined : row.actual;
    return {
      id: test.id,
      outcome: deepEqual(actual, test.expected) ? 'pass' : 'fail',
      actual: formatValue(actual),
      expected,
      ms: Math.round(row.ms),
    };
  });
}

/** Aggregate verdict for a finished run. */
export function summarize(results: TestResult[]): RunSummary {
  const total = results.length;
  const passed = results.filter((r) => r.outcome === 'pass').length;
  const totalMs = results.reduce((sum, r) => sum + (r.ms ?? 0), 0);
  const errored = results.some((r) => r.outcome === 'error');
  return {
    passed,
    total,
    totalMs: Math.round(totalMs),
    verdict: passed === total && total > 0 ? 'accepted' : errored ? 'error' : 'failed',
  };
}

/** XP awarded for a first-time solve: full value, reduced after failed attempts. */
export function solveXp(baseXp: number, attempts: number, hintsUsed: number): number {
  const attemptPenalty = Math.min(Math.max(attempts - 1, 0) * 0.1, 0.4);
  const hintPenalty = Math.min(hintsUsed * 0.1, 0.3);
  return Math.max(Math.round(baseXp * (1 - attemptPenalty - hintPenalty)), Math.round(baseXp * 0.3));
}
