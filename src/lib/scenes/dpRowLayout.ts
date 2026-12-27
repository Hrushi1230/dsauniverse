import type { CellState, DpRowScene } from "@/engine/types";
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

export interface DpRowLayout extends BoardDrawing {
  houses: Array<Box & { key: string; state: CellState; roof: number }>;
  bars: Array<Box & { key: string; state: CellState }>;
  /** down from the source, along, and up into the value it feeds */
  links: Array<{ key: string; strong: boolean; x1: number; x2: number; y0: number; y: number }>;
  boxes: NamedBox[];
}
const LEVEL = 8;

export function layoutDpRow(f: DpRowScene, size: { width: number; height: number }): DpRowLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const n = f.labels.length;
  const gutter = textWidth(f.rowLabel, fontPx) + 6;
  const pitch = Math.min((W - 2 * PAD - gutter) / n, 96 * big);
  const gap = clamp(pitch * 0.12, 2, 10);
  const w = pitch - gap;
  // the label hangs in the margin, so the row itself looks centred when there is room
  const x0 = Math.max(PAD + gutter, (W - pitch * n + gap) / 2);
  const cx = (i: number): number => x0 + pitch * i + w / 2;

  const start = TOP + rowH + 6;
  const cards = f.cards ?? [];
  const cardH = 2 * rowH + 6;
  const cardsH = f.cards ? cardH + 8 : 0;
  if (cards.length > 0) {
    const most = Math.max(...cards.flatMap((c) => [c.text.length, c.sub.length, 9]));
    const room = (W - 2 * PAD + 8) / cards.length - 8;
    const cw = Math.min(textWidth("0".repeat(most), fontPx) + 22, room);
    const left = (W - cards.length * (cw + 8) + 8) / 2;
    cards.forEach((c, i) =>
      d.tiles.push({
        id: `card-${c.id}`,
        text: c.text,
        sub: c.sub,
        state: c.state,
        fontPx,
        ...(c.round ? { round: true } : {}),
        x: left + i * (cw + 8),
        y: start,
        w: cw,
        h: cardH,
      }),
    );
  }

  const linksH = 10 + f.linkRoom * LEVEL;
  const top = start + cardsH;
  const free = H - 5 - top - linksH - rowH - 4;
  const th = clamp(Math.min(w, free * 0.3), rowH + 2, 60 * big);
  const pileRoom = f.pileRoom ?? 0;
  const wanted = {
    tiles: Math.min(w, 60 * big),
    houses: w * 1.25,
    coins: pileRoom * Math.min(28 * big, w + 2),
    bars: 240 * big,
  }[f.theme];
  const themeH = Math.min(free - th - 6, wanted);
  const y0 = top + Math.max(0, free - th - 6 - themeH) / 2;
  const labelY = y0 + themeH + 2;
  const valueY = labelY + rowH + 2;
  const valueFont = clamp(Math.floor(Math.min(th * 0.5, w / (3 * 0.62))), fontPx, 28 * big);

  const houses: DpRowLayout["houses"] = [];
  const bars: DpRowLayout["bars"] = [];
  if (f.theme === "houses") {
    const roof = clamp(w * 0.36, 8, themeH * 0.4);
    const bodyH = clamp(Math.min(w * 0.85, themeH - roof - 2), rowH + 4, 90 * big);
    f.inputs.forEach((v, i) => {
      const body = { x: x0 + pitch * i, y: y0 + themeH - bodyH, w, h: bodyH };
      houses.push({ key: `house-${i}`, state: f.states[i]!, roof, ...body });
      d.texts.push({
        ...textAt(d, `money-${i}`, String(v), cx(i), body.y + (bodyH - rowH) / 2, W, "title"),
        on: f.states[i]!,
      });
    });
  }
  if (f.piles && pileRoom > 0) {
    const pitchY = themeH / pileRoom;
    const h = pitchY - Math.min(2, pitchY * 0.2);
    const widest = Math.max(...f.cards!.map((c) => c.text.length)) * fontPx * 0.62;
    // numbers on every coin or on none, so a bare coin never looks like a special one
    const named = h >= fontPx * 1.15 && w >= widest + 4;
    const at = (x: number, k: number): { x: number; y: number } => ({
      x: x0 + pitch * x,
      y: y0 + themeH - pitchY * (k + 1),
    });
    f.piles.forEach((pile, x) =>
      pile.forEach((coin, k) => {
        const top = k === pile.length - 1;
        const s = f.states[x]!;
        const card = d.tiles.find((t) => t.id.startsWith("card-") && t.text === String(coin))!;
        d.tiles.push({
          id: `coin-${x}-${k}`,
          text: named ? String(coin) : "",
          // the pile is an older pile with one coin on top, and only that coin is new
          state: s === "active" && !top ? "visited" : s,
          fontPx,
          round: true,
          ...at(x, k),
          w,
          h,
          from: top ? { x: card.x + (card.w - w) / 2, y: card.y } : at(x - pile.at(-1)!, k),
        });
      }),
    );
  }
  if (f.theme === "tiles")
    f.inputs.forEach((v, i) =>
      d.tiles.push({
        id: `input-${i}`,
        text: String(v),
        state: f.states[i]!,
        fontPx: clamp(Math.floor(Math.min(themeH * 0.5, w / (3 * 0.62))), fontPx, 28 * big),
        x: x0 + pitch * i,
        y: y0,
        w,
        h: themeH,
      }),
    );
  if (f.theme === "bars") {
    const order = [...new Set(f.inputs)].sort((a, z) => a - z);
    const room = themeH - rowH - 2;
    f.inputs.forEach((v, i) => {
      const h = (room * (order.indexOf(v) + 1)) / order.length;
      const y = y0 + themeH - h;
      bars.push({ key: `bar-${i}`, state: f.states[i]!, x: x0 + pitch * i, y, w, h });
      d.texts.push(textAt(d, `value-${i}`, String(v), cx(i), y - rowH - 1, W, "title"));
    });
  }

  const slot = (i: number): Box => ({ x: x0 + pitch * i, y: valueY, w, h: th });
  d.texts.push({
    id: "row-label",
    text: f.rowLabel,
    tone: "muted",
    x: x0 - gutter,
    y: valueY + (th - rowH) / 2,
    w: textWidth(f.rowLabel, fontPx),
    h: rowH,
  });
  f.labels.forEach((text, i) => {
    d.texts.push(textAt(d, `label-${i}`, text, cx(i), labelY, W));
    d.slots.push(slot(i));
    const v = f.values[i];
    if (v !== null && v !== undefined)
      d.tiles.push({
        id: `best-${i}`,
        text: v,
        state: f.states[i]!,
        fontPx: valueFont,
        ...slot(i),
      });
  });

  const base = valueY + th + 1;
  const targets = new Set(f.links.map((l) => l.to));
  const starts = new Set(f.links.map((l) => l.from));
  const links = f.links.map((l) => {
    const mates = f.links.filter((o) => o.to === l.to);
    const level = 1 + mates.filter((o) => o.from > l.from).length;
    const spread =
      mates.length > 1 ? (2 * (level - 1)) / (mates.length - 1) - 1 : starts.has(l.to) ? -0.8 : 0;
    return {
      key: `${l.from}-${l.to}`,
      strong: l.strong,
      x1: cx(l.from) + (targets.has(l.from) ? w * 0.24 : 0),
      x2: cx(l.to) + spread * w * 0.3,
      y0: base,
      y: base + 4 + level * LEVEL,
    };
  });
  return { ...d, houses, bars, links, boxes: allBoxes(d) };
}
