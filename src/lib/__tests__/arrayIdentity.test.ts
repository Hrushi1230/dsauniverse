import { describe, expect, it } from "vitest";
import { trackArrayIdentities } from "@/lib/arrayIdentity";

/** Where the element that started at slot `start` sits in each frame. */
function follow(ids: Array<string[] | null>, start: number): Array<number | null> {
  const id = ids[0]![start]!;
  return ids.map((f) => (f ? f.indexOf(id) : null));
}

describe("trackArrayIdentities", () => {
  it("gives every element of the first frame its own id", () => {
    const [first] = trackArrayIdentities([[5, 1, 4]]);
    expect(new Set(first).size).toBe(3);
  });

  it("a swap moves the two ids and leaves the rest alone", () => {
    const ids = trackArrayIdentities([
      [5, 1, 4],
      [1, 5, 4],
    ]);
    expect(ids[1]).toEqual([ids[0]![1], ids[0]![0], ids[0]![2]]);
  });

  it("duplicates: an unchanged slot keeps its id and the swapped pair trades", () => {
    const ids = trackArrayIdentities([
      [3, 1, 3],
      [1, 3, 3],
    ]);
    expect(ids[1]).toEqual([ids[0]![1], ids[0]![0], ids[0]![2]]);
  });

  it("an insertion-sort shift carries every element one slot right", () => {
    const ids = trackArrayIdentities([
      [2, 3, 4, 1],
      [1, 2, 3, 4],
    ]);
    expect(ids[1]).toEqual([ids[0]![3], ids[0]![0], ids[0]![1], ids[0]![2]]);
  });

  it("follows one element through a whole bubble-sort pass", () => {
    const frames = [
      [5, 1, 4, 2],
      [1, 5, 4, 2],
      [1, 4, 5, 2],
      [1, 4, 2, 5],
    ];
    expect(follow(trackArrayIdentities(frames), 0)).toEqual([0, 1, 2, 3]);
  });

  it("an overwritten value gets a fresh id, the others keep theirs", () => {
    const ids = trackArrayIdentities([
      [7, 8, 9],
      [7, 2, 9],
    ]);
    expect(ids[1]![0]).toBe(ids[0]![0]);
    expect(ids[1]![2]).toBe(ids[0]![2]);
    expect(ids[0]).not.toContain(ids[1]![1]);
  });

  it("ids within one frame are always unique (random swap runs)", () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let run = 0; run < 300; run++) {
      const n = 2 + Math.floor(rnd() * 12);
      let v = Array.from({ length: n }, () => Math.floor(rnd() * 5));
      const frames = [v.slice()];
      for (let s = 0; s < 30; s++) {
        v = v.slice();
        const a = Math.floor(rnd() * n);
        const b = Math.floor(rnd() * n);
        [v[a], v[b]] = [v[b]!, v[a]!];
        frames.push(v);
      }
      for (const f of trackArrayIdentities(frames)) expect(new Set(f).size).toBe(n);
    }
  });

  it("non-array frames pass through as null and matching resumes after them", () => {
    const ids = trackArrayIdentities([[1, 2], null, [2, 1]]);
    expect(ids[1]).toBeNull();
    expect(ids[2]).toEqual([ids[0]![1], ids[0]![0]]);
  });
});
