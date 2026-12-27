import { parseNumberList } from "@/engine/algorithms/binarySearch";

/** Largest and smallest node value: up to three characters fit a node on a phone. */
export const NODE_MIN = -99;
export const NODE_MAX = 99;

/** Reads a list of node values. An empty box is a real input here: the empty list. */
export function parseNodes(
  raw: string,
  max: number,
  label = "list",
): { ok: true; values: number[] } | { ok: false; error: string } {
  if (raw.trim() === "") return { ok: true, values: [] };
  const parsed = parseNumberList(raw);
  if (!parsed.ok) return parsed;
  if (parsed.values.length > max) {
    return {
      ok: false,
      error: `That ${label} has ${parsed.values.length} nodes. Use at most ${max} so every arrow stays readable.`,
    };
  }
  if (!parsed.values.every((v) => Number.isInteger(v) && v >= NODE_MIN && v <= NODE_MAX)) {
    return { ok: false, error: `Use whole numbers from ${NODE_MIN} to ${NODE_MAX}.` };
  }
  // `-0` would print as "0" but compare as a different node text
  return { ok: true, values: parsed.values.map((v) => v + 0) };
}

export const showList = (values: number[]): string => `[${values.join(", ")}]`;
