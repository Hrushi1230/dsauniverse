/**
 * Where to put each edge's weight pill so it does not sit on a node, a node's
 * badge or state icon, its distance label, or another pill.
 *
 * A pill starts at the middle of its edge and slides along the edge to the
 * nearest spot that is clear; when no spot on the line is clear (a short edge
 * between two big nodes) it sits just beside the line instead. Obstacles are the WORST case for every node (badge,
 * icon and distance label all present), so a pill's position depends only on the
 * layout and the glyph scale, never on the current step: labels do not jump
 * around as badges come and go.
 *
 * All numbers are layout units; node-local sizes are multiplied by `k`.
 */
export interface LabelNode {
  id: string;
  x: number;
  y: number;
}
export interface LabelEdge {
  from: string;
  to: string;
  /** pill width in layout units at k = 1 */
  width: number;
}

const NODE_R = 5;
/** Pill height at k = 1. */
export const PILL_H = 5.2;
/** Widest badge text the engine emits ("∞", "L2", "in 0", "d10") at k = 1. */
const BADGE_W = 8.6;
const STEPS = [0.5, 0.44, 0.56, 0.38, 0.62, 0.32, 0.68, 0.26, 0.74, 0.2, 0.8];

interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** How much covering it matters; the state icon is small and drawn on top. */
  weight?: number;
}

function overlapArea(a: Rect, b: Rect): number {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return w > 0 && h > 0 ? w * h * (b.weight ?? 1) : 0;
}

/** Everything a node can draw around itself, in absolute layout units. */
export function nodeObstacles(n: LabelNode, k: number): Rect[] {
  const r = (x0: number, y0: number, x1: number, y1: number, weight = 1): Rect => ({
    weight,
    x0: n.x + x0 * k,
    y0: n.y + y0 * k,
    x1: n.x + x1 * k,
    y1: n.y + y1 * k,
  });
  return [
    // The circle's bounding square minus its empty corners (the square inscribed in
    // a circle is r / sqrt(2) = 0.71 r; 0.86 r keeps a margin without over-reserving).
    r(-NODE_R * 0.86, -NODE_R * 0.86, NODE_R * 0.86, NODE_R * 0.86), // circle
    r(2.4, -NODE_R - 3.8, 2.4 + BADGE_W, -NODE_R + 1), // badge
    r(-NODE_R - 2.4, -NODE_R - 2.4, -NODE_R + 2.2, -NODE_R + 2.2, 0.15), // state icon (soft)
    // No distance label under the node: GraphView only draws one when it differs
    // from the badge, and no module does that, so reserving it would only crowd
    // short edges.
  ];
}

export function placeEdgeLabels(
  nodes: readonly LabelNode[],
  edges: readonly LabelEdge[],
  k: number,
): Map<string, { x: number; y: number }> {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const obstacles = nodes.flatMap((n) => nodeObstacles(n, k));
  const placed: Rect[] = [];
  const out = new Map<string, { x: number; y: number }>();

  for (const e of edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) continue;
    const hw = (e.width * k) / 2;
    const hh = (PILL_H * k) / 2;
    let best = { score: Infinity, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    // How far the pill must move sideways to stop covering the line itself.
    const side = Math.abs(nx) * hw + Math.abs(ny) * hh + 0.9 * k;
    // On the line first, then beside it (left side before right: badges sit top-right).
    const offsets = [0, -side, side];
    search: for (const off of offsets) {
      for (const t of STEPS) {
        const x = a.x + dx * t + nx * off;
        const y = a.y + dy * t + ny * off;
        const pill: Rect = { x0: x - hw, y0: y - hh, x1: x + hw, y1: y + hh };
        let score = 0;
        for (const o of obstacles) score += overlapArea(pill, o);
        for (const p of placed) score += overlapArea(pill, p);
        // prefer the middle, and the line over beside it, when everything is clear
        score += Math.abs(t - 0.5) * 0.001 + Math.abs(off) * 0.0005;
        if (score < best.score) best = { score, x, y };
        if (score < 0.01) break search;
      }
    }
    out.set(`${e.from}-${e.to}`, { x: best.x, y: best.y });
    placed.push({ x0: best.x - hw, y0: best.y - hh, x1: best.x + hw, y1: best.y + hh });
  }
  return out;
}
