import { describe, expect, it } from "vitest";
import {
  BASE_NODE_R,
  maxScaleForSpacing,
  minNodeGap,
  nodeScale,
  viewBoxFor,
} from "@/lib/nodeScale";

const grid = (step: number) =>
  [0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3].map((c) => ({ x: c * step, y: r * step })));

describe("minNodeGap", () => {
  it("returns the closest pair distance", () => {
    expect(
      minNodeGap([
        { x: 0, y: 0 },
        { x: 3, y: 4 },
        { x: 50, y: 50 },
      ]),
    ).toBe(5);
  });
  it("is Infinity for fewer than two nodes", () => {
    expect(minNodeGap([])).toBe(Infinity);
    expect(minNodeGap([{ x: 1, y: 1 }])).toBe(Infinity);
  });
});

describe("nodeScale", () => {
  it("keeps labels between 14px and 18px when spacing allows", () => {
    for (const side of [290, 450, 800, 1000]) {
      const { labelPx } = nodeScale({ sidePx: side, points: grid(30) });
      expect(labelPx).toBeGreaterThanOrEqual(13.99);
      expect(labelPx).toBeLessThanOrEqual(18.01);
    }
  });

  it("lets spacing win on a tiny canvas instead of overlapping nodes", () => {
    const pts = grid(30);
    const { k, labelPx } = nodeScale({ sidePx: 180, points: pts });
    expect(k).toBeCloseTo(maxScaleForSpacing(pts), 9);
    expect(labelPx).toBeLessThan(14);
    // still far larger than the fixed-size drawing (4 units at 180/116 px per unit)
    expect(labelPx).toBeGreaterThan(4 * (180 / 116) * 1.8);
  });

  it("stops large screens from blowing labels up", () => {
    const { labelPx } = nodeScale({ sidePx: 1600, points: grid(30) });
    expect(labelPx).toBeLessThanOrEqual(18.01);
  });

  it("never lets neighbouring circles touch, even when that costs label size", () => {
    for (const step of [8, 12, 20, 30]) {
      for (const side of [150, 300, 900]) {
        const pts = grid(step);
        const { k } = nodeScale({ sidePx: side, points: pts });
        expect(2 * BASE_NODE_R * k).toBeLessThan(minNodeGap(pts));
        expect(k).toBeLessThanOrEqual(Math.max(0.3, maxScaleForSpacing(pts)) + 1e-9);
      }
    }
  });

  it("grows the margin with the glyph so edge nodes are not cut off", () => {
    const small = nodeScale({ sidePx: 180, points: grid(30) });
    expect(small.k).toBeGreaterThan(1);
    expect(small.margin).toBeGreaterThanOrEqual(BASE_NODE_R * small.k + 2);
  });

  it("falls back to a sane size before the first measurement", () => {
    const { k } = nodeScale({ sidePx: 0, points: grid(30) });
    expect(Number.isFinite(k)).toBe(true);
  });
});

describe("viewBoxFor", () => {
  it("is a square around the 0-100 layout", () => {
    expect(viewBoxFor(8)).toBe("-8 -8 116 116");
  });
});
