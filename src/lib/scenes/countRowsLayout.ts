import type { CountRowsScene } from "@/engine/types";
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

export interface CountRowsLayout extends BoardDrawing {
  lines: Array<{ key: string; x1: number; y1: number; x2: number; y2: number }>;
  carry: { x: number; y: number; length: number } | null;
  boxes: NamedBox[];
}
const ROWS = ["input", "count", "output"] as const;

/** Three rows. Lines live only in the two empty strips between them. */
export function layoutCountRows(
  f: CountRowsScene,
  size: { width: number; height: number },
): CountRowsLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const n = f.input.length;
  const k = f.counts.length;
  const labelW = textWidth("output", fontPx) + 8;
  const most = Math.max(n, k);
  const pitch = Math.min((W - 2 * PAD - labelW) / most, 92 * big);
  const gap = clamp(pitch * 0.14, 3, 10);
  const w = pitch - gap;
  const left = Math.max(PAD + labelW, (W - pitch * most + gap) / 2);
  const mid = left + (pitch * most - gap) / 2;
  const x = (count: number, i: number): number => mid - (pitch * count - gap) / 2 + pitch * i;

  const top = TOP + rowH + 8;
  const room = H - 5 - top - 2 * rowH - 6;
  // each strip is as tall as two thirds of a tile, so a line has a direction to it
  const h = clamp(Math.min(w, room / 4.3), 20, 72 * big);
  const strip = clamp((room - 3 * h) / 2, 12, h * 1.1);
  const y0 = top + Math.max(0, room - 3 * h - 2 * strip) / 2;
  const headY = y0 + h + strip;
  const y1 = headY + rowH + 1;
  const y2 = y1 + h + strip;
  const box = (count: number, i: number, y: number): Box => ({ x: x(count, i), y, w, h });
  const font = clamp(Math.floor(Math.min(h * 0.5, w / (2.4 * 0.62))), fontPx, 28 * big);

  ROWS.forEach((text, r) =>
    d.texts.push({
      id: `label-${text}`,
      text,
      tone: "muted",
      x: left - labelW,
      y: [y0, y1, y2][r]! + (h - rowH) / 2,
      w: textWidth(text, fontPx),
      h: rowH,
    }),
  );
  f.input.forEach((t, i) =>
    d.tiles.push({ id: `in-${i}`, text: t.text, state: t.state, fontPx: font, ...box(n, i, y0) }),
  );
  f.counts.forEach((c, v) => {
    const b = box(k, v, y1);
    const lit = f.read?.to === v || f.write?.from === v;
    d.texts.push(textAt(d, `value-${v}`, String(v), b.x + w / 2, headY, W, lit ? "hot" : "muted"));
    d.tiles.push({ id: `count-${v}`, text: String(c.value), state: c.state, fontPx: font, ...b });
  });
  for (let i = 0; i < n; i += 1) {
    const b = box(n, i, y2);
    d.slots.push(b);
    d.texts.push(textAt(d, `index-${i}`, String(i), b.x + w / 2, y2 + h + 2, W));
  }
  for (const t of f.output) {
    const from = box(n, t.from, y0);
    d.tiles.push({
      id: `out-${t.from}`,
      text: t.text,
      state: t.state,
      fontPx: font,
      ...box(n, t.slot, y2),
      from: { x: from.x, y: from.y },
    });
  }
  const lines: CountRowsLayout["lines"] = [];
  if (f.read)
    lines.push({
      key: "read",
      x1: x(n, f.read.from) + w / 2,
      y1: y0 + h + 1,
      x2: x(k, f.read.to) + w / 2,
      y2: headY - 1,
    });
  if (f.write)
    lines.push({
      key: "write",
      x1: x(k, f.write.from) + w / 2,
      y1: y1 + h + 1,
      x2: x(n, f.write.to) + w / 2,
      y2: y2 - 1,
    });
  const carry =
    f.carry === null ? null : { x: x(k, f.carry) + w / 2, y: y1 + h + 1, length: pitch };
  return { ...d, lines, carry, boxes: allBoxes(d) };
}
