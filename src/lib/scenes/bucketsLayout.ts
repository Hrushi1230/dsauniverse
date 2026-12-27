import type { BucketsScene } from "@/engine/types";
import {
  allBoxes,
  callTrack,
  PAD,
  startBoard,
  type BoardDrawing,
  type NamedBox,
} from "@/lib/scenes/board";
import { clamp, roomScale, textWidth } from "@/lib/scenes/text";

export interface BucketsLayout extends BoardDrawing {
  links: Array<{ key: string; x: number; y1: number; y2: number; hot: boolean }>;
  boxes: NamedBox[];
}

/** The calls, a row of buckets, and under each bucket its chain, one arrow per link. */
export function layoutBuckets(
  f: BucketsScene,
  size: { width: number; height: number },
): BucketsLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const { chips, bottom } = callTrack(d, f.track, W);
  const n = f.buckets.length;
  const pitch = Math.min((W - 2 * PAD) / n, 128 * big);
  const gap = clamp(pitch * 0.14, 5, 18);
  const w = pitch - gap;
  const x0 = (W - pitch * n + gap) / 2;
  const long = textWidth("bucket 0", fontPx) + 8 <= w;
  const headH = rowH + 7;

  const top = bottom + 5;
  const room = H - 6 - top - headH;
  const step = Math.min(room / f.capacity, 66 * big);
  const arrow = clamp(step * 0.32, 10, 22);
  const h = step - arrow;
  const y0 = top + Math.max(0, room - step * f.capacity) / 2;

  f.buckets.forEach((state, b) =>
    d.tiles.push({
      id: `bucket-${b}`,
      text: long ? `bucket ${b}` : String(b),
      state,
      fontPx,
      x: x0 + pitch * b,
      y: y0,
      w,
      h: headH,
    }),
  );
  const links: BucketsLayout["links"] = [];
  f.chains.forEach((chain, b) =>
    chain.forEach((key, k) => {
      const y = y0 + headH + step * k + arrow;
      const chip = f.current === null ? undefined : chips[f.current];
      d.tiles.push({
        id: key.id,
        text: key.text,
        state: key.state,
        fontPx: clamp(Math.floor(Math.min(h * 0.55, w / (3.2 * 0.62))), fontPx, 26 * big),
        x: x0 + pitch * b,
        y,
        w,
        h,
        ...(chip ? { from: { x: chip.x + (chip.w - w) / 2, y: chip.y } } : {}),
      });
      links.push({
        key: `link-${key.id}`,
        x: x0 + pitch * b + w / 2,
        y1: y - arrow + 1,
        y2: y - 1,
        hot: f.walked?.bucket === b && k < f.walked.links,
      });
    }),
  );
  return { ...d, links, boxes: allBoxes(d) };
}
