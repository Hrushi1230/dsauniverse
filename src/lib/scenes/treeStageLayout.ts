import type { CellState, TreeStageScene } from "@/engine/types";
import type { Box } from "@/lib/scenes/rect";
import { clamp, roomScale, sceneFont, textWidth } from "@/lib/scenes/text";

/**
 * Where everything in a tree scene goes. Pure geometry, one unit = one pixel.
 *
 * Column = in-order place, row = level. Two nodes on one level always have an ancestor's
 * column between them, and edges live only in the space between levels, so nodes, badges and
 * edges cannot meet.
 */
const PAD = 8;
export interface StageBox extends Box {
  id: string;
  text?: string;
}
export interface TreeStageLayout {
  fontPx: number;
  nodes: Array<StageBox & { nodeId: string; state: CellState; from?: { x: number; y: number } }>;
  badges: Array<StageBox & { nodeId: string }>;
  edges: Array<{
    key: string;
    tone: "idle" | "path";
    x: number;
    y: number;
    dx: number;
    dy: number;
  }>;
  band: Box | null;
  ladder: StageBox[];
  eye: { box: StageBox; sight: { x1: number; x2: number; y: number } } | null;
  shelves: Array<{
    label: StageBox;
    slots: Box[];
    items: Array<StageBox & { node: string; state: CellState; fromX: number; fromY: number }>;
    groups: Array<Box & { state: CellState }>;
  }>;
  line: {
    y: number;
    x1: number;
    x2: number;
    ticks: Array<StageBox & { cx: number; value: number }>;
    /** the allowed stretch; an end that is null runs off to infinity */
    from: number;
    to: number;
    lowX: number | null;
    highX: number | null;
    atX: number | null;
  } | null;
  readout: StageBox[];
  empty: StageBox | null;
  boxes: StageBox[];
}

