import type { ForestScene } from "@/engine/types";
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

export interface ForestLayout extends BoardDrawing {
  edges: Array<{ child: number; hot: boolean; x: number; y: number; dx: number; dy: number }>;
  boxes: NamedBox[];
}

/**
 * A tree owns as many columns as it has nodes, so trees never meet; inside it every leaf has a
 * column and a parent stands over the middle of its children. Edges cross only empty strips.
 */
export function layoutForest(
  f: ForestScene,
  size: { width: number; height: number },
): ForestLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const n = f.parent.length;
  const { bottom } = callTrack(d, f.track, W);

  const cellH = rowH + 5;
  const parentY = H - 5 - cellH;
  const nodeY = parentY - rowH - 1;
  const gutter = textWidth("parent", fontPx) + 8;
  const cell = Math.min((W - 2 * PAD - gutter) / n, 60 * big);
  const px = (W - gutter - cell * n) / 2 + gutter;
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
    const box = { x: px + cell * i, y: parentY, w: cell - 4, h: cellH };
    d.texts.push(textAt(d, `node-${i}`, String(i), box.x + box.w / 2, nodeY, W));
    d.tiles.push({ id: `parent-${i}`, text: String(p), state: f.states[i]!, fontPx, ...box });
  });

  const kids = f.parent.map((_, v) => f.parent.flatMap((p, c) => (p === v && c !== v ? [c] : [])));
  const members = (v: number): number[] => [v, ...kids[v]!.flatMap(members)];
  const roots = f.parent.flatMap((p, v) => (p === v ? [v] : []));
  const trees = roots
    .map((root) => ({ root, all: members(root) }))
    .sort((a, z) => Math.min(...a.all) - Math.min(...z.all));

  const pitch = Math.min((W - 2 * PAD) / n, 96 * big);
  const x0 = (W - pitch * n) / 2;
  const top = bottom + 3;
  const room = nodeY - 5 - top - rowH;
  const step = Math.min(room / f.levels, 84 * big);
  const s = clamp(Math.min(pitch - 6, step - 11), 20, 52 * big);
  const y0 = top + rowH + Math.max(0, room - step * f.levels) / 2;
  const at = new Map<number, { x: number; y: number }>();
  let used = 0;
  for (const tree of trees) {
    const leaves = tree.all.filter((v) => kids[v]!.length === 0).length;
    let next = used + (tree.all.length - leaves) / 2;
    const place = (v: number, level: number): number => {
      const under = kids[v]!.map((c) => place(c, level + 1));
      const col = under.length > 0 ? (under[0]! + under[under.length - 1]!) / 2 : next++;
      at.set(v, { x: x0 + pitch * (col + 0.5), y: y0 + step * level + s / 2 });
      return col;
    };
    place(tree.root, 0);
    used += tree.all.length;
    // a lone node is a group of one; saying so eight times over would only be noise
    if (tree.all.length > 1) {
      const c = at.get(tree.root)!;
      d.texts.push(
        textAt(d, `size-${tree.root}`, `size ${tree.all.length}`, c.x, y0 - rowH - 1, W, "hot"),
      );
    }
  }
  for (let v = 0; v < n; v += 1) {
    const c = at.get(v)!;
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
  const edges = f.parent.flatMap((p, v) => {
    if (p === v) return [];
    const [a, z] = [at.get(v)!, at.get(p)!];
    const dx = z.x - a.x;
    return [
      {
        child: v,
        hot: f.hot.includes(v),
        x: a.x,
        y: a.y - s / 2,
        // a unit line scaled by exactly 0 in one direction is not painted at all
        dx: Math.abs(dx) < 0.01 ? 0.01 : dx,
        dy: z.y + s - a.y,
      },
    ];
  });
  return { ...d, edges, boxes: allBoxes(d) };
}
