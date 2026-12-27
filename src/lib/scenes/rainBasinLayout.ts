import type { CellState, RainBasinScene } from "@/engine/types";
import type { Box } from "@/lib/scenes/rect";
import { clamp, sceneFont, textWidth } from "@/lib/scenes/text";

/**
 * Where everything in the rain basin goes. Pure geometry, one unit = one pixel.
 *
 * Top to bottom: readout, the ground with its water, a table (index, height, water) whose
 * columns line up with the ground, then the L and R tags. The wall heights are written in
 * the side margins, level with their lines, so no number ever sits on the drawing.
 */
const PAD = 8;
export interface BasinBox extends Box {
  id: string;
  text?: string;
}
export interface RainBasinLayout {
  fontPx: number;
  /** pixels per unit of height */
  unit: number;
  plot: Box;
  /** y of every whole height, so water can be counted in unit squares */
  grid: number[];
  bars: Array<Box & { index: number; state: CellState }>;
  water: Array<Box & { index: number }>;
  columns: Box[];
  headers: BasinBox[];
  texts: Array<BasinBox & { index: number; row: "index" | "height" | "water" }>;
  readout: Array<BasinBox & { swatch: Box | null }>;
  /** wall levels, each reaching from its own edge to the column being settled */
  leftLine: { x1: number; x2: number; y: number; label: BasinBox } | null;
  rightLine: { x1: number; x2: number; y: number; label: BasinBox } | null;
  tags: Array<BasinBox & { index: number; caretX: number }>;
  boxes: BasinBox[];
}

export function layoutRainBasin(
  frame: RainBasinScene,
  size: { width: number; height: number },
): RainBasinLayout {
  const { width: W, height: H } = size;
  const { heights } = frame;
  const n = heights.length;
  const fontPx = sceneFont(W, H);
  const rowH = fontPx + 5;
  const top = 9;

  const headW = textWidth("height", fontPx);
  const gutter = textWidth("12", fontPx) + 6;
  const x0 = PAD + headW + 6;
  const x1 = W - 4 - gutter;
  const plotTop = top + rowH + 12;
  const tagH = fontPx + 6;
  const tagY = H - 4 - tagH;
  const waterY = tagY - 8 - rowH;
  const heightY = waterY - rowH;
  const indexY = heightY - rowH;
  const plotBottom = indexY - 5;
  const plotH = plotBottom - plotTop;
  const tallest = Math.max(1, ...heights);
  const unit = plotH / tallest;
  // unit squares where there is room for them, never wider than twice their height
  const pitch = Math.min((x1 - x0) / n, Math.max(unit * 2, 30), 120);
  const xs = x0 + (x1 - x0 - pitch * n) / 2;
  const cx = (i: number): number => xs + pitch * (i + 0.5);
  const y = (v: number): number => plotBottom - v * unit;
  const plot = { x: xs, y: plotTop, w: pitch * n, h: plotH };

  const column = (i: number, from: number, to: number): Box => ({
    x: xs + pitch * i,
    y: y(to),
    w: pitch,
    h: (to - from) * unit,
  });
  const bars = heights.map((v, index) => ({
    ...column(index, 0, v),
    index,
    state: frame.states[index] ?? ("idle" as CellState),
  }));
  const water = frame.water.flatMap((v, index) =>
    v ? [{ ...column(index, heights[index]!, heights[index]! + v), index }] : [],
  );

  const texts: RainBasinLayout["texts"] = [];
  const cell = (row: "index" | "height" | "water", index: number, text: string, at: number) => {
    const w = textWidth(text, fontPx);
    texts.push({
      id: `${row}-${index}`,
      row,
      index,
      text,
      x: cx(index) - w / 2,
      y: at,
      w,
      h: rowH,
    });
  };
  heights.forEach((v, i) => {
    cell("index", i, String(i), indexY);
    cell("height", i, String(v), heightY);
    const settled = frame.water[i];
    if (settled !== null && settled !== undefined) cell("water", i, String(settled), waterY);
  });
  const headers = (
    [
      ["index", indexY],
      ["height", heightY],
      ["water", waterY],
    ] as const
  ).map(([text, at]) => ({
    id: `head-${text}`,
    text,
    x: PAD,
    y: at,
    w: textWidth(text, fontPx),
    h: rowH,
  }));

  let rx = PAD;
  const readout = [
    `leftMax ${frame.leftMax}`,
    `rightMax ${frame.rightMax}`,
    `water ${frame.total}`,
  ].map((text, i) => {
    const swatch = i === 2 ? { x: rx, y: top + rowH / 2 - 5, w: 10, h: 10 } : null;
    if (swatch) rx += 15;
    const w = textWidth(text, fontPx);
    const box = { id: `readout-${i}`, text, x: rx, y: top, w, h: rowH, swatch };
    rx += w + 12;
    return box;
  });

  const label = (id: string, v: number, x: number): BasinBox => {
    const text = String(v);
    return { id, text, x, y: y(v) - rowH / 2, w: textWidth(text, fontPx), h: rowH };
  };
  const leftLabelX = xs - 5 - textWidth(String(frame.leftMax), fontPx);
  const leftLine =
    frame.left !== null && frame.leftMax > 0
      ? {
          x1: xs,
          x2: xs + pitch * (frame.left + 1),
          y: y(frame.leftMax),
          label: label("left-label", frame.leftMax, leftLabelX),
        }
      : null;
  const rightLine =
    frame.right !== null && frame.rightMax > 0
      ? {
          x1: xs + pitch * frame.right,
          x2: xs + pitch * n,
          y: y(frame.rightMax),
          label: label("right-label", frame.rightMax, xs + pitch * n + 5),
        }
      : null;

  const wanted =
    frame.left === null || frame.right === null
      ? []
      : frame.left === frame.right
        ? [{ text: "L R", index: frame.left }]
        : [
            { text: "L", index: frame.left },
            { text: "R", index: frame.right },
          ];
  const tags = wanted.map((t) => {
    const w = textWidth(t.text, fontPx) + 12;
    return {
      id: `tag-${t.text}`,
      text: t.text,
      index: t.index,
      caretX: cx(t.index),
      x: clamp(cx(t.index) - w / 2, 2, W - 2 - w),
      y: tagY,
      w,
      h: tagH,
    };
  });
  if (tags.length === 2) {
    const need = tags[0]!.x + tags[0]!.w + 3 - tags[1]!.x;
    if (need > 0) {
      tags[0]!.x -= need / 2;
      tags[1]!.x += need / 2;
    }
  }

  const boxes: BasinBox[] = [
    ...readout,
    ...readout.flatMap((r) => (r.swatch ? [{ id: "swatch", ...r.swatch }] : [])),
    { id: "plot", ...plot },
    ...headers,
    ...texts,
    ...tags,
    ...(leftLine ? [leftLine.label] : []),
    ...(rightLine ? [rightLine.label] : []),
  ];
  return {
    fontPx,
    unit,
    plot,
    grid: Array.from({ length: tallest }, (_, i) => y(i + 1)),
    bars,
    water,
    columns: heights.map((_, i) => ({
      x: xs + pitch * i + 1,
      y: indexY,
      w: pitch - 2,
      h: 3 * rowH,
    })),
    headers,
    texts,
    readout,
    leftLine,
    rightLine,
    tags,
    boxes,
  };
}
