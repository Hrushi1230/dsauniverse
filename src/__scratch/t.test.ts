import { stripTypes } from '@/lib/runner';
console.log(JSON.stringify(stripTypes('function add(a: number, b: number): number {\n  return a + b;\n}')));
console.log(JSON.stringify(stripTypes('function f(): number {\n  const x: number = 1;\n  const o = { a: 1 };\n  return x;\n}')));
import { it } from 'vitest';
it('x', () => {});
