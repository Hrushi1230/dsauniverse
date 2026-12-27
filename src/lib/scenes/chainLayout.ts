import type { CellState, ChainScene } from "@/engine/types";
import type { Box } from "@/lib/scenes/rect";
import { clamp, sceneFont, textWidth } from "@/lib/scenes/text";

/**
 * Where everything in a linked-list scene goes. Pure geometry, one unit = one pixel.
 *
 * Each row is: pointer lanes, then the nodes, then (when the run needs it) a band underneath
 * for a long arrow or a ruler. Columns and lanes are fixed for the run, so nodes move only
 * when the list itself changes.
 */
const PAD = 8;
export interface ChainBox extends Box {
  id: string;
  text?: string;
}
export interface ChainLink {
  key: string;
  from: string;
  to: string;
  tone: "idle" | "new" | "cut";
  /** path drawn around the origin; the renderer slides it to (x, y) */
  d: string;
  head: string;
  x: number;
  y: number;
  under: boolean;
}
export interface ChainLayout {
  fontPx: number;
  nodes: Array<ChainBox & { nodeId: string; kind: "value" | "null" | "dummy"; state: CellState }>;
  links: ChainLink[];
  pointers: Array<ChainBox & { name: string; cx: number; stemTo: number }>;
  labels: ChainBox[];
  readout: ChainBox[];
  ruler: { x1: number; x2: number; y: number; pill: ChainBox } | null;
  boxes: ChainBox[];
}

