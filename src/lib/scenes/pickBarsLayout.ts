import type { PickBarsScene } from "@/engine/types";
import { standBars } from "@/lib/scenes/barSwapLayout";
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

export interface PickBarsLayout extends BoardDrawing {
  boxes: NamedBox[];
}

/** The tag "smallest" over the bars, and under them what every pass picked. */
export function layoutPickBars(
  f: PickBarsScene,
  size: { width: number; height: number },
): PickBarsLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const passes = f.picks.length;

  let floor = H - 4;
  if (passes > 0) {
    const cellH = rowH + 6;
    const pickY = H - 5 - cellH;
    const passY = pickY - rowH - 1;
    const gutter = textWidth("picked", fontPx) + 8;
    const step = Math.min((W - 2 * PAD - gutter) / passes, 60 * big);
    const px = (W - gutter - step * passes) / 2 + gutter;
    for (const [text, y] of [
      ["pass", passY],
      ["picked", pickY + (cellH - rowH) / 2],
    ] as const)
      d.texts.push({
        id: text,
        text,
        tone: "muted",
        x: px - gutter,
        y,
        w: textWidth(text, fontPx),
        h: rowH,
      });
    f.picks.forEach((v, i) => {
      const box = { x: px + step * i, y: pickY, w: step - 4, h: cellH };
      d.texts.push(textAt(d, `pass-${i}`, String(i), box.x + box.w / 2, passY, W));
      d.slots.push(box);
      if (v !== null)
        d.tiles.push({
          id: `pick-${i}`,
          text: String(v),
          state: f.stage === "done" ? "found" : "sorted",
          fontPx,
          ...box,
        });
    });
    floor = passY - 8;
  }

  const tagY = TOP + rowH + 4;
  standBars(d, f.bars, { width: W, top: tagY + rowH + 12, labelY: floor - rowH, big });
  const under = f.bars.find((b) => b.slot === f.smallest);
  if (under) {
    const bar = d.tiles.find((t) => t.id === under.id)!;
    const w = textWidth("smallest", fontPx) + 10;
    const cx = bar.x + bar.w / 2;
    d.tags.push({
      id: "smallest",
      text: "smallest",
      x: clamp(cx - w / 2, PAD, W - PAD - w),
      y: tagY,
      w,
      h: rowH + 2,
      cx,
      stemTo: bar.y,
    });
  }
  return { ...d, boxes: allBoxes(d) };
}
