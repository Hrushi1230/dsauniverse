import type { CellState, StripScene } from "@/engine/types";
import type { Box } from "@/lib/scenes/rect";
import { clamp, FONT_FLOOR, sceneFont, textWidth } from "@/lib/scenes/text";

/**
 * Where everything in a strip scene goes. Pure geometry, one unit = one pixel.
 *
 * Top to bottom: readout, joining arcs, the cells, their numbers, the best-window line,
 * one lane per pointer, the tray. Every row exists for the whole run or not at all, so
 * the strip never moves between steps.
 */
const PAD = 8;

export interface StripBox extends Box {
  id: string;
  text?: string;
}

/** An arc is two legs and a rounded top: `M x1 base V top H x2 V base`. */
export interface StripArc {
  key: string;
  tone: "match" | "live" | "clash";
  from: number;
  to: number;
  x1: number;
  x2: number;
  top: number;
  base: number;
  d: string;
}

export interface StripLayout {
  fontPx: number;
  cellFontPx: number;
  pitch: number;
  cells: Array<StripBox & { state: CellState }>;
  indices: StripBox[];
  readout: Array<StripBox & { swatch: Box | null }>;
  lens: Box | null;
  best: { x1: number; x2: number; y: number } | null;
  bridge: { x1: number; x2: number; y: number; base: number; pill: StripBox } | null;
  arcs: StripArc[];
  pointers: Array<StripBox & { name: string; index: number; cx: number; stemTop: number }>;
  tray: {
    label: StripBox;
    slots: Box[];
    items: Array<StripBox & { at: number; state: CellState; fromX: number; fromY: number }>;
  } | null;
  empty: StripBox | null;
  /** everything that must be disjoint */
  boxes: StripBox[];
}

