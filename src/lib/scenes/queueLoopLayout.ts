import type { QueueLoopScene } from "@/engine/types";
import {
  allBoxes,
  callTrack,
  PAD,
  startBoard,
  textAt,
  type BoardDrawing,
  type NamedBox,
} from "@/lib/scenes/board";
import { clamp, roomScale, textWidth } from "@/lib/scenes/text";

export interface QueueLoopLayout extends BoardDrawing {
  /** out of the last place, underneath, and back into the first */
  loop: { right: number; left: number; from: number; to: number; y: number; low: number };
  boxes: NamedBox[];
}

/** The calls, then the pointer lanes, the row itself, its indices, and the way round. */
export function layoutQueueLoop(
  f: QueueLoopScene,
  size: { width: number; height: number },
): QueueLoopLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const { chips, bottom } = callTrack(d, f.track, W);

  const side = 22;
  const n = f.capacity;
  const pitch = Math.min((W - 2 * PAD - 2 * side) / n, 150 * big);
  const gap = clamp(pitch * 0.1, 4, 12);
  const w = pitch - gap;
  const x0 = (W - pitch * n + gap) / 2;
  const cx = (i: number): number => x0 + pitch * i + w / 2;

  const laneH = rowH + 4;
  const above = 2 * laneH + 10;
  const below = 3 + rowH + 10 + 6 + rowH;
  const room = H - 5 - bottom - above - below;
  const h = clamp(Math.min(w * 0.8, room), 22, 104 * big);
  const y = bottom + above + Math.max(0, room - h) / 2;

  d.slots = Array.from({ length: n }, (_, i) => ({ x: x0 + pitch * i, y, w, h }));
  for (const t of f.tiles) {
    const chip = f.current === null ? undefined : chips[f.current];
    d.tiles.push({
      id: t.id,
      text: t.text,
      state: t.state,
      fontPx: clamp(Math.floor(Math.min(h * 0.44, w / (3 * 0.62))), fontPx, 34 * big),
      ...d.slots[t.slot]!,
      ...(chip ? { from: { x: chip.x + (chip.w - w) / 2, y: chip.y } } : {}),
    });
  }
  const under = y + h + 3;
  for (let i = 0; i < n; i += 1) d.texts.push(textAt(d, `index-${i}`, String(i), cx(i), under, W));
  d.tags = (
    [
      ["head", f.head],
      ["tail", f.tail],
    ] as const
  ).map(([name, at], lane) => {
    const tw = textWidth(name, fontPx) + 8;
    return {
      id: `tag-${name}`,
      text: name,
      cx: cx(at),
      x: clamp(cx(at) - tw / 2, 2, W - 2 - tw),
      y: y - 10 - (2 - lane) * laneH + 2,
      w: tw,
      h: rowH,
      stemTo: y - 2,
    };
  });
  const low = under + rowH + 10;
  const loop = {
    from: x0 + pitch * n - gap + 2,
    right: x0 + pitch * n - gap + 14,
    left: x0 - 14,
    to: x0 - 2,
    y: y + h / 2,
    low,
  };
  d.texts.push(
    textAt(d, "loop", `after ${n - 1} comes 0`, W / 2, low + 6, W, f.wrapped ? "hot" : "muted"),
  );
  return { ...d, loop, boxes: allBoxes(d) };
}
