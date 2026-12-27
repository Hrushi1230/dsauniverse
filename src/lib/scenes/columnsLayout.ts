import type { ColumnsScene } from "@/engine/types";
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

export interface ColumnsLayout extends BoardDrawing {
  /** the ground the blocks stand on */
  ground: { x1: number; x2: number; y: number };
  boxes: NamedBox[];
}

/** Numbers over their answers, then a column of blocks per value over its running total. */
export function layoutColumns(
  f: ColumnsScene,
  size: { width: number; height: number },
): ColumnsLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const gutter = textWidth("smaller", fontPx) + 8;
  const room = W - 2 * PAD - gutter;
  const wide = Math.min(room / f.columns, 72 * big);
  const colW = wide - 4;

  // blocks take the height first; what a low pile leaves over makes the number rows taller
  const least = rowH + 5 * big;
  const fixed = TOP + rowH + 5 + 3 + 10 + 3 + rowH + 1 + 5;
  const cap = Math.min(56 * big, colW * 1.4);
  const spare = H - fixed - 3 * least - cap * f.peak;
  const cellH = least + clamp(spare / 3, 0, 18 * big);
  const cellFont = clamp(Math.floor(cellH * 0.5), fontPx, 26 * big);

  const label = (text: string, x: number, y: number): void =>
    void d.texts.push({
      id: `label-${text}`,
      text,
      tone: "muted",
      x: x - gutter,
      y,
      w: textWidth(text, fontPx),
      h: rowH,
    });
  const mid = (cellH - rowH) / 2;

  const n = f.input.length;
  const step = Math.min(room / n, 72 * big);
  const nx = PAD + gutter + (room - step * n) / 2;
  const numsY = TOP + rowH + 5;
  const answerY = numsY + cellH + 3;
  label("nums", nx, numsY + mid);
  label("answer", nx, answerY + mid);

  const cx = PAD + gutter + (room - wide * f.columns) / 2;
  const totalY = H - 5 - cellH;
  const axisY = totalY - rowH - 1;
  label("value", cx, axisY);
  label("smaller", cx, totalY + mid);

  const top = answerY + cellH + 10;
  const ground = axisY - 3;
  const tall = Math.min((ground - top) / f.peak, cap);

  f.below.forEach((b, v) => {
    const x = cx + wide * v;
    d.texts.push(textAt(d, `value-${v}`, String(v), x + colW / 2, axisY, W));
    const box = { x, y: totalY, w: colW, h: cellH };
    d.slots.push(box);
    if (b)
      d.tiles.push({
        id: `below-${v}`,
        text: String(b.value),
        state: b.state,
        fontPx: cellFont,
        ...box,
      });
  });
  f.input.forEach((t, i) => {
    const box = { x: nx + step * i, y: numsY, w: step - 4, h: cellH };
    d.tiles.push({
      id: `num-${i}`,
      text: String(t.value),
      state: t.state,
      fontPx: cellFont,
      ...box,
    });
    const under = { ...box, y: answerY };
    d.slots.push(under);
    const a = f.answers[i];
    if (a)
      d.tiles.push({
        id: `answer-${i}`,
        text: String(a.value),
        state: a.state,
        fontPx: cellFont,
        ...under,
        from: { x: cx + wide * t.value + (colW - under.w) / 2, y: totalY },
      });
  });
  for (const b of f.blocks)
    d.tiles.push({
      id: `block-${b.from}`,
      text: "",
      state: b.state,
      fontPx,
      x: cx + wide * b.column,
      y: ground - tall * (b.level + 1),
      w: colW,
      h: tall - Math.min(3, tall * 0.2),
      from: { x: nx + step * b.from + (step - 4 - colW) / 2, y: numsY },
    });
  return {
    ...d,
    ground: { x1: cx - 2, x2: cx + wide * f.columns - 2, y: ground },
    boxes: allBoxes(d),
  };
}