export function layoutTreeStage(
  frame: TreeStageScene,
  size: { width: number; height: number },
): TreeStageLayout {
  const { width: W, height: H } = size;
  const fontPx = sceneFont(W, H);
  const big = roomScale(W, H);
  const rowH = fontPx + 5;
  const top = 9;
  const badgeW = fontPx + 4;

  const shelfH = clamp(H * 0.085, 22, 40 * big);
  const shelfGap = 7;
  const lineH = frame.line ? 14 + 6 + rowH : 0;
  const under = frame.shelves.length * (shelfH + shelfGap) + (lineH ? lineH + 6 : 0);

  const left = PAD + (frame.ladder ? textWidth("8", fontPx) + 8 : 0);
  const rightPad = PAD + (frame.eye ? 50 : badgeW);
  const pitch = Math.min((W - left - rightPad) / Math.max(frame.slots, 1), 92 * big);
  const x0 = left + (W - left - rightPad - pitch * frame.slots) / 2;
  const cx = (slot: number): number => x0 + pitch * (slot + 0.5);

  const treeTop = top + rowH + 6;
  const levels = Math.max(frame.levels, 1);
  const room = H - 5 - under - treeTop;
  const levelH = Math.min(room / levels, 104 * big);
  const nodeW = clamp(pitch * 1.15, 26, 58 * big);
  const nodeH = clamp(Math.min(nodeW, levelH - 13), 18, 46 * big);
  // spare height goes above and below the tree, never between steps
  const y0 = treeTop + (room - levelH * levels) / 2;
  const cy = (level: number): number => y0 + levelH * (level + 0.5);

  const nodes: TreeStageLayout["nodes"] = frame.nodes.map((v) => ({
    id: `node-${v.id}`,
    nodeId: v.id,
    text: v.text,
    state: v.state,
    x: cx(v.slot) - nodeW / 2,
    y: cy(v.level) - nodeH / 2,
    w: nodeW,
    h: nodeH,
  }));
  const at = new Map(nodes.map((v) => [v.nodeId, v]));
  const badges = frame.nodes.flatMap((v) => {
    if (v.badge === undefined) return [];
    const n = at.get(v.id)!;
    return [
      {
        id: `badge-${v.id}`,
        nodeId: v.id,
        text: v.badge,
        x: n.x + nodeW + 2,
        y: n.y + (nodeH - rowH) / 2,
        w: badgeW,
        h: rowH,
      },
    ];
  });

  const edges = frame.edges.map((e) => {
    const a = at.get(e.from)!;
    const z = at.get(e.to)!;
    const x = a.x + nodeW / 2;
    const y = a.y + nodeH;
    return { key: e.id ?? `to-${e.to}`, tone: e.tone, x, y, dx: z.x + nodeW / 2 - x, dy: z.y - y };
  });

  const band =
    frame.band === null
      ? null
      : {
          x: PAD - 4,
          y: cy(frame.band) - nodeH / 2 - 4,
          w: W - 2 * PAD + 8,
          h: nodeH + 8,
        };
  const ladder = frame.ladder
    ? Array.from({ length: frame.levels }, (_, i) => ({
        id: `level-${i}`,
        text: String(i + 1),
        x: PAD,
        y: cy(i) - rowH / 2,
        w: textWidth(String(i + 1), fontPx),
        h: rowH,
      }))
    : [];

  let eye: TreeStageLayout["eye"] = null;
  if (frame.eye && frame.band !== null) {
    const y = cy(frame.band);
    const box = { id: "eye", x: W - PAD - 22, y: y - 11, w: 22, h: 22 };
    const seen = frame.sees ? at.get(frame.sees)! : null;
    eye = {
      box,
      sight: { x1: seen ? seen.x + nodeW + 3 : box.x - 4, x2: box.x - 4, y },
    };
  }

  let shelfY = H - 5 - under + shelfGap;
  const labelW = Math.max(0, ...frame.shelves.map((s) => textWidth(s.label, fontPx)));
  const shelves = frame.shelves.map((s, k) => {
    const from = PAD + labelW + 8;
    const slotPitch = Math.min((W - PAD - from) / Math.max(s.capacity, 1), 46 * big);
    const w = slotPitch - clamp(slotPitch * 0.18, 3, 8);
    const y = shelfY;
    shelfY += shelfH + shelfGap;
    const slots = Array.from({ length: s.capacity }, (_, i) => ({
      x: from + slotPitch * i,
      y,
      w,
      h: shelfH,
    }));
    const items = s.items.map((it, i) => {
      const n = at.get(it.node);
      return {
        id: `shelf-${k}-${it.node}`,
        node: it.node,
        text: it.text,
        state: it.state,
        ...slots[i]!,
        fromX: n ? n.x + (nodeW - w) / 2 : slots[i]!.x,
        fromY: n ? n.y + (nodeH - shelfH) / 2 : y,
      };
    });
    const groups: Array<Box & { state: CellState }> = [];
    s.items.forEach((it, i) => {
      if (it.group === undefined) return;
      const slot = slots[i]!;
      if (i > 0 && s.items[i - 1]!.group === it.group) {
        const g = groups[groups.length - 1]!;
        g.w = slot.x + slot.w - g.x;
      } else groups.push({ x: slot.x, y, w: slot.w, h: shelfH, state: it.state });
    });
    return {
      label: {
        id: `shelf-label-${k}`,
        text: s.label,
        x: PAD,
        y: y + (shelfH - rowH) / 2,
        w: textWidth(s.label, fontPx),
        h: rowH,
      },
      slots,
      items,
      groups,
    };
  });

  frame.nodes.forEach((v, i) => {
    const slot = v.enter === undefined ? undefined : shelves[v.enter]?.slots[0];
    if (slot)
      nodes[i]!.from = { x: slot.x + (slot.w - nodeW) / 2, y: slot.y + (shelfH - nodeH) / 2 };
  });

  let line: TreeStageLayout["line"] = null;
  if (frame.line) {
    const { values, low, high, at: value } = frame.line;
    const y = H - 5 - rowH - 6 - 7;
    const step = Math.min((W - 2 * PAD) / (values.length + 1), 80 * big);
    const span = step * (values.length + 1);
    const x1 = (W - span) / 2;
    const xOf = (v: number): number => x1 + step * (values.indexOf(v) + 1);
    line = {
      y,
      x1,
      x2: x1 + span,
      ticks: values.map((v) => {
        const text = String(v);
        const w = textWidth(text, fontPx);
        return {
          id: `tick-${v}`,
          text,
          value: v,
          cx: xOf(v),
          x: xOf(v) - w / 2,
          y: y + 11,
          w,
          h: rowH,
        };
      }),
      from: low === null ? x1 : xOf(low),
      to: high === null ? x1 + span : xOf(high),
      lowX: low === null ? null : xOf(low),
      highX: high === null ? null : xOf(high),
      atX: value === null ? null : xOf(value),
    };
  }

  let rx = PAD;
  const readout = frame.readout.map((text, i) => {
    const w = textWidth(text, fontPx);
    const box = { id: `readout-${i}`, text, x: rx, y: top, w, h: rowH };
    rx += w + 16;
    return box;
  });

  const emptyText = "empty tree";
  const emptyW = textWidth(emptyText, fontPx) + 24;
  const empty =
    frame.nodes.length === 0
      ? {
          id: "empty",
          text: emptyText,
          x: (W - emptyW) / 2,
          y: treeTop + room / 2 - 18,
          w: emptyW,
          h: 36,
        }
      : null;

  return {
    fontPx,
    nodes,
    badges,
    edges,
    band,
    ladder,
    eye,
    shelves,
    line,
    readout,
    empty,
    boxes: [
      ...readout,
      ...nodes,
      ...badges,
      ...ladder,
      ...(eye ? [eye.box] : []),
      ...shelves.flatMap((s) => [s.label, ...s.items]),
      ...(line ? [{ id: "line", x: line.x1, y: line.y - 7, w: line.x2 - line.x1, h: 14 }] : []),
      ...(line ? line.ticks : []),
      ...(empty ? [empty] : []),
    ],
  };
}
