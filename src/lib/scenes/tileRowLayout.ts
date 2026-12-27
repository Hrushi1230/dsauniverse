import type { TileRowScene } from "@/engine/types";
import type { Box } from "@/lib/scenes/rect";
import { allBoxes, PAD, startBoard, textAt, TOP, type BoardDrawing } from "@/lib/scenes/board";
import type { NamedBox } from "@/lib/scenes/board";
import { clamp, roomScale, textWidth } from "@/lib/scenes/text";

export interface TileRowLayout extends BoardDrawing {
  bars: Array<Box & { key: string }>;
  link: { y: number; from: number; xs: number[] } | null;
  boxes: NamedBox[];
}

/** Pointer lanes, the row, its indices, then zones or a link, then what was found. */
export function layoutTileRow(
  f: TileRowScene,
  size: { width: number; height: number },
): TileRowLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const pitch = Math.min((W - 2 * PAD) / f.size, 104 * big);
  const gap = clamp(pitch * 0.12, 2, 8);
  const w = pitch - gap;
  const x0 = (W - pitch * f.size + gap) / 2;
  const cx = (slot: number): number => x0 + pitch * slot + w / 2;

  const laneH = rowH + 4;
  const chipW = f.finds ? textWidth("0".repeat(f.finds.chars), fontPx) + 12 : 0;
  const labelW = f.finds ? textWidth(f.finds.label, fontPx) + 10 : 0;
  const chipH = rowH + 6;
  const perRow = f.finds ? Math.max(1, Math.floor((W - 2 * PAD - labelW + 6) / (chipW + 6))) : 1;
  const findRows = f.finds ? Math.ceil(f.finds.capacity / perRow) : 0;

  const above = f.lanes.length * laneH + 10;
  const below = rowH + 4 + (f.zones ? 8 + rowH : 0) + (f.link !== undefined ? 12 + rowH + 8 : 0);
  const findsH = findRows > 0 ? findRows * (chipH + 5) + 6 : 0;
  const start = TOP + rowH + 6;
  const room = H - 5 - start - above - below - findsH;
  const h = clamp(Math.min(w, room), 22, 88 * big);
  const y = start + above + Math.max(0, room - h) / 2;

  d.tiles = f.tiles.map((t) => ({
    id: t.id,
    text: t.text,
    state: t.state,
    fontPx: clamp(Math.floor(Math.min(h * 0.46, w / (3 * 0.62))), fontPx, 32 * big),
    x: x0 + pitch * t.slot,
    y,
    w,
    h,
    ...(t.from === undefined ? {} : { from: { x: x0 + pitch * t.from, y } }),
  }));
  d.slots = Array.from({ length: f.size }, (_, i) => ({ x: x0 + pitch * i, y, w, h }));
  const under = y + h + 3;
  for (let i = 0; i < f.size; i += 1)
    d.texts.push(textAt(d, `index-${i}`, String(i), cx(i), under, W));
  d.tags = f.pointers.map((p) => {
    const lane = f.lanes.indexOf(p.name);
    const tw = textWidth(p.name, fontPx) + 8;
    return {
      id: `tag-${p.name}`,
      text: p.name,
      cx: cx(p.index),
      x: clamp(cx(p.index) - tw / 2, 2, W - 2 - tw),
      y: y - 10 - (f.lanes.length - lane) * laneH + 2,
      w: tw,
      h: rowH,
      stemTo: y - 2,
    };
  });

  const nextY = under + rowH + 1;
  const bars = (f.zones ?? []).map((z) => ({
    key: z.label,
    x: x0 + pitch * z.from,
    y: nextY,
    w: pitch * (z.to - z.from) + w,
    h: 4,
  }));
  (f.zones ?? []).forEach((z, i) => {
    const b = bars[i]!;
    const tw = textWidth(z.label, fontPx);
    const mid = Math.max(b.x + b.w / 2, b.x + tw / 2);
    d.texts.push(textAt(d, `zone-${z.label}`, z.label, mid, nextY + 7, W, "hot"));
  });

  let link: TileRowLayout["link"] = null;
  if (f.link) {
    const xs = f.link.slots.map(cx);
    const line = nextY + 9;
    link = { y: line, from: nextY, xs };
    const mid = (xs[0]! + xs[xs.length - 1]!) / 2;
    d.texts.push(textAt(d, "link", f.link.label, mid, line + 4, W, "hot"));
  }

  if (f.finds) {
    const top = H - 5 - findsH + 6;
    d.texts.push({
      id: "finds",
      text: f.finds.label,
      tone: "muted",
      x: PAD,
      y: top + (chipH - rowH) / 2,
      w: textWidth(f.finds.label, fontPx),
      h: rowH,
    });
    const from = f.link ? { x: (link!.xs[0]! + link!.xs[2]!) / 2 - chipW / 2, y: link!.y } : null;
    const spot = (i: number): Box => ({
      x: PAD + labelW + (i % perRow) * (chipW + 6),
      y: top + Math.floor(i / perRow) * (chipH + 5),
      w: chipW,
      h: chipH,
    });
    for (let i = 0; i < f.finds.capacity; i += 1) d.slots.push(spot(i));
    f.finds.items.forEach((text, i) =>
      d.tiles.push({
        id: `find-${text}`,
        text,
        state: "found",
        fontPx,
        ...spot(i),
        ...(from ? { from } : {}),
      }),
    );
  }
  return { ...d, bars, link, boxes: allBoxes(d) };
}
