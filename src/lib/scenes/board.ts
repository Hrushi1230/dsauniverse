import type { CellState } from "@/engine/types";
import type { Box } from "@/lib/scenes/rect";
import { sceneFont, textWidth } from "@/lib/scenes/text";

/**
 * What the row, tower, thermometer, ledger and bin scenes have in common: tiles that travel,
 * texts, empty slots and pointer tags. A layout fills one of these in; `Board` paints it.
 */
export const PAD = 8;
export const TOP = 9;

export interface BoardTile extends Box {
  id: string;
  text: string;
  /** a second line, smaller in weight, under the text */
  sub?: string;
  state: CellState;
  fontPx: number;
  /** drawn as a coin or a graph node */
  round?: boolean;
  /** where a tile that just appeared comes from */
  from?: { x: number; y: number };
}
export interface BoardText extends Box {
  id: string;
  text: string;
  tone: "title" | "muted" | "hot";
  /** written on something in this state, so it takes that state's ink */
  on?: CellState;
}
export interface BoardTag extends Box {
  id: string;
  text: string;
  cx: number;
  /** the stem ends here, on top of the tile */
  stemTo: number;
}
export interface BoardDrawing {
  fontPx: number;
  rowH: number;
  tiles: BoardTile[];
  texts: BoardText[];
  slots: Box[];
  tags: BoardTag[];
}
export interface NamedBox extends Box {
  id: string;
  text?: string;
}

export function startBoard(
  readout: string[],
  size: { width: number; height: number },
): BoardDrawing {
  const fontPx = sceneFont(size.width, size.height);
  const rowH = fontPx + 5;
  let x = PAD;
  const texts = readout.map((text, i): BoardText => {
    const w = textWidth(text, fontPx);
    const box = { id: `readout-${i}`, text, tone: "title" as const, x, y: TOP, w, h: rowH };
    x += w + 16;
    return box;
  });
  return { fontPx, rowH, tiles: [], texts, slots: [], tags: [] };
}

/** A text box centred on `cx`, kept inside the canvas. */
export function textAt(
  d: BoardDrawing,
  id: string,
  text: string,
  cx: number,
  y: number,
  width: number,
  tone: BoardText["tone"] = "muted",
): BoardText {
  const w = textWidth(text, d.fontPx);
  const x = Math.min(Math.max(cx - w / 2, PAD), width - PAD - w);
  return { id, text, tone, x, y, w, h: d.rowH };
}

export const allBoxes = (d: BoardDrawing): NamedBox[] => [...d.texts, ...d.tiles, ...d.tags];

/** Lays boxes of the given widths left to right, wrapping like words, each row centred. */
export function flow(
  widths: number[],
  width: number,
  gap: number,
): { spots: Array<{ x: number; row: number }>; rows: number } {
  let x = PAD;
  let row = 0;
  const spots = widths.map((w) => {
    if (x > PAD && x + w > width - PAD) {
      x = PAD;
      row += 1;
    }
    const spot = { x, row };
    x += w + gap;
    return spot;
  });
  const rows = widths.length === 0 ? 0 : row + 1;
  for (let r = 0; r < rows; r += 1) {
    const mine = spots.filter((s) => s.row === r);
    const last = mine[mine.length - 1]!;
    const right = last.x + widths[spots.indexOf(last)]!;
    for (const s of mine) s.x += Math.max(0, width - PAD - right) / 2;
  }
  return { spots, rows };
}

/** The calls of a run as chips under the readout; returns the y where they end. */
export function callTrack(
  d: BoardDrawing,
  track: Array<{ text: string; sub?: string; shown?: boolean; state: CellState }>,
  width: number,
): { chips: Box[]; bottom: number } {
  const two = track.some((t) => t.sub !== undefined);
  const h = (two ? 2 * d.rowH - 2 : d.rowH) + 6;
  const widths = track.map(
    (t) => Math.max(textWidth(t.text, d.fontPx), textWidth(t.sub ?? "", d.fontPx)) + 12,
  );
  const { spots, rows } = flow(widths, width, 5);
  const top = TOP + d.rowH + 6;
  const chips = spots.map((s, i) => ({ x: s.x, y: top + s.row * (h + 5), w: widths[i]!, h }));
  track.forEach((t, i) =>
    d.tiles.push({
      id: `track-${i}`,
      text: t.text,
      ...(t.sub === undefined ? {} : { sub: t.shown ? t.sub : "" }),
      state: t.state,
      fontPx: d.fontPx,
      ...chips[i]!,
    }),
  );
  return { chips, bottom: top + rows * (h + 5) };
}
