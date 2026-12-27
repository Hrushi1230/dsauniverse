import type { CellState, DpGridScene } from "@/engine/types";
import type { Box } from "@/lib/scenes/rect";
import { clamp, FONT_FLOOR, roomScale, sceneFont, textWidth } from "@/lib/scenes/text";

/**
 * Where everything in a table scene goes. Pure geometry, one unit = one pixel.
 * Cells are separated by gutters, and arrows live only in the gutters, so an arrow
 * can never run over a number.
 */
const PAD = 8;
export interface GridBox extends Box {
  id: string;
  text?: string;
}
export interface GridArrow {
  key: string;
  /** centre of the arrow, and the angle it points at (0 = right) */
  x: number;
  y: number;
  angle: number;
  length: number;
  tone: "chosen" | "looked" | "trail";
}
export interface DpGridLayout {
  fontPx: number;
  cellFontPx: number;
  gutter: number;
  cells: Array<GridBox & { r: number; c: number; value: number | null; state: CellState }>;
  /** the cost of each cell in its corner, and the room left under it for the value */
  costs: Array<{ corner: GridBox; rest: Box; state: CellState }>;
  rowHeads: Array<GridBox & { hot: boolean }>;
  colHeads: Array<GridBox & { hot: boolean }>;
  arrows: GridArrow[];
  readout: GridBox[];
  boxes: GridBox[];
}

export function layoutDpGrid(
  frame: DpGridScene,
  size: { width: number; height: number },
): DpGridLayout {
  const { width: W, height: H } = size;
  const rows = frame.rowLabels.length;
  const cols = frame.colLabels.length;
  const fontPx = sceneFont(W, H);
  const big = roomScale(W, H);
  const rowH = fontPx + 5;
  const top = 9;

  const headW = Math.max(...frame.rowLabels.map((t) => textWidth(t, fontPx))) + 8;
  const gridTop = top + rowH + 4 + rowH + 3;
  const roomX = W - 2 * PAD - headW;
  const roomY = H - 5 - gridTop;
  const gutter = clamp(Math.min(roomX / cols, roomY / rows) * 0.26, 8, 20 * big);
  const cellW = Math.min((roomX + gutter) / cols - gutter, 84 * big);
  const cellH = Math.min((roomY + gutter) / rows - gutter, cellW, 60 * big);
  const px = cellW + gutter;
  const py = cellH + gutter;
  const x0 = PAD + headW + (roomX - (px * cols - gutter)) / 2;
  const y0 = gridTop + (roomY - (py * rows - gutter)) / 2;
  const free = frame.costs ? (cellH - fontPx - 2) * 0.86 : cellH * 0.55;
  const cellFontPx = clamp(
    Math.floor(Math.min(free, (cellW - 3) / (Math.max(frame.digits, 2) * 0.62))),
    FONT_FLOOR,
    26 * big,
  );

  const cells = frame.values.map((value, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    return {
      id: `cell-${r}-${c}`,
      r,
      c,
      value,
      text: value === null ? undefined : String(value),
      state: frame.states[i] ?? ("idle" as CellState),
      x: x0 + px * c,
      y: y0 + py * r,
      w: cellW,
      h: cellH,
    };
  });
  const costs = (frame.costs ?? []).map((cost, i) => {
    const c = cells[i]!;
    const text = String(cost);
    return {
      corner: {
        id: `cost-${c.r}-${c.c}`,
        text,
        x: c.x + 4,
        y: c.y + 2,
        w: textWidth(text, fontPx),
        h: fontPx,
      },
      rest: { x: c.x, y: c.y + fontPx + 2, w: c.w, h: c.h - fontPx - 2 },
      state: c.state,
    };
  });
  const rowHeads = frame.rowLabels.map((text, r) => {
    const w = textWidth(text, fontPx);
    return {
      id: `row-${r}`,
      text,
      hot: frame.current?.r === r,
      x: x0 - 8 - w,
      y: y0 + py * r + (cellH - rowH) / 2,
      w,
      h: rowH,
    };
  });
  const colHeads = frame.colLabels.map((text, c) => {
    const w = textWidth(text, fontPx);
    return {
      id: `col-${c}`,
      text,
      hot: frame.current?.c === c,
      x: x0 + px * c + (cellW - w) / 2,
      y: y0 - 3 - rowH,
      w,
      h: rowH,
    };
  });

  const arrow = (
    from: { r: number; c: number },
    to: { r: number; c: number },
    tone: GridArrow["tone"],
  ): GridArrow => {
    const dr = to.r - from.r;
    const dc = to.c - from.c;
    const diagonal = dr !== 0 && dc !== 0;
    const col = Math.min(from.c, to.c);
    const row = Math.min(from.r, to.r);
    return {
      key: `${from.r}-${from.c}>${to.r}-${to.c}`,
      tone,
      x: x0 + px * col + (dc === 0 ? cellW / 2 : cellW + gutter / 2),
      y: y0 + py * row + (dr === 0 ? cellH / 2 : cellH + gutter / 2),
      angle: (Math.atan2(dr, dc) * 180) / Math.PI,
      length: diagonal ? gutter * 1.3 : gutter - 1,
    };
  };
  const arrows = [
    ...(frame.current
      ? frame.sources.map((s) => arrow(s, frame.current!, s.chosen ? "chosen" : "looked"))
      : []),
    ...frame.trail.slice(1).map((to, i) => arrow(frame.trail[i]!, to, "trail" as const)),
  ];

  let rx = PAD;
  const readout = frame.readout.map((text, i) => {
    const w = textWidth(text, fontPx);
    const box = { id: `readout-${i}`, text, x: rx, y: top, w, h: rowH };
    rx += w + 14;
    return box;
  });

  return {
    fontPx,
    cellFontPx,
    gutter,
    cells,
    costs,
    rowHeads,
    colHeads,
    arrows,
    readout,
    boxes: [...cells.map((c) => ({ ...c })), ...rowHeads, ...colHeads, ...readout],
  };
}
