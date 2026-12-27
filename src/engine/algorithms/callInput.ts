/** One call on a class question, such as `push 3` or `pop`. */
export interface Call {
  name: string;
  value?: number;
}
export const MAX_CALLS = 8;
export const MAX_DEPTH = 5;

/**
 * Reads `push 1, push 2, peek`. `grows` is the call that adds a value; every other call takes none.
 * `needs` lists the calls that are only allowed while something is stored, `shrinks` the one that removes.
 */
export function parseCalls(
  raw: string,
  rules: { grows: string; shrinks: string; needs: string[]; others: string[]; depth?: number },
): { ok: true; calls: Call[] } | { ok: false; error: string } {
  const parts = raw.split(",").map((p) => p.trim());
  const calls: Call[] = [];
  let stored = 0;
  const depth = rules.depth ?? MAX_DEPTH;
  const known = [rules.grows, ...rules.needs, ...rules.others];
  if (raw.trim() === "") return { ok: false, error: "Enter at least one call, such as push 3." };
  if (parts.length > MAX_CALLS)
    return { ok: false, error: `Use at most ${MAX_CALLS} calls so every one stays readable.` };
  for (const part of parts) {
    const [word = "", number, extra] = part.split(/\s+/);
    const name = known.find((k) => k.toLowerCase() === word.toLowerCase());
    if (!name || extra !== undefined || (number !== undefined) !== (name === rules.grows))
      return {
        ok: false,
        error: `"${part}" is not a call. Use ${known.join(", ")}; ${rules.grows} takes a number.`,
      };
    if (name === rules.grows) {
      const value = Number(number);
      if (!Number.isInteger(value) || Math.abs(value) > 99)
        return { ok: false, error: "Use whole numbers from -99 to 99." };
      calls.push({ name, value: value + 0 });
      stored += 1;
      if (stored > depth)
        return { ok: false, error: `At most ${depth} values can be stored at once here.` };
      continue;
    }
    if (rules.needs.includes(name) && stored === 0)
      return { ok: false, error: `${name} is called while nothing is stored.` };
    if (name === rules.shrinks) stored -= 1;
    calls.push({ name });
  }
  return { ok: true, calls };
}

export const showCall = (c: Call): string =>
  c.value === undefined ? c.name : `${c.name} ${c.value}`;
