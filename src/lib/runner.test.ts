import { describe, expect, it } from 'vitest';
import {
  deepEqual,
  entryName,
  formatArgs,
  formatValue,
  solveXp,
  stripTypes,
  summarize,
  toResults,
} from './runner';
import type { ProblemTest } from '@/data/types';

describe('formatValue / formatArgs', () => {
  it('serializes values compactly', () => {
    expect(formatValue([1, 2])).toBe('[1,2]');
    expect(formatValue(undefined)).toBe('undefined');
    expect(formatValue(true)).toBe('true');
  });

  it('joins arguments', () => {
    expect(formatArgs([[2, 7], 9])).toBe('[2,7], 9');
  });
});

describe('deepEqual', () => {
  it('compares nested structures', () => {
    expect(deepEqual([[1], [2, 3]], [[1], [2, 3]])).toBe(true);
    expect(deepEqual([[1], [2, 3]], [[1], [3, 2]])).toBe(false);
    expect(deepEqual({ a: 1, b: [2] }, { b: [2], a: 1 })).toBe(true);
    expect(deepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(deepEqual(NaN, NaN)).toBe(true);
    expect(deepEqual(null, undefined)).toBe(false);
  });
});

describe('entryName', () => {
  it('finds function declarations', () => {
    expect(entryName('function twoSum(a, b) {}')).toBe('twoSum');
    expect(entryName('function search(nums: number[]): number {\n  return -1;\n}')).toBe('search');
  });

  it('finds arrow assignments', () => {
    expect(entryName('const isValid = (s) => true;')).toBe('isValid');
  });

  it('returns null when nothing is declared', () => {
    expect(entryName('// nothing here')).toBeNull();
  });
});

describe('stripTypes', () => {
  const run = (src: string, ...args: unknown[]): unknown => {
    const js = stripTypes(src);
    const name = entryName(js)!;
    const fn = new Function(`${js}\nreturn ${name};`)() as (...a: unknown[]) => unknown;
    return fn(...args);
  };

  it('strips parameter and return annotations', () => {
    expect(
      run('function add(a: number, b: number): number {\n  return a + b;\n}', 2, 3),
    ).toBe(5);
  });

  it('strips variable annotations inside a body', () => {
    expect(
      run(
        'function twoSum(nums: number[], target: number): number[] {\n  const seen: Map<number, number> = new Map();\n  for (let i: number = 0; i < nums.length; i++) {\n    const need: number = target - nums[i];\n    if (seen.has(need)) return [seen.get(need)!, i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}',
        [2, 7, 11],
        9,
      ),
    ).toEqual([0, 1]);
  });

  it('keeps object literal keys intact', () => {
    expect(
      run('function make(): { a: number } {\n  const o = { a: 1, b: "x: y" };\n  return o.a;\n}'),
    ).toBe(1);
  });

  it('removes type aliases and interfaces', () => {
    const js = stripTypes(
      'type Node = { val: number } | null;\ninterface Box { size: number }\nfunction f(n: Node): number {\n  return 1;\n}',
    );
    expect(js).not.toMatch(/interface/);
    expect(js).not.toMatch(/type Node/);
    expect(run('type N = number;\nfunction f(n: N): N {\n  return n * 2;\n}', 4)).toBe(8);
  });

  it('removes as-assertions and optional markers', () => {
    expect(run('function f(x?: number): number {\n  return (x as number) ?? 7;\n}')).toBe(7);
  });
});

const tests: ProblemTest[] = [
  { id: 't1', input: [[2, 7], 9], expected: [1, 2], hidden: false },
  { id: 't2', input: [[1, 2], 5], expected: [], hidden: true },
];

describe('toResults / summarize', () => {
  it('marks pass, fail and error rows', () => {
    const results = toResults(tests, [
      { id: 't1', ok: true, actual: [1, 2], ms: 1.4 },
      { id: 't2', ok: false, message: 'boom', ms: 0.2 },
    ]);
    expect(results[0]!.outcome).toBe('pass');
    expect(results[0]!.ms).toBe(1);
    expect(results[1]!.outcome).toBe('error');
    expect(results[1]!.actual).toBe('boom');
    expect(summarize(results).verdict).toBe('error');
  });

  it('flags a wrong answer as failed', () => {
    const results = toResults(tests, [
      { id: 't1', ok: true, actual: [2, 1], ms: 1 },
      { id: 't2', ok: true, actual: [], ms: 1 },
    ]);
    expect(results[0]!.outcome).toBe('fail');
    const summary = summarize(results);
    expect(summary.passed).toBe(1);
    expect(summary.verdict).toBe('failed');
  });

  it('accepts a full pass and treats undefined returns as a failure', () => {
    const ok = summarize(
      toResults(tests, [
        { id: 't1', ok: true, actual: [1, 2], ms: 1 },
        { id: 't2', ok: true, actual: [], ms: 2 },
      ]),
    );
    expect(ok).toEqual({ passed: 2, total: 2, totalMs: 3, verdict: 'accepted' });

    const undef = toResults(tests, [{ id: 't1', ok: true, undef: true, ms: 0 }]);
    expect(undef[0]!.outcome).toBe('fail');
    expect(undef[0]!.actual).toBe('undefined');
    expect(undef[1]!.outcome).toBe('idle');
  });
});

describe('solveXp', () => {
  it('pays full XP on a first-attempt hint-free solve', () => {
    expect(solveXp(100, 1, 0)).toBe(100);
  });

  it('reduces XP for attempts and hints but never below 30%', () => {
    expect(solveXp(100, 3, 0)).toBe(80);
    expect(solveXp(100, 1, 2)).toBe(80);
    expect(solveXp(100, 20, 10)).toBe(30);
  });
});
