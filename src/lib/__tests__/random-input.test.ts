import { describe, expect, it } from "vitest";
import { listAllModules } from "@/engine/registry";
import { randomInput } from "@/lib/random-input";

const draw = (seed: number) => {
  let s = seed;
  return (n: number): number => {
    s = (s * 48271) % 2147483647;
    return s % Math.max(1, n);
  };
};

describe("randomInput", () => {
  it.each(listAllModules().map((m) => [m.slug, m] as const))(
    "%s: always gives something new that the animation accepts",
    (_, mod) => {
      const pick = draw(7);
      let now: Record<string, string> = { ...mod.presets[0]!.values };
      for (let i = 0; i < 40; i += 1) {
        const next = randomInput(mod, now, pick);
        const v = mod.validate(next);
        expect(v.ok, `${JSON.stringify(next)} ${v.ok ? "" : v.error}`).toBe(true);
        expect(next).not.toEqual(now);
        now = next;
      }
    },
  );
});
