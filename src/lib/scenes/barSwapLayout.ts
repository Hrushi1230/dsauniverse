import type { BarSwapScene, CellState } from "@/engine/types";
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

export interface BarSwapLayout extends BoardDrawing {
  boxes: NamedBox[];
}

/** Bars as tall as their rank, each over its index. */
export function standBars(
  d: BoardDrawing,
  bars: Array<{ id: string; value: number; slot: number; state: CellState }>,
  { width: W, top, labelY, big }: { width: number; top: number; labelY: number; big: number },
): void {
  const { fontPx, rowH } = d;
  const n = bars.length;
  const pitch = Math.min((W - 2 * PAD) / n, 96 * big);
  const w = pitch - clamp(pitch * 0.12, 2, 10);
  const x0 = (W - pitch * n + pitch - w) / 2;
  const order = [...new Set(bars.map((b) => b.value))].sort((a, z) => a - z);
  const tall = labelY - 3 - top;
  const low = rowH + 6;
  for (let i = 0; i < n; i += 1)
    d.texts.push(textAt(d, `index-${i}`, String(i), x0 + pitch * i + w / 2, labelY, W));
  for (const b of bars) {
    const share = order.length === 1 ? 0.5 : order.indexOf(b.value) / (order.length - 1);
    const h = low + (tall - low) * share;
    d.tiles.push({
      id: b.id,
      text: String(b.value),
      state: b.state,
      fontPx: clamp(Math.floor(Math.min(low * 0.7, w / (3 * 0.62))), fontPx, 28 * big),
      x: x0 + pitch * b.slot,
      y: labelY - 3 - h,
      w,
      h,
    });
  }
}

/** Bars as tall as their rank, their indices, then the swaps of each pass. */
export function layoutBarSwap(
  f: BarSwapScene,
  size: { width: number; height: number },
): BarSwapLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);

  const cellH = rowH + 6;
  const tallyY = H - 5 - cellH;
  const passY = tallyY - rowH - 1;
  const gutter = textWidth("swaps", fontPx) + 8;
  const step = Math.min((W - 2 * PAD - gutter) / f.tally.length, 60 * big);
  const tx = (W - gutter - step * f.tally.length) / 2 + gutter;
  for (const [text, y] of [
    ["pass", passY],
    ["swaps", tallyY + (cellH - rowH) / 2],
  ] as const)
    d.texts.push({
      id: text,
      text,
      tone: "muted",
      x: tx - gutter,
      y,
      w: textWidth(text, fontPx),
      h: rowH,
    });
  f.tally.forEach((v, i) => {
    const box = { x: tx + step * i, y: tallyY, w: step - 4, h: cellH };
    d.texts.push(textAt(d, `pass-${i}`, String(i + 1), box.x + box.w / 2, passY, W));
    d.slots.push(box);
    if (v !== null)
      d.tiles.push({
        id: `tally-${i}`,
        text: String(v),
        state: f.stage === "done" ? "found" : i === f.pass ? "active" : "visited",
        fontPx,
        ...box,
      });
  });

  standBars(d, f.bars, { width: W, top: TOP + rowH + 6, labelY: passY - 8 - rowH, big });
  return { ...d, boxes: allBoxes(d) };
}
