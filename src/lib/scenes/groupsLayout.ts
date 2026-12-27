import type { GroupsScene } from "@/engine/types";
import type { Box } from "@/lib/scenes/rect";
import {
  allBoxes,
  flow,
  PAD,
  startBoard,
  textAt,
  TOP,
  type BoardDrawing,
  type NamedBox,
} from "@/lib/scenes/board";
import { clamp, roomScale, textWidth } from "@/lib/scenes/text";

export interface GroupsLayout extends BoardDrawing {
  pens: Array<Box & { key: string; hot: boolean }>;
  edges: Array<{ id: number; hot: boolean; x: number; y: number; dx: number; dy: number }>;
  boxes: NamedBox[];
}
const INSET = 7;
const SPACE = 8;

/** Radius that keeps neighbours apart and lets a line between any two miss the rest. */
function radius(m: number, s: number): number {
  if (m === 1) return 0;
  if (m === 2) return s * 0.5 + 9;
  const apart = (s + 9) / (2 * Math.sin(Math.PI / m));
  const clear = m < 5 ? 0 : (s / 2 + 3) / (1 - Math.cos((2 * Math.PI) / m));
  return Math.max(apart, clear);
}
interface Pen {
  w: number;
  h: number;
}
function penSize(m: number, s: number, labelW: number, rowH: number): Pen {
  const wide = 2 * radius(m, s) + s;
  return {
    w: Math.max(labelW, wide) + 2 * INSET,
    h: (m <= 2 ? s : wide) + 2 * INSET + rowH,
  };
}
/** Places pens on shelves; null when they do not fit. */
function shelves(pens: Pen[], W: number, room: number): Array<{ y: number; h: number }> | null {
  if (pens.some((p) => p.w > W - 2 * PAD)) return null;
  const { spots, rows } = flow(
    pens.map((p) => p.w),
    W,
    SPACE,
  );
  const tall = Array.from({ length: rows }, (_, r) =>
    Math.max(...pens.filter((_, i) => spots[i]!.row === r).map((p) => p.h)),
  );
  const total = tall.reduce((a, h) => a + h, 0) + SPACE * (rows - 1);
  if (total > room) return null;
  let y = (room - total) / 2;
  return tall.map((h) => {
    const shelf = { y, h };
    y += h + SPACE;
    return shelf;
  });
}
/** Every way n nodes can stand in groups, as ordered lists of group sizes. */
function splits(n: number): number[][] {
  if (n === 0) return [[]];
  return Array.from({ length: n }, (_, k) =>
    splits(n - k - 1).map((rest) => [k + 1, ...rest]),
  ).flat();
}

export function layoutGroups(
  f: GroupsScene,
  size: { width: number; height: number },
): GroupsLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);

  const chipH = rowH + 5;
  const widths = f.track.map((t) => textWidth(t.text, fontPx) + 12);
  const { spots, rows } = flow(widths, W, 5);
  const trackY = TOP + rowH + 5;
  f.track.forEach((t, i) =>
    d.tiles.push({
      id: `edge-${i}`,
      text: t.text,
      state: t.state,
      fontPx,
      x: spots[i]!.x,
      y: trackY + spots[i]!.row * (chipH + 4),
      w: widths[i]!,
      h: chipH,
    }),
  );

  const cellH = rowH + 5;
  const parentY = H - 5 - cellH;
  const nodeY = parentY - rowH - 1;
  const gutter = textWidth("parent", fontPx) + 8;
  const pitch = Math.min((W - 2 * PAD - gutter) / f.n, 60 * big);
  const px = (W - gutter - pitch * f.n) / 2 + gutter;
  for (const [text, y] of [
    ["node", nodeY],
    ["parent", parentY + (cellH - rowH) / 2],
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
  f.parent.forEach((p, i) => {
    const box = { x: px + pitch * i, y: parentY, w: pitch - 4, h: cellH };
    d.texts.push(textAt(d, `node-${i}`, String(i), box.x + box.w / 2, nodeY, W));
    d.tiles.push({ id: `parent-${i}`, text: String(p), state: f.states[i]!, fontPx, ...box });
  });

  /* one node size for the whole run: the largest that fits however the groups turn out */
  const top = trackY + rows * (chipH + 4) + 3;
  const room = nodeY - 6 - top;
  const labelW = textWidth("root 0", fontPx);
  const all = splits(f.n);
  let s = Math.floor(64 * big);
  const fits = (k: number): boolean =>
    all.every((g) =>
      shelves(
        g.map((m) => penSize(m, k, labelW, rowH)),
        W,
        room,
      ),
    );
  while (s > 16 && !fits(s)) s -= 1;

  const sizes = f.groups.map((g) => penSize(g.members.length, s, labelW, rowH));
  const place = flow(
    sizes.map((p) => p.w),
    W,
    SPACE,
  ).spots;
  const shelf = shelves(sizes, W, room) ?? [];
  const middle = new Map<number, { x: number; y: number }>();
  const pens = f.groups.map((g, k) => {
    const row = shelf[place[k]!.row]!;
    const pen = {
      key: `pen-${g.root}`,
      hot: g.hot,
      x: place[k]!.x,
      y: top + row.y + (row.h - sizes[k]!.h) / 2,
      ...sizes[k]!,
    };
    const m = g.members.length;
    const cx = pen.x + pen.w / 2;
    const r = radius(m, s);
    // a ring with an odd number of nodes reaches higher than it reaches low
    const lift = m > 2 && m % 2 ? (r * (1 - Math.cos(Math.PI / m))) / 2 : 0;
    const cy = pen.y + rowH + (pen.h - rowH) / 2 + lift;
    d.texts.push(textAt(d, `root-${g.root}`, `root ${g.root}`, cx, pen.y + 3, W, "hot"));
    g.members.forEach((v, i) => {
      const turn = (m === 2 ? Math.PI : -Math.PI / 2) + (2 * Math.PI * i) / m;
      middle.set(v, { x: cx + r * Math.cos(turn), y: cy + r * Math.sin(turn) });
    });
    return pen;
  });
  for (let v = 0; v < f.n; v += 1) {
    const c = middle.get(v)!;
    d.tiles.push({
      id: `n-${v}`,
      text: String(v),
      state: f.states[v]!,
      fontPx: clamp(Math.floor(s * 0.48), fontPx, 26 * big),
      round: true,
      x: c.x - s / 2,
      y: c.y - s / 2,
      w: s,
      h: s,
    });
  }
  const edges = f.edges.map((e) => {
    const a = middle.get(e.a)!;
    const b = middle.get(e.b)!;
    // a unit line scaled by exactly 0 in one direction is not painted at all
    const some = (v: number): number => (Math.abs(v) < 0.01 ? 0.01 : v);
    return { id: e.id, hot: e.hot, x: a.x, y: a.y, dx: some(b.x - a.x), dy: some(b.y - a.y) };
  });
  return { ...d, pens, edges, boxes: allBoxes(d) };
}
