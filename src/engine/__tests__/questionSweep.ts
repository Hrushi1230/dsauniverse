import { resolveModule } from "@/engine/registry";
import type { AlgorithmRun, SceneFrame } from "@/engine/types";

export interface Seen<F> {
  f: F;
  prev: F | null;
  say: string;
  detail: string;
  nums: number[];
  bad: (what: string) => void;
}

/** Plays one input, checks the answer and the stage names, and hands every step to `each`. */
export function play<F extends SceneFrame>(
  slug: string,
  raw: Record<string, string>,
  want: string,
  each: (s: Seen<F>) => void,
): { out: string[]; run: AlgorithmRun | null } {
  const out: string[] = [];
  const tag = JSON.stringify(raw);
  const mod = resolveModule(slug)!;
  const v = mod.validate(raw);
  if (!v.ok) return { out: [`${tag}: refused, ${v.error}`], run: null };
  const run = mod.run(v.parsed);
  if (run.result !== want) out.push(`${tag}: ${run.result}, expected ${want}`);
  let prev: F | null = null;
  for (const st of run.steps) {
    const f = st.frame as F;
    const bad = (what: string): void =>
      void out.push(`${tag} step ${st.i + 1} (${f.stage}): ${what} | ${st.narration}`);
    if (st.phase !== f.stage) bad("phase is not the stage");
    each({
      f,
      prev,
      say: st.narration,
      detail: st.detail ?? "",
      nums: numbersIn(st.narration),
      bad,
    });
    prev = f;
  }
  return { out, run };
}

export const numbersIn = (s: string): number[] => (s.match(/-?\d+/g) ?? []).map(Number);

export function rng(seed: number): (n: number) => number {
  let s = seed;
  return (n) => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return Math.floor((s / 2147483648) * n);
  };
}
/** `runs` lists of `min` to `max` values between `low` and `high`. */
export function lists(
  seed: number,
  runs: number,
  [min, max]: [number, number],
  [low, high]: [number, number],
): number[][] {
  const r = rng(seed);
  return Array.from({ length: runs }, () =>
    Array.from({ length: min + r(max - min + 1) }, () => low + r(high - low + 1)),
  );
}
export const row = (v: Array<number | null | string | boolean>): string =>
  `[${v.map(String).join(", ")}]`;
