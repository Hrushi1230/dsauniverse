import type { CardsScene } from "@/engine/types";
import {
  allBoxes,
  PAD,
  startBoard,
  textAt,
  TOP,
  type BoardDrawing,
  type NamedBox,
} from "@/lib/scenes/board";
import { clamp, roomScale } from "@/lib/scenes/text";

export interface CardsLayout extends BoardDrawing {
  boxes: NamedBox[];
}

/** A lane for the card in hand, the row on the table, its indices, then the verdicts. */
export function layoutCards(f: CardsScene, size: { width: number; height: number }): CardsLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const pitch = Math.min((W - 2 * PAD) / f.size, 96 * big);
  const w = pitch - clamp(pitch * 0.12, 2, 10);
  const x0 = (W - pitch * f.size + pitch - w) / 2;
  const cx = (slot: number): number => x0 + pitch * slot + w / 2;

  const top = TOP + rowH + 6;
  const lift = 14;
  const under = 4 + rowH + (f.marks ? rowH + 2 : 0);
  const room = H - 5 - top - lift - under;
  const h = clamp(Math.min(w * 1.25, room / 2), rowH + 4, 110 * big);
  const heldY = top + Math.max(0, room - 2 * h) / 2;
  const rowY = heldY + h + lift;

  for (let i = 0; i < f.size; i += 1) {
    d.slots.push({ x: x0 + pitch * i, y: rowY, w, h });
    d.texts.push(textAt(d, `index-${i}`, String(i), cx(i), rowY + h + 4, W));
    const mark = f.marks?.[i];
    if (mark) d.texts.push(textAt(d, `mark-${i}`, mark, cx(i), rowY + h + 6 + rowH, W, "hot"));
  }
  const face = clamp(Math.floor(Math.min(h * 0.42, w / (3 * 0.62))), fontPx, 34 * big);
  d.tiles = f.cards.map((c) => ({
    id: c.id,
    text: c.text,
    state: c.state,
    fontPx: face,
    x: x0 + pitch * c.slot,
    y: c.held ? heldY : rowY,
    w,
    h,
  }));
  return { ...d, boxes: allBoxes(d) };
}
