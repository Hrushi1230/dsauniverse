import type { RingScene } from "@/engine/types";
import { overlapArea, type Box } from "@/lib/scenes/rect";
import {
  allBoxes,
  PAD,
  startBoard,
  TOP,
  type BoardDrawing,
  type NamedBox,
} from "@/lib/scenes/board";
import { clamp, roomScale, textWidth } from "@/lib/scenes/text";

export interface RingEdge {
  key: string;
  from: number;
  to: number;
  tone: RingScene["edges"][number]["tone"];
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** arrow head, drawn at (x2, y2) */
  head: string;
}
export interface RingLayout extends BoardDrawing {
  edges: RingEdge[];
  /** white plates that keep a line from running through its own number */
  plates: Array<Box & { key: string }>;
  boxes: NamedBox[];
}
interface Point {
  x: number;
  y: number;
}
const HEAD = 8;
/** where a number may sit along its arrow, as a share of the arrow */
const PLACES = Array.from({ length: 24 }, (_, i) => 0.14 + i * 0.03);

/** Does the line from p to q come within `gap` of the box? */
export function lineHits(p: Point, q: Point, b: Box, gap: number): boolean {
  let lo = 0;
  let hi = 1;
  for (const [s, v, a, z] of [
    [p.x, q.x - p.x, b.x - gap, b.x + b.w + gap],
    [p.y, q.y - p.y, b.y - gap, b.y + b.h + gap],
  ] as const) {
    if (Math.abs(v) < 1e-9) {
      if (s < a || s > z) return false;
      continue;
    }
    const [t1, t2] = [(a - s) / v, (z - s) / v];
    lo = Math.max(lo, Math.min(t1, t2));
    hi = Math.min(hi, Math.max(t1, t2));
  }
  return lo < hi;
}

/** Centres on an ellipse. With an even count the top edge is flat, which suits a wide canvas. */
function ring(n: number, cx: number, cy: number, rx: number, ry: number): Point[] {
  if (n === 1) return [{ x: cx, y: cy }];
  const start = -Math.PI / 2 - (n % 2 === 0 ? Math.PI / n : 0);
  return Array.from({ length: n }, (_, i) => ({
    x: cx + rx * Math.cos(start + (2 * Math.PI * i) / n),
    y: cy + ry * Math.sin(start + (2 * Math.PI * i) / n),
  }));
}

