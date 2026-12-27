import type { CellState, PriceChartScene } from "@/engine/types";
import type { Box } from "@/lib/scenes/rect";

/**
 * Where everything in the price chart goes. Pure geometry, one unit = one pixel.
 *
 * Top to bottom: gauge (today's profit, best profit), the chart, then a small table
 * (day, price) whose columns line up with the points, then the buy / today tags.
 * Prices live in the table and not beside the points, because a label beside a point
 * would sit on the line of one zigzag or another.
 */
export const FONT_FLOOR = 12;
const MONO_ADVANCE = 0.62;
const PAD = 8;

export type PriceBoxKind = "text" | "track" | "dot" | "pill" | "tag";
export interface PriceBox extends Box {
  id: string;
  kind: PriceBoxKind;
  text?: string;
}

export interface PricePoint {
  day: number;
  cx: number;
  cy: number;
  r: number;
  state: CellState;
}

/** A trade drawn as a flat line from the buy day, then a bar up to the selling price. */
export interface TradeShape {
  buyDay: number;
  sellDay: number;
  x1: number;
  x2: number;
  lowY: number;
  bar: Box;
}

export interface PriceChartLayout {
  size: { width: number; height: number };
  fontPx: number;
  /** pixels per unit of price */
  unit: number;
  plot: Box;
  points: PricePoint[];
  columns: Array<{ day: number; box: Box }>;
  dayTexts: PriceBox[];
  priceTexts: PriceBox[];
  headers: PriceBox[];
  lowLine: { x1: number; x2: number; y: number } | null;
  trade: TradeShape | null;
  /** the best trade, only while it is not the one already drawn */
  best: TradeShape | null;
  profitPill: PriceBox | null;
  tags: Array<PriceBox & { day: number; caretX: number }>;
  gauge: {
    now: { text: PriceBox; track: PriceBox; fraction: number };
    best: { text: PriceBox; swatch: Box; track: PriceBox; fraction: number };
  };
  /** everything that must be disjoint: text, points, pills, bars of the gauge */
  boxes: PriceBox[];
}

