import type { TowersScene } from "@/engine/types";
import type { Box } from "@/lib/scenes/rect";
import {
  allBoxes,
  flow,
  startBoard,
  textAt,
  TOP,
  type BoardDrawing,
  type NamedBox,
} from "@/lib/scenes/board";
import { clamp, roomScale, textWidth } from "@/lib/scenes/text";

export interface TowersLayout extends BoardDrawing {
  /** open-topped racks the plates stand in */
  racks: Box[];
  /** the name beside the top plate, and where its line ends */
  mark: { box: NamedBox; to: number } | null;
  boxes: NamedBox[];
}

/** The track on top, towers standing on the floor, and a workbench beside a single tower. */
export function layoutTowers(
  f: TowersScene,
  size: { width: number; height: number },
): TowersLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);

  const two = f.track.some((t) => t.sub !== undefined);
  const chipH = (two ? 2 * rowH - 2 : rowH) + 6;
  const widths = f.track.map(
    (t) => Math.max(textWidth(t.text, fontPx), textWidth(t.sub ?? "", fontPx)) + 12,
  );
  const { spots, rows } = flow(widths, W, 5);
  const trackY = TOP + rowH + 6;
  const chips = spots.map((s, i) => ({
    x: s.x,
    y: trackY + s.row * (chipH + 5),
    w: widths[i]!,
    h: chipH,
  }));
  f.track.forEach((t, i) =>
    d.tiles.push({
      id: `track-${i}`,
      text: t.text,
      ...(t.sub === undefined ? {} : { sub: t.shown ? t.sub : "" }),
      state: t.state,
      fontPx,
      ...chips[i]!,
    }),
  );

  const floor = H - 5 - rowH - 5;
  const roof = trackY + rows * (chipH + 5) + 6;
  const most = Math.max(...f.towers.map((t) => t.capacity));
  const step = Math.min((floor - roof) / most, 54 * big);
  const plateH = step - 3;
  const alone = f.towers.length === 1 && f.bench === undefined;
  const tw = clamp(W * (alone ? 0.42 : 0.27), 62, (alone ? 300 : 210) * big);
  const slotW = clamp(W * 0.13, textWidth("-9999", fontPx) + 10, 120 * big);
  const opW = textWidth("+", fontPx) + 10;
  const benchW = f.bench === undefined ? 0 : 2 * slotW + opW;
  // one size for every plate, small enough for the widest value a plate can hold
  const widest = f.bench === undefined ? tw / (3 * 0.62) : Math.min(tw, slotW) / (5.6 * 0.62);
  const plateFont = clamp(Math.floor(Math.min(plateH * 0.55, widest)), fontPx, 28 * big);
  const between = clamp(W * 0.08, 18, 90);
  const total =
    f.towers.length * tw + (f.towers.length - 1) * between + (benchW && between + benchW);
  const x0 = (W - total) / 2;
  const towerX = (k: number): number => x0 + k * (tw + between);
  const racks = f.towers.map((t, k) => ({
    x: towerX(k) - 4,
    y: floor - t.capacity * step - 2,
    w: tw + 8,
    h: t.capacity * step + 4,
  }));
  f.towers.forEach((t, k) =>
    d.texts.push(textAt(d, `tower-${k}`, t.label, towerX(k) + tw / 2, floor + 5, W)),
  );

  const benchX = towerX(f.towers.length);
  const benchY = clamp(floor - plateH - (floor - roof) * 0.35, roof + rowH + 3, floor - plateH);
  const benchSlot = (i: number): Box => ({
    x: benchX + i * (slotW + opW),
    y: benchY,
    w: slotW,
    h: plateH,
  });
  if (f.bench !== undefined) {
    d.slots.push(benchSlot(0), benchSlot(1));
    if (f.bench)
      d.texts.push(
        textAt(
          d,
          "op",
          f.bench.op,
          benchX + slotW + opW / 2,
          benchY + (plateH - rowH) / 2,
          W,
          "title",
        ),
      );
    d.texts.push(textAt(d, "bench", "a op b", benchX + benchW / 2, benchY - rowH - 2, W));
  }
  for (const p of f.plates) {
    const box =
      p.tower < 0
        ? benchSlot(p.level)
        : { x: towerX(p.tower), y: floor - step * (p.level + 1) + 1, w: tw, h: plateH };
    const chip = f.current === null ? undefined : chips[f.current];
    const from =
      p.from === "track" && chip
        ? { x: chip.x + (chip.w - box.w) / 2, y: chip.y }
        : p.from === "bench"
          ? { x: benchX + (benchW - box.w) / 2, y: benchY }
          : undefined;
    d.tiles.push({
      id: p.id,
      text: p.text,
      state: p.state,
      fontPx: plateFont,
      ...box,
      ...(from ? { from } : {}),
    });
  }
  let mark: TowersLayout["mark"] = null;
  const tall = f.plates.filter((p) => p.tower === 0).length;
  if (f.mark && tall > 0) {
    const w = textWidth(f.mark, fontPx);
    const y = floor - step * tall + 1 + (plateH - rowH) / 2;
    mark = {
      box: { id: "mark", text: f.mark, x: racks[0]!.x - 26 - w, y, w, h: rowH },
      to: racks[0]!.x - 4,
    };
  }
  return { ...d, racks, mark, boxes: [...allBoxes(d), ...(mark ? [mark.box] : [])] };
}
