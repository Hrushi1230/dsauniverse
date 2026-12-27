import { describe, expect, it } from "vitest";
import { bestTimeToBuySellStockModule as mod } from "@/engine/algorithms/bestTimeToBuySellStock";
import type { PriceChartScene } from "@/engine/types";
import { contains, overlapArea, type Box } from "@/lib/scenes/rect";
import { FONT_FLOOR, layoutPriceChart, textWidth } from "@/lib/scenes/priceChartLayout";

const SIZES = [290, 320, 390, 480, 560, 625, 668, 704, 924, 1084, 1440, 2204].flatMap((width) =>
  (width < 560 ? [300, 320, 480] : [220, 279, 327, 410, 640, 950]).map((height) => ({
    width,
    height,
  })),
);

// canvases measured in the browser at the seven review viewports
SIZES.push(
  { width: 627, height: 290 },
  { width: 682, height: 305 },
  { width: 466, height: 260 },
  { width: 728, height: 337 },
  { width: 324, height: 320 },
  { width: 722, height: 377 },
  { width: 1434, height: 904 },
);

function framesOf(prices: number[]): PriceChartScene[] {
  const v = mod.validate({ prices: prices.join(",") });
  if (!v.ok) throw new Error(v.error);
  return mod.run(v.parsed).steps.map((s) => s.frame as PriceChartScene);
}

function arrays(): number[][] {
  let s = 5;
  const next = (): number => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const out = mod.presets.map((p) => p.values["prices"]!.split(",").map(Number));
  out.push([5], [0, 99], [99, 0], [0, 99, 0, 99, 0, 99, 0, 99, 0, 99, 0, 99]);
  out.push([50, 51, 50, 51, 99, 98, 99, 0, 1, 0, 1, 2], Array(12).fill(99));
  for (let t = 0; t < 50; t += 1)
    out.push(Array.from({ length: 1 + Math.floor(next() * 12) }, () => Math.floor(next() * 100)));
  return out;
}

describe("priceChartLayout", () => {
  it("never overlaps or leaves the canvas, and draws the true quantities, on every real frame", () => {
    const failures: string[] = [];
    let layouts = 0;
    for (const prices of arrays()) {
      for (const f of framesOf(prices)) {
        for (const size of SIZES) {
          const L = layoutPriceChart(f, size);
          layouts += 1;
          const bad = (what: string): void =>
            void failures.push(`${size.width}x${size.height} [${prices}] ${f.stage}: ${what}`);
          const canvas: Box = { x: 0, y: 0, w: size.width, h: size.height };
          for (let i = 0; i < L.boxes.length; i += 1) {
            const a = L.boxes[i]!;
            if (!contains(canvas, a)) bad(`${a.id} leaves the canvas`);
            if (a.text && a.w < textWidth(a.text, L.fontPx))
              bad(`${a.id} is narrower than its text`);
            for (let j = i + 1; j < L.boxes.length; j += 1)
              if (overlapArea(a, L.boxes[j]!) > 1e-6) bad(`${a.id} overlaps ${L.boxes[j]!.id}`);
          }
          if (L.fontPx < FONT_FLOOR) bad("text too small");
          if (L.plot.h < 60) bad(`plot only ${L.plot.h} px tall`);

          // the bar's height is the profit, for the trade on show and for the dashed best
          for (const [shape, t] of [
            [L.trade, f.trade],
            [L.best, f.best],
          ] as const) {
            if (!shape || !t) continue;
            if (Math.abs(shape.bar.h - t.profit * L.unit) > 1e-6) bad("bar is not the profit");
            if (Math.abs(shape.bar.y + shape.bar.h - L.points[t.buy]!.cy) > 1e-6)
              bad("bar does not start at the buying price");
          }
          if (f.trade && L.profitPill?.text !== `+${f.trade.profit}`) bad("profit label");
          if (
            (L.best !== null) !==
            (f.best !== null && JSON.stringify(f.best) !== JSON.stringify(f.trade))
          )
            bad("dashed best shown at the wrong time");
          if (f.low !== null && L.lowLine!.y !== L.points[f.low]!.cy) bad("low line height");
          for (const tag of L.tags)
            if (tag.caretX !== L.points[tag.day]!.cx) bad("tag points wrong");
          prices.forEach((p, i) => {
            const mid = L.priceTexts[i]!.x + L.priceTexts[i]!.w / 2;
            if (L.priceTexts[i]!.text !== String(p) || Math.abs(mid - L.points[i]!.cx) > 1e-6)
              bad("table column is not under its point");
          });
        }
      }
    }
    expect(failures.slice(0, 6)).toEqual([]);
    expect(layouts).toBeGreaterThan(20_000);
  }, 120_000);

  it("keeps the drawing still: points, plot and gauge never move during a run", () => {
    for (const size of SIZES) {
      const all = framesOf([42, 58, 35, 61, 29, 44, 73]).map((f) => {
        const L = layoutPriceChart(f, size);
        return JSON.stringify([
          L.plot,
          L.points.map((p) => [p.cx, p.cy]),
          L.gauge.now.track,
          L.gauge.best.track,
        ]);
      });
      expect(new Set(all).size).toBe(1);
    }
  });
});