export function layoutStrip(
  frame: StripScene,
  size: { width: number; height: number },
): StripLayout {
  const { width: W, height: H } = size;
  const n = frame.cells.length;
  const fontPx = sceneFont(W, H);
  const rowH = fontPx + 6;
  const pillH = fontPx + 6;

  const pitch = Math.min((W - 2 * PAD) / Math.max(n, 1), H * 0.21, 84);
  const gap = pitch > 40 ? 6 : pitch > 24 ? 4 : 2;
  const cellW = pitch - gap;
  const cellH = clamp(Math.max(cellW, H * 0.1), 26, 78);
  const longest = Math.max(1, ...frame.cells.map((c) => [...c].length));
  const cellFontPx = clamp(
    Math.floor(Math.min(cellH * 0.5, (cellW - 2) / (longest * 0.62))),
    FONT_FLOOR,
    30,
  );

  const hasBest = frame.best !== undefined;
  const laneH = pillH + 4;
  const trayH = frame.tray ? clamp(H * 0.09, 24, 44) : 0;
  const below =
    4 + rowH + (hasBest ? 12 : 0) + 8 + laneH * frame.lanes.length + (frame.tray ? 8 + trayH : 0);
  const room = H - 12 - rowH - 4 - cellH - below;
  const bandH = clamp(room, 30, Math.max(56, H * 0.3));
  const top = 6 + Math.max(0, (room - bandH) / 2);

  const cellY = top + rowH + 4 + bandH;
  const x0 = (W - pitch * n) / 2;
  const cx = (i: number): number => x0 + pitch * (i + 0.5);
  const cells = frame.cells.map((text, i) => ({
    id: `cell-${i}`,
    text,
    x: cx(i) - cellW / 2,
    y: cellY,
    w: cellW,
    h: cellH,
    state: frame.states[i] ?? ("idle" as CellState),
  }));

  const indexY = cellY + cellH + 4;
  const indices = frame.cells.map((_, i) => {
    const text = String(i + frame.indexBase);
    const w = textWidth(text, fontPx);
    return { id: `index-${i}`, text, x: cx(i) - w / 2, y: indexY, w, h: rowH };
  });

  // readout, left to right; a dashed key goes in front of the best value
  // it starts level with the first cell, but never so far in that a long line would not fit
  let rx = clamp(x0, PAD, W * 0.3);
  const readout = frame.readout.map((r, i) => {
    const swatch = r.mark ? { x: rx, y: top + rowH / 2 - 1, w: 16, h: 2 } : null;
    if (swatch) rx += 22;
    const w = textWidth(r.text, fontPx);
    const box = { id: `readout-${i}`, text: r.text, x: rx, y: top, w, h: rowH, swatch };
    rx += w + fontPx * 2;
    return box;
  });

  const span = (r: { from: number; to: number }): Box => ({
    x: cx(r.from) - pitch / 2,
    y: cellY - 5,
    w: pitch * (r.to - r.from + 1),
    h: cellH + 10,
  });
  const lens = frame.lens ? span(frame.lens) : null;
  const bestY = indexY + rowH + 5;
  const best = frame.best
    ? {
        x1: cx(frame.best.from) - cellW / 2,
        x2: cx(frame.best.to) + cellW / 2,
        y: bestY,
      }
    : null;

  // arcs: the wider the pair, the higher the arc, so nested pairs never touch
  const arcBase = cellY - (frame.lens ? 6 : 2);
  const arcFloor = 10;
  const arcTop = top + rowH + 8;
  const arcs: StripArc[] = frame.arcs.map((a) => {
    const reach = arcBase - arcTop - arcFloor;
    const h = arcFloor + (n > 2 ? (reach * (a.to - a.from - 1)) / (n - 2) : reach);
    const x1 = cx(a.from);
    const x2 = cx(a.to);
    const y = arcBase - h;
    const r = Math.min(h, (x2 - x1) / 2, 14);
    return {
      key: `${a.from}-${a.to}`,
      tone: a.tone,
      from: a.from,
      to: a.to,
      x1,
      x2,
      top: y,
      base: arcBase,
      d: `M ${x1} ${arcBase} V ${y + r} Q ${x1} ${y} ${x1 + r} ${y} H ${x2 - r} Q ${x2} ${y} ${x2} ${y + r} V ${arcBase}`,
    };
  });

  let bridge: StripLayout["bridge"] = null;
  if (frame.bridge) {
    const x1 = cx(frame.bridge.from);
    const x2 = cx(frame.bridge.to);
    const y = cellY - 8 - Math.min(bandH * 0.55, 60);
    const w = textWidth(frame.bridge.label, fontPx) + 16;
    bridge = {
      x1,
      x2,
      y,
      base: cellY - 3,
      pill: {
        id: "bridge",
        text: frame.bridge.label,
        x: clamp((x1 + x2) / 2 - w / 2, 2, W - 2 - w),
        y: y - pillH / 2,
        w,
        h: pillH,
      },
    };
  }

  const laneTop = indexY + rowH + (hasBest ? 12 : 0) + 8;
  const pointers = frame.pointers.map((p) => {
    const lane = frame.lanes.indexOf(p.name);
    const w = textWidth(p.name, fontPx) + 12;
    const centre = cx(p.index);
    return {
      id: `pointer-${p.name}`,
      name: p.name,
      index: p.index,
      text: p.name,
      cx: centre,
      stemTop: laneTop - 6,
      x: clamp(centre - w / 2, 2, W - 2 - w),
      y: laneTop + lane * laneH,
      w,
      h: pillH,
    };
  });

  let tray: StripLayout["tray"] = null;
  if (frame.tray) {
    const y = laneTop + laneH * frame.lanes.length + 6;
    const labelW = textWidth(frame.tray.label, fontPx);
    const capacity = Math.max(frame.tray.capacity, 1);
    const slotPitch = Math.min((W - 2 * PAD - labelW - 10) / capacity, trayH + 6);
    // level with the first cell when the whole tray fits there
    const labelX = clamp(x0, PAD, W - PAD - labelW - 10 - slotPitch * capacity);
    const from = labelX + labelW + 10;
    const slotW = slotPitch - (slotPitch > 24 ? 4 : 2);
    const slots = Array.from({ length: frame.tray.capacity }, (_, i) => ({
      x: from + slotPitch * i,
      y,
      w: slotW,
      h: trayH,
    }));
    tray = {
      label: {
        id: "tray-label",
        text: frame.tray.label,
        x: labelX,
        y: y + (trayH - rowH) / 2,
        w: labelW,
        h: rowH,
      },
      slots,
      items: frame.tray.items.map((item, i) => ({
        id: `tray-${item.at}`,
        at: item.at,
        text: item.text,
        state: item.state,
        ...slots[i]!,
        fromX: cx(item.at) - slotW / 2,
        fromY: cellY + (cellH - trayH) / 2,
      })),
    };
  }

  const emptyText = "empty text";
  const empty =
    n === 0
      ? {
          id: "empty",
          text: emptyText,
          x: (W - textWidth(emptyText, fontPx) - 24) / 2,
          y: cellY,
          w: textWidth(emptyText, fontPx) + 24,
          h: cellH,
        }
      : null;

  const boxes: StripBox[] = [
    ...cells,
    ...indices,
    ...readout,
    ...readout.flatMap((r, i) => (r.swatch ? [{ id: `swatch-${i}`, ...r.swatch }] : [])),
    ...pointers,
    ...(best ? [{ id: "best", x: best.x1, y: best.y - 3, w: best.x2 - best.x1, h: 6 }] : []),
    ...(bridge ? [bridge.pill] : []),
    ...(tray ? [tray.label, ...tray.items] : []),
    ...(empty ? [empty] : []),
  ];

  return {
    fontPx,
    cellFontPx,
    pitch,
    cells,
    indices,
    readout,
    lens,
    best,
    bridge,
    arcs,
    pointers,
    tray,
    empty,
    boxes,
  };
}
