import type { AlgorithmModule, InputField } from "@/engine/types";

/** Returns a whole number from 0 to n - 1. */
export type Draw = (n: number) => number;

const RANGES = [98, 20, 9, 7, 2];
const SHAPES = ["any", "sorted", "rotated"] as const;

function numbers(max: number, high: number, shape: (typeof SHAPES)[number], pick: Draw): string {
  const longest = Math.min(max, 8);
  const shortest = Math.min(longest, 4);
  const size = shortest + pick(longest - shortest + 1);
  const row = Array.from({ length: size }, () => pick(high + 1));
  if (shape !== "any") row.sort((a, z) => a - z);
  if (shape === "rotated") row.push(...row.splice(0, pick(size)));
  return row.join(", ");
}

/**
 * New input for the Randomize button. Each module has its own rules (sorted, only 0 and 1,
 * a real heap), so candidates are checked against the module and the first one it accepts
 * is used. Texts, graphs and grids come from the module's own examples, and so does
 * everything when no random candidate fits.
 */
export function randomInput(
  mod: Pick<AlgorithmModule, "inputs" | "presets" | "validate">,
  current: Record<string, string>,
  pick: Draw,
): Record<string, string> {
  const differs = (v: Record<string, string>): boolean =>
    mod.inputs.some((f) => v[f.name] !== current[f.name]);
  const others = mod.presets.map((p) => p.values).filter(differs);
  const example = (): Record<string, string> =>
    others[pick(others.length)] ?? mod.presets[0]?.values ?? {};

  if (mod.inputs.some((f) => f.kind === "numbers" || f.kind === "number")) {
    for (const shape of SHAPES)
      for (const high of RANGES)
        for (let tries = 0; tries < 12; tries += 1) {
          const base = example();
          const value = (f: InputField): string => {
            if (f.kind === "numbers") return numbers(f.max ?? 8, high, shape, pick);
            if (f.kind === "number") return String(f.min + pick(f.max - f.min + 1));
            if (f.kind === "select") return f.options[pick(f.options.length)] ?? f.default;
            return base[f.name] ?? f.default;
          };
          const next = Object.fromEntries(mod.inputs.map((f) => [f.name, value(f)]));
          if (differs(next) && mod.validate(next).ok) return next;
        }
  }
  return example();
}
