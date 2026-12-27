import { describe, expect, it } from "vitest";
import { contains, firstOverlap, overlaps, type Box } from "@/lib/scenes/rect";
import { placeLabels, type LabelRequest } from "@/lib/scenes/placeLabels";
import { fitScale, textFits } from "@/lib/scenes/fit";

const canvas: Box = { x: 0, y: 0, w: 600, h: 300 };

/** Deterministic pseudo-random numbers (no Math.random, so a failure reproduces). */
function rng(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
}

describe("rect", () => {
  it("overlaps is symmetric, and touching edges do not overlap", () => {
    const a: Box = { x: 0, y: 0, w: 10, h: 10 };
    const b: Box = { x: 10, y: 0, w: 10, h: 10 };
    expect(overlaps(a, b)).toBe(false);
    expect(overlaps(a, { x: 9, y: 9, w: 5, h: 5 })).toBe(true);
    expect(overlaps(a, b, 1)).toBe(true); // a 1-unit gap is demanded and absent
    expect(overlaps({ x: 9, y: 9, w: 5, h: 5 }, a)).toBe(true);
  });

  it("contains and firstOverlap", () => {
    expect(contains(canvas, { x: 0, y: 0, w: 600, h: 300 })).toBe(true);
    expect(contains(canvas, { x: -1, y: 0, w: 10, h: 10 })).toBe(false);
    expect(
      firstOverlap([
        { id: "a", x: 0, y: 0, w: 5, h: 5 },
        { id: "b", x: 6, y: 0, w: 5, h: 5 },
      ]),
    ).toBeNull();
    expect(
      firstOverlap([
        { id: "a", x: 0, y: 0, w: 5, h: 5 },
        { id: "b", x: 4, y: 0, w: 5, h: 5 },
      ]),
    ).toEqual(["a", "b"]);
  });
});

describe("placeLabels", () => {
  it("never overlaps another label or an obstacle, and stays in the canvas (1,000 random layouts)", () => {
    const next = rng(42);
    for (let run = 0; run < 1000; run++) {
      const n = 1 + Math.floor(next() * 8);
      const anchors: Box[] = [];
      const requests: LabelRequest[] = [];
      for (let i = 0; i < n; i++) {
        // anywhere in the canvas, edges included, so containment is really exercised
        const anchor: Box = {
          x: next() * 540,
          y: next() * 250,
          w: 20 + next() * 40,
          h: 20 + next() * 40,
        };
        anchors.push(anchor);
        requests.push({
          id: `l${i}`,
          w: 24 + next() * 50,
          h: 14,
          anchor,
          priority: Math.floor(next() * 3),
          optional: true,
        });
      }
      const placements = placeLabels(requests, anchors, canvas);
      const shown = placements.filter((p) => !p.hidden);
      for (const p of shown) {
        expect(p.forced).toBe(false);
        expect(contains(canvas, p.box)).toBe(true);
        for (const a of anchors) expect(overlaps(p.box, a)).toBe(false);
      }
      expect(firstOverlap(shown.map((p) => ({ id: p.id, ...p.box })))).toBeNull();
    }
  });

  it("hides an optional label that cannot fit instead of overlapping; flags a required one as forced", () => {
    const wall: Box = { x: 0, y: 0, w: 600, h: 300 }; // an obstacle covering everything
    const req: LabelRequest = { id: "x", w: 40, h: 14, anchor: { x: 280, y: 140, w: 20, h: 20 } };
    expect(placeLabels([{ ...req, optional: true }], [wall], canvas)[0]!.hidden).toBe(true);
    const forced = placeLabels([req], [wall], canvas)[0]!;
    expect(forced.hidden).toBe(false);
    expect(forced.forced).toBe(true);
  });

  it("gives the important label the preferred spot, and is deterministic", () => {
    const anchor: Box = { x: 280, y: 140, w: 40, h: 20 };
    const a: LabelRequest = {
      id: "low",
      w: 50,
      h: 14,
      anchor,
      priority: 0,
      sides: ["top", "bottom"],
    };
    const b: LabelRequest = {
      id: "high",
      w: 50,
      h: 14,
      anchor,
      priority: 5,
      sides: ["top", "bottom"],
    };
    const first = placeLabels([a, b], [anchor], canvas);
    expect(first.find((p) => p.id === "high")!.side).toBe("top");
    expect(first.find((p) => p.id === "low")!.side).toBe("bottom");
    expect(placeLabels([a, b], [anchor], canvas)).toEqual(first);
  });
});

describe("fit", () => {
  it("scales content to the canvas and enforces a text floor", () => {
    expect(fitScale({ w: 200, h: 100 }, { w: 400, h: 400 })).toBe(2);
    expect(fitScale({ w: 200, h: 100 }, { w: 400, h: 100 })).toBe(1);
    expect(fitScale({ w: 200, h: 100 }, { w: 400, h: 400 }, 1.5)).toBe(1.5);
    expect(textFits(10, 1.2, 12)).toBe(true);
    expect(textFits(10, 1.1, 12)).toBe(false);
  });
});
