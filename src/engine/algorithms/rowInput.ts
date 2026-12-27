import { parseNumberList } from "@/engine/algorithms/binarySearch";

/** Reads a row of whole numbers that still fits its tiles on a phone. */
export function parseRow(
  raw: string,
  { max, low = -99, high = 99 }: { max: number; low?: number; high?: number },
): { ok: true; values: number[] } | { ok: false; error: string } {
  const list = parseNumberList(raw);
  if (!list.ok) return list;
  if (list.values.length > max)
    return {
      ok: false,
      error: `That is ${list.values.length} numbers. Use at most ${max} so every tile stays readable.`,
    };
  if (!list.values.every((v) => Number.isInteger(v) && v >= low && v <= high))
    return { ok: false, error: `Use whole numbers from ${low} to ${high}.` };
  // `-0` would print as "0" but compare as a different tile text
  return { ok: true, values: list.values.map((v) => v + 0) };
}

export const showRow = (v: Array<number | string | null>): string =>
  `[${v.map(String).join(", ")}]`;
export const count = (n: number, one: string, many = `${one}s`): string =>
  `${n} ${n === 1 ? one : many}`;