export function textWidth(text: string, fontPx: number): number {
  return Math.ceil(text.length * fontPx * MONO_ADVANCE);
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

export function nowText(frame: PriceChartScene): string {
  const { prices, trade, low } = frame;
  if (trade) return `sell ${prices[trade.sell]} − buy ${prices[trade.buy]} = ${trade.profit}`;
  if (low !== null) return `buy at ${prices[low]}`;
  return "no trade = 0";
}

export function layoutPriceChart(
  frame: PriceChartScene,
  size: { width: number; height: number },
): PriceChartLayout {
  const { prices, today, stage } = frame;
  const { width: W, height: H } = size;
  const n = prices.length;
  const fontPx = clamp(Math.round(Math.min(W / 48, H / 20)), FONT_FLOOR, 17);
  const rowH = fontPx + 6;
  const pillH = fontPx + 6;

  // gauge: two halves on one row when wide, two rows when narrow. The rows depend on the width
  // only, so the chart never moves between steps.
  const longest = textWidth(`sell ${MAX} − buy ${MAX} = ${MAX}`, fontPx);
  const wide = W >= 2 * (longest + 110);
  const cellW = wide ? (W - 2 * PAD - 28) / 2 : W - 2 * PAD;
  const top = 6;
  const gaugeRow = (x: number, y: number) => ({
    text: { x, y, h: rowH },
    track: {
      x: x + longest + 10,
      y: y + rowH / 2 - 5,
      w: Math.min(260, cellW - longest - 10),
      h: 10,
    },
  });
  const g1 = gaugeRow(PAD, top);
  const g2 = gaugeRow(wide ? PAD + cellW + 28 : PAD, wide ? top : top + rowH);
  const gaugeBottom = top + rowH * (wide ? 1 : 2);

  // table under the chart
  const caretH = 6;
  const tagY = H - 4 - pillH;
  const priceY = tagY - caretH - 2 - rowH;
  const dayY = priceY - rowH;
  const headW = textWidth("price", fontPx);
  const x0 = PAD + headW + 6;
  const pitch = Math.min((W - PAD - x0) / n, 150);
  // on the narrowest columns a smaller point leaves room for the profit label next to it
  const r = fontPx >= 15 ? 6 : pitch < 22 ? 3 : 4;
  const chartW = pitch * n;
  const xStart = x0 + (W - PAD - x0 - chartW) / 2;
  const cx = (i: number): number => xStart + pitch * (i + 0.5);

  // chart: headroom above the highest point for the profit pill
  const plotTop = gaugeBottom + 4 + pillH + 4 + r;
  const plotBottom = dayY - 6 - r;
  const plotH = Math.max(1, plotBottom - plotTop);
  const lowest = Math.min(...prices);
  const range = Math.max(...prices) - lowest;
  const unit = range === 0 ? 0 : plotH / range;
  const cy = (i: number): number =>
    range === 0 ? plotTop + plotH / 2 : plotBottom - (prices[i]! - lowest) * unit;

  const points: PricePoint[] = prices.map((_, i) => ({
    day: i,
    cx: cx(i),
    cy: cy(i),
    r,
    state: frame.states[i] ?? "idle",
  }));

  const barW = clamp(pitch * 0.4, 8, 22);
  const shape = (t: { buy: number; sell: number }): TradeShape => ({
    buyDay: t.buy,
    sellDay: t.sell,
    x1: cx(t.buy),
    x2: cx(t.sell),
    lowY: cy(t.buy),
    bar: { x: cx(t.sell) - barW / 2, y: cy(t.sell), w: barW, h: cy(t.buy) - cy(t.sell) },
  });
  const trade = frame.trade ? shape(frame.trade) : null;
  const sameTrade =
    frame.trade !== null &&
    frame.best !== null &&
    frame.trade.buy === frame.best.buy &&
    frame.trade.sell === frame.best.sell;
  const best = frame.best && !sameTrade ? shape(frame.best) : null;

  let profitPill: PriceBox | null = null;
  if (trade && frame.trade) {
    const text = `+${frame.trade.profit}`;
    const w = textWidth(text, fontPx) + 8;
    // in the middle of the bar when it is tall enough, otherwise just above the selling point
    const fits = trade.bar.h >= pillH + 2 * r + 4;
    const y = fits ? trade.bar.y + trade.bar.h / 2 - pillH / 2 : trade.bar.y - r - 3 - pillH;
    profitPill = { id: "profit", kind: "pill", x: trade.x2 - w / 2, y, w, h: pillH, text };
  }

  // tags under the table, pushed apart when their days are neighbours
  const wanted: Array<{ day: number; text: string }> =
    stage === "done"
      ? frame.best
        ? [
            { day: frame.best.buy, text: "buy" },
            { day: frame.best.sell, text: "sell" },
          ]
        : []
      : frame.low === today
        ? [{ day: today, text: "buy today" }]
        : [
            { day: frame.low!, text: "buy" },
            { day: today, text: "today" },
          ];
  const tags = wanted.map((t) => {
    const w = textWidth(t.text, fontPx) + 12;
    return {
      id: `tag-${t.text}`,
      kind: "tag" as const,
      day: t.day,
      caretX: cx(t.day),
      text: t.text,
      x: clamp(cx(t.day) - w / 2, 4, W - 4 - w),
      y: tagY,
      w,
      h: pillH,
    };
  });
  if (tags.length === 2) {
    const [a, b] = tags as [(typeof tags)[0], (typeof tags)[0]];
    const need = a.x + a.w + 4 - b.x;
    if (need > 0) {
      const left = Math.min(need / 2, a.x - 4);
      a.x -= left;
      b.x += need - left;
      const over = b.x + b.w - (W - 4);
      if (over > 0) {
        b.x -= over;
        a.x -= over;
      }
    }
  }

  const cellText = (prefix: string, i: number, text: string, y: number): PriceBox => {
    const w = textWidth(text, fontPx);
    return { id: `${prefix}-${i}`, kind: "text", x: cx(i) - w / 2, y, w, h: rowH, text };
  };
  const dayTexts = prices.map((_, i) => cellText("day", i, String(i + 1), dayY));
  const priceTexts = prices.map((p, i) => cellText("price", i, String(p), priceY));
  const headers: PriceBox[] = [
    { id: "head-day", kind: "text", x: PAD, y: dayY, w: headW, h: rowH, text: "day" },
    { id: "head-price", kind: "text", x: PAD, y: priceY, w: headW, h: rowH, text: "price" },
  ];

  const now = nowText(frame);
  const bestStr = `best ${frame.best?.profit ?? 0}`;
  const swatch: Box = { x: g2.text.x, y: g2.text.y + rowH / 2 - 5, w: 14, h: 10 };
  const gauge: PriceChartLayout["gauge"] = {
    now: {
      text: { id: "now", kind: "text", ...g1.text, w: textWidth(now, fontPx), text: now },
      track: { id: "now-track", kind: "track", ...g1.track },
      fraction: range === 0 ? 0 : (frame.trade?.profit ?? 0) / range,
    },
    best: {
      text: {
        id: "best",
        kind: "text",
        ...g2.text,
        x: g2.text.x + 20,
        w: textWidth(bestStr, fontPx),
        text: bestStr,
      },
      swatch,
      // on one row the bar follows its own short label; on two rows both bars line up
      track: {
        id: "best-track",
        kind: "track",
        ...g2.track,
        x: wide ? g2.text.x + 20 + textWidth(`best ${MAX}`, fontPx) + 10 : g2.track.x,
      },
      fraction: range === 0 ? 0 : (frame.best?.profit ?? 0) / range,
    },
  };

  const boxes: PriceBox[] = [
    gauge.now.text,
    gauge.now.track,
    { id: "best-swatch", kind: "track", ...swatch },
    gauge.best.text,
    gauge.best.track,
    ...points.map((p) => ({
      id: `dot-${p.day}`,
      kind: "dot" as const,
      x: p.cx - r,
      y: p.cy - r,
      w: 2 * r,
      h: 2 * r,
    })),
    ...(profitPill ? [profitPill] : []),
    ...headers,
    ...dayTexts,
    ...priceTexts,
    ...tags,
  ];

  return {
    size,
    fontPx,
    unit,
    plot: { x: xStart, y: plotTop, w: chartW, h: plotH },
    points,
    columns: prices.map((_, i) => ({
      day: i,
      box: { x: cx(i) - pitch / 2 + 1, y: dayY, w: pitch - 2, h: 2 * rowH },
    })),
    dayTexts,
    priceTexts,
    headers,
    lowLine: frame.low === null ? null : { x1: cx(frame.low), x2: cx(today), y: cy(frame.low) },
    trade,
    best,
    profitPill,
    tags,
    gauge,
    boxes,
  };
}

/** widest number the gauge must hold */
const MAX = 99;
