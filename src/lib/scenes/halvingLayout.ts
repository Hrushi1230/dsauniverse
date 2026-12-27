import type { HalvingScene } from "@/engine/types";
import type { Box } from "@/lib/scenes/rect";
import {
  allBoxes,
  PAD,
  startBoard,
  textAt,
  TOP,
  type BoardDrawing,
  type NamedBox,
} from "@/lib/scenes/board";
import { clamp, roomScale, textWidth } from "@/lib/scenes/text";

export interface HalvingLayout extends BoardDrawing {
  boxes: NamedBox[];
}

/** One row per look. A number keeps its column, so the eye can follow it straight down. */
export function layoutHalving(
  f: HalvingScene,
  size: { width: number; height: number },
): HalvingLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const n = f.values.length;
  const gutter = textWidth("look 1", fontPx) + 6;
  const pitch = Math.min((W - 2 * PAD - gutter) / n, 92 * big);
  const w = pitch - clamp(pitch * 0.1, 2, 8);
  const x0 = Math.max(PAD + gutter, (W - pitch * n) / 2);

  const top = TOP + rowH + 6;
  const room = H - 5 - top - rowH - 2;
  const rowGap = 8;
  const h = clamp(Math.min(room / f.capacity - rowGap, Math.max(w * 1.1, 34)), rowH + 3, 60 * big);
  const y0 = top + (room - f.capacity * (h + rowGap) + rowGap) / 2;
  const spot = (r: number, i: number): Box => ({
    x: x0 + pitch * i,
    y: y0 + rowH + 2 + r * (h + rowGap),
    w,
    h,
  });
  const face = clamp(Math.floor(Math.min(h * 0.5, w / (3 * 0.62))), fontPx, 28 * big);

  f.values.forEach((_, i) =>
    d.texts.push(textAt(d, `index-${i}`, String(i), x0 + pitch * i + w / 2, y0, W)),
  );
  f.rows.forEach((row, r) => {
    const y = spot(r, 0).y + (h - rowH) / 2;
    const text = `look ${r + 1}`;
    d.texts.push({
      id: `row-${r}`,
      text,
      tone: "muted",
      x: x0 - gutter,
      y,
      w: textWidth(text, fontPx),
      h: rowH,
    });
    row.cells.forEach((state, k) => {
      const i = row.lo + k;
      d.tiles.push({
        id: `cell-${r}-${i}`,
        text: String(f.values[i]),
        state,
        fontPx: face,
        ...spot(r, i),
        ...(r > 0 ? { from: { x: spot(r, i).x, y: spot(r - 1, i).y } } : {}),
      });
    });
  });
  return { ...d, boxes: allBoxes(d) };
}
