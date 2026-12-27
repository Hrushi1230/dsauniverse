import type { CellState, StairsScene } from "@/engine/types";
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
import { clamp, roomScale } from "@/lib/scenes/text";

export interface StairsLayout extends BoardDrawing {
  blocks: Array<Box & { key: string; state: CellState }>;
  /** up from the start, across, down onto the current step */
  hops: Array<{ from: number; x1: number; y1: number; y: number; x2: number; y2: number }>;
  boxes: NamedBox[];
}
const HOP = 11;

export function layoutStairs(
  f: StairsScene,
  size: { width: number; height: number },
): StairsLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const n = f.ways.length;
  const pitch = Math.min((W - 2 * PAD) / n, 116 * big);
  const x0 = (W - pitch * n) / 2;
  const cx = (i: number): number => x0 + pitch * (i + 0.5);
  const tw = pitch - clamp(pitch * 0.14, 3, 12);

  const labelY = H - 5 - rowH;
  const top = TOP + rowH + 6 + 2 * HOP + 6;
  const th = clamp(Math.min(tw, (labelY - top) * 0.28), rowH + 3, 56 * big);
  const ground = 8;
  const rise = Math.min((labelY - 3 - ground - top - th) / Math.max(1, n - 1), 46 * big);
  const treadY = (i: number): number => labelY - 3 - ground - rise * i;

  const blocks = f.ways.map((_, i) => ({
    key: `block-${i}`,
    state: f.states[i]!,
    x: x0 + pitch * i,
    y: treadY(i),
    w: pitch,
    h: labelY - 3 - treadY(i),
  }));
  const spot = (i: number): Box => ({ x: cx(i) - tw / 2, y: treadY(i) - th - 2, w: tw, h: th });
  f.ways.forEach((v, i) => {
    d.slots.push(spot(i));
    d.texts.push(textAt(d, `step-${i}`, String(i), cx(i), labelY, W));
    if (v !== null)
      d.tiles.push({
        id: `ways-${i}`,
        text: String(v),
        state: f.states[i]!,
        fontPx: clamp(Math.floor(Math.min(th * 0.5, tw / (3 * 0.62))), fontPx, 30 * big),
        ...spot(i),
      });
  });
  const to = f.current;
  const hops =
    to === null
      ? []
      : f.hops.map((from, k) => ({
          from,
          x1: cx(from),
          y1: spot(from).y - 1,
          y: spot(to).y - HOP * (k + 1) - 2,
          x2: cx(to) + (k === 0 ? -1 : 1) * tw * 0.2,
          y2: spot(to).y - 1,
        }));
  return { ...d, blocks, hops, boxes: allBoxes(d) };
}