export function layoutChain(
  frame: ChainScene,
  size: { width: number; height: number },
): ChainLayout {
  const { width: W, height: H } = size;
  const fontPx = sceneFont(W, H);
  const rowH = fontPx + 5;
  const tagH = fontPx + 5;
  const laneH = tagH + 3;
  const underH = frame.under ? tagH + 12 : 0;

  // row names sit left of the nodes when there is room, else on a line of their own
  const labelW = Math.max(0, ...frame.rows.map((r) => (r.label ? textWidth(r.label, fontPx) : 0)));
  const labelLeft = labelW > 0 && (W - 2 * PAD - labelW - 14) / frame.cols >= 40;
  const labelH = labelW > 0 && !labelLeft ? rowH : 0;
  const x0 = labelLeft ? PAD + labelW + 14 : PAD;

  const pitch = Math.min((W - PAD - x0) / frame.cols, 118);
  // an arrow needs at least 10 px; the rest goes to the node
  const nodeW = clamp(Math.min(pitch * 0.68, pitch - 10), 24, 74);
  const lanes = frame.rows.reduce((sum, r) => sum + r.lanes.length, 0);
  const stem = 8;
  const rowGap = frame.rows.length > 1 ? 6 : 0;
  const fixed =
    14 +
    rowH +
    6 +
    lanes * laneH +
    frame.rows.length * (labelH + stem) +
    (frame.rows.length - 1) * rowGap +
    underH;
  const nodeH = clamp(Math.min(nodeW * 1.25, (H - fixed) / frame.rows.length), 20, 60);
  const spare = Math.max(0, H - fixed - nodeH * frame.rows.length);
  // spread leftover height between the rows and around the block
  const share = Math.min(spare / (frame.rows.length + 1), 60);
  const top = 9 + (spare - share * (frame.rows.length - 1)) / 2;

  const span = pitch * frame.cols;
  const startX = x0 + (W - PAD - x0 - span) / 2;
  const cx = (col: number): number => startX + pitch * (col + 0.5);

  const rowTops: number[] = [];
  let yCursor = top + rowH + 6;
  for (const r of frame.rows) {
    rowTops.push(yCursor);
    yCursor += labelH + r.lanes.length * laneH + stem + nodeH + rowGap + share;
  }
  const nodeY = (row: number): number =>
    rowTops[row]! + labelH + frame.rows[row]!.lanes.length * laneH + stem;

  const nodes = frame.nodes.map((v) => ({
    id: `node-${v.id}`,
    nodeId: v.id,
    kind: v.kind,
    state: v.state,
    text: v.text,
    x: cx(v.col) - nodeW / 2,
    y: nodeY(v.row),
    w: nodeW,
    h: nodeH,
  }));
  const at = new Map(nodes.map((v) => [v.nodeId, v]));
  const col = new Map(frame.nodes.map((v) => [v.id, v]));

  const links: ChainLink[] = frame.links.map((l) => {
    const a = at.get(l.from)!;
    const z = at.get(l.to)!;
    const ca = col.get(l.from)!;
    const cz = col.get(l.to)!;
    const base = { key: `${l.from}>${l.to}`, from: l.from, to: l.to, tone: l.tone };
    if (ca.row === cz.row && Math.abs(ca.col - cz.col) === 1) {
      const dir = cz.col > ca.col ? 1 : -1;
      const len = pitch - nodeW - 3;
      const head = Math.min(6, len * 0.6);
      return {
        ...base,
        under: false,
        x: dir === 1 ? a.x + nodeW + 1 : a.x - 1,
        y: a.y + nodeH / 2,
        d: `M 0 0 H ${dir * (len - head)}`,
        head: `M ${dir * len} 0 L ${dir * (len - head)} ${-head * 0.7} L ${dir * (len - head)} ${head * 0.7} Z`,
      };
    }
    // runs underneath: down, across, and up into the bottom of the target
    const loop = l.from === l.to;
    const s = loop ? nodeW * 0.28 : 0;
    const from = a.x + nodeW / 2 + s;
    const to = z.x + nodeW / 2 - s;
    const depth = underH - 8;
    const r = Math.min(8, Math.abs(to - from) / 2);
    const dir = to > from ? 1 : -1;
    return {
      ...base,
      under: true,
      x: from,
      y: a.y + nodeH + 1,
      d: `M 0 0 V ${depth - r} Q 0 ${depth} ${dir * r} ${depth} H ${to - from - dir * r} Q ${to - from} ${depth} ${to - from} ${depth - r} V 7`,
      head: `M ${to - from} 0 L ${to - from - 4.5} 7 L ${to - from + 4.5} 7 Z`,
    };
  });

  const pointers = frame.pointers.map((p) => {
    const node = at.get(p.node)!;
    // a pointer's lane belongs to a row, whichever node it points at; a lane kept in the
    // node's own row comes first
    const own = col.get(p.node)!.row;
    const row = frame.rows[own]!.lanes.includes(p.name)
      ? own
      : frame.rows.findIndex((r) => r.lanes.includes(p.name));
    const lane = frame.rows[row]!.lanes.indexOf(p.name);
    const w = textWidth(p.name, fontPx) + 12;
    const centre = node.x + nodeW / 2;
    return {
      id: `pointer-${p.name}`,
      name: p.name,
      text: p.name,
      cx: centre,
      stemTo: node.y - 1,
      x: clamp(centre - w / 2, 2, W - 2 - w),
      y: rowTops[row]! + labelH + lane * laneH,
      w,
      h: tagH,
    };
  });

  const labels = frame.rows.flatMap((r, i) =>
    r.label
      ? [
          {
            id: `label-${i}`,
            text: r.label,
            x: PAD,
            y: labelLeft ? nodeY(i) + (nodeH - rowH) / 2 : rowTops[i]!,
            w: textWidth(r.label, fontPx),
            h: rowH,
          },
        ]
      : [],
  );

  let rx = labels.length > 0 ? PAD : clamp(startX + (pitch - nodeW) / 2, PAD, W * 0.2);
  const readout = frame.readout.map((text, i) => {
    const w = textWidth(text, fontPx);
    const box = { id: `readout-${i}`, text, x: rx, y: top, w, h: rowH };
    rx += w + 14;
    return box;
  });

  let ruler: ChainLayout["ruler"] = null;
  if (frame.ruler) {
    const a = at.get(frame.ruler.from)!;
    const z = at.get(frame.ruler.to)!;
    const xa = a.x + nodeW / 2;
    const xz = z.x + nodeW / 2;
    const w = textWidth(frame.ruler.label, fontPx) + 12;
    ruler = {
      x1: xa,
      x2: xz,
      y: a.y + nodeH + underH - 2 - tagH / 2,
      pill: {
        id: "ruler",
        text: frame.ruler.label,
        x: clamp((xa + xz) / 2 - w / 2, 2, W - 2 - w),
        y: a.y + nodeH + underH - 2 - tagH,
        w,
        h: tagH,
      },
    };
  }

  return {
    fontPx,
    nodes,
    links,
    pointers,
    labels,
    readout,
    ruler,
    boxes: [...nodes, ...pointers, ...labels, ...readout, ...(ruler ? [ruler.pill] : [])],
  };
}