export function layoutRing(f: RingScene, size: { width: number; height: number }): RingLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const n = f.nodes.length;

  /* the strip at the bottom: one place per node */
  const two = f.strip.labels.length > 1;
  const itemH = two ? 2 * rowH + 2 : rowH + 8;
  const stripY = H - 5 - itemH;
  const gutter = Math.max(...f.strip.labels.map((t) => textWidth(t, fontPx))) + 8;
  const step = Math.min((W - 2 * PAD - gutter) / n, 64 * big);
  const sx = (W - gutter - step * n) / 2 + gutter;
  f.strip.labels.forEach((text, i) =>
    d.texts.push({
      id: `strip-${text}`,
      text,
      tone: "muted",
      x: sx - gutter,
      y: two ? stripY + 1 + i * rowH : stripY + (itemH - rowH) / 2,
      w: textWidth(text, fontPx),
      h: rowH,
    }),
  );
  const place = (i: number): Box => ({ x: sx + step * i, y: stripY, w: step - 4, h: itemH });
  for (let i = 0; i < n; i += 1) d.slots.push(place(i));

  /* the ring: the largest nodes that leave every possible arrow a clear way */
  const top = TOP + rowH + 6;
  const room = stripY - 10 - top;
  const cy = top + room / 2;
  const shape = (face: number): { w: number; h: number; at: Point[] } => {
    const w = Math.ceil(f.subChars * face * 0.62) + 12;
    const h = Math.ceil(face * 2.4) + 8;
    const ry = (room - h) / 2;
    const rx = Math.min((W - 2 * PAD - w) / 2, Math.max(ry * 2.3, 150 * big));
    return { w, h, at: ring(n, W / 2, cy, rx, ry) };
  };
  const boxOf = (p: Point, w: number, h: number): Box => ({ x: p.x - w / 2, y: p.y - h / 2, w, h });
  const clear = ({ w, h, at }: ReturnType<typeof shape>): boolean =>
    at.every((p, i) =>
      at.every((q, j) => {
        if (j <= i) return true;
        const gapX = Math.abs(p.x - q.x) - w;
        const gapY = Math.abs(p.y - q.y) - h;
        // room for an arrow and its number between two neighbours
        if (Math.max(gapX - fontPx * 2, gapY - rowH) < 12) return false;
        return at.every((r, k) => k === i || k === j || !lineHits(p, q, boxOf(r, w, h), 10));
      }),
    );
  let face = Math.round(19 * big);
  while (face > fontPx && !clear(shape(face))) face -= 1;
  const { w, h, at } = shape(face);
  const nodeBox = at.map((p) => boxOf(p, w, h));

  const spotOf = new Map(f.nodes.map((v, i) => [v.id, i]));
  f.nodes.forEach((v, i) =>
    d.tiles.push({
      id: `node-${v.id}`,
      text: String(v.id),
      sub: v.sub,
      state: v.state,
      fontPx: face,
      ...nodeBox[i]!,
    }),
  );
  f.strip.items.forEach((item, i) => {
    const from = nodeBox[spotOf.get(item.node)!]!;
    d.tiles.push({
      id: `item-${item.node}`,
      text: String(item.node),
      ...(item.sub === undefined ? {} : { sub: item.sub }),
      state: item.state,
      fontPx,
      ...place(i),
      from: { x: from.x + w / 2 - step / 2, y: from.y },
    });
  });

  const edges = f.edges.map((e): RingEdge => {
    let p = at[spotOf.get(e.from)!]!;
    let q = at[spotOf.get(e.to)!]!;
    const long = Math.hypot(q.x - p.x, q.y - p.y);
    // two arrows between the same nodes run side by side, each on its own right
    if (f.edges.some((o) => o.from === e.to && o.to === e.from)) {
      const [ox, oy] = [(-(q.y - p.y) / long) * 7, ((q.x - p.x) / long) * 7];
      p = { x: p.x + ox, y: p.y + oy };
      q = { x: q.x + ox, y: q.y + oy };
    }
    const [dx, dy] = [q.x - p.x, q.y - p.y];
    const [ux, uy] = [dx / long, dy / long];
    const a = nodeBox[spotOf.get(e.from)!]!;
    const z = nodeBox[spotOf.get(e.to)!]!;
    // the shifted line starts off-centre, so measure against the wider or nearer side
    const cut = (b: Box, s: Point, sign: number): number => {
      const [vx, vy] = [dx * sign, dy * sign];
      const [mx, my] = [b.x + b.w / 2, b.y + b.h / 2];
      const tx = vx === 0 ? Infinity : (b.w / 2 + Math.sign(vx) * (mx - s.x)) / Math.abs(vx);
      const ty = vy === 0 ? Infinity : (b.h / 2 + Math.sign(vy) * (my - s.y)) / Math.abs(vy);
      return Math.min(tx, ty);
    };
    const t1 = cut(a, p, 1) + 2 / long;
    const t2 = 1 - cut(z, q, -1) - 3 / long;
    const x2 = p.x + dx * t2;
    const y2 = p.y + dy * t2;
    const side = (k: number): string =>
      `${x2 - ux * HEAD - uy * HEAD * 0.5 * k} ${y2 - uy * HEAD + ux * HEAD * 0.5 * k}`;
    return {
      key: `${e.from}>${e.to}`,
      from: e.from,
      to: e.to,
      tone: e.tone,
      x1: p.x + dx * t1,
      y1: p.y + dy * t1,
      x2,
      y2,
      head: `M${x2} ${y2}L${side(1)}L${side(-1)}Z`,
    };
  });

  /* numbers sit on their own arrow, away from nodes, from each other and from other arrows */
  const plates: RingLayout["plates"] = [];
  const span = (e: RingEdge): number => Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
  // short arrows have the least choice, so they choose first
  const order = edges.map((_, i) => i).sort((i, j) => span(edges[i]!) - span(edges[j]!));
  order.forEach((i) => {
    const e = f.edges[i]!;
    if (e.label === undefined) return;
    const g = edges[i]!;
    const tw = textWidth(e.label, fontPx);
    let best: { box: Box; cost: number } | null = null;
    // on a two-way pair a number may also lean away from the arrow coming back
    const pair = f.edges.some((o) => o.from === e.to && o.to === e.from);
    for (const [t, lean] of PLACES.flatMap((p) =>
      (pair ? [0, 3, 6] : [0]).map((q) => [p, q] as const),
    )) {
      const box = {
        x: g.x1 + (g.x2 - g.x1) * t - (lean * (g.y2 - g.y1)) / span(g) - tw / 2,
        y: g.y1 + (g.y2 - g.y1) * t + (lean * (g.x2 - g.x1)) / span(g) - rowH / 2,
        w: tw,
        h: rowH,
      };
      let cost = Math.abs(t - 0.45) + lean * 0.05;
      // the head must stay in sight
      const tip = {
        x: g.x2 - ((g.x2 - g.x1) * HEAD) / span(g),
        y: g.y2 - ((g.y2 - g.y1) * HEAD) / span(g),
      };
      if (lineHits(tip, { x: g.x2, y: g.y2 }, box, 1)) cost += 100;
      for (const o of [...nodeBox, ...plates]) if (overlapArea(o, box) > 0) cost += 1000;
      edges.forEach((o, k) => {
        if (k === i) return;
        const [p, q] = [
          { x: o.x1, y: o.y1 },
          { x: o.x2, y: o.y2 },
        ];
        // brushing the edge of the box is bad, running through the digits is worse
        if (lineHits(p, q, box, 1)) cost += 3;
        if (lineHits(p, q, box, -4)) cost += 20;
      });
      if (!best || cost < best.cost) best = { box, cost };
    }
    plates.push({ key: g.key, ...best!.box, x: best!.box.x - 3, w: tw + 6 });
    d.texts.push({
      id: `weight-${g.key}`,
      text: e.label,
      tone: e.tone === "hot" ? "hot" : "title",
      ...best!.box,
    });
  });
  return { ...d, edges, plates, boxes: allBoxes(d) };
}
