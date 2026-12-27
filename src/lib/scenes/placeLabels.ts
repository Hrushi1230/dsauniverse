import { contains, overlapArea, type Box } from "@/lib/scenes/rect";

/**
 * Collision-free label placement.
 *
 * Each label is tried at a short list of candidate positions around the thing it
 * labels (its `anchor`), in the order the caller prefers. The first candidate that
 * stays inside the canvas and touches no obstacle and no label already placed wins.
 * Labels are placed in order of priority, so the important ones get the good spots.
 * A label that fits nowhere is hidden if it is `optional`; otherwise it takes the
 * least-bad spot and is reported as `forced` so a test can fail loudly.
 *
 * This is the greedy candidate-position approach used by chart label layouts
 * (UW IDL "Fast and Flexible Overlap Detection for Chart Labeling"; Vega-Lite).
 */
export type Side =
  | "top"
  | "bottom"
  | "left"
  | "right"
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "inside";

export interface LabelRequest {
  id: string;
  /** Size of the text box, in the canvas's units. */
  w: number;
  h: number;
  /** The object being labelled. */
  anchor: Box;
  /** Higher is placed first. */
  priority?: number;
  /** Candidate sides, most preferred first. */
  sides?: Side[];
  /** May be dropped rather than overlap something. */
  optional?: boolean;
}

export interface Placement {
  id: string;
  box: Box;
  side: Side;
  hidden: boolean;
  /** True when no clear spot existed and the least-overlapping one was used. */
  forced: boolean;
}

const DEFAULT_SIDES: Side[] = [
  "top",
  "bottom",
  "right",
  "left",
  "top-right",
  "top-left",
  "bottom-right",
  "bottom-left",
];

export function candidateBox(req: LabelRequest, side: Side, gap: number): Box {
  const a = req.anchor;
  const cx = a.x + a.w / 2 - req.w / 2;
  const cy = a.y + a.h / 2 - req.h / 2;
  switch (side) {
    case "top":
      return { x: cx, y: a.y - gap - req.h, w: req.w, h: req.h };
    case "bottom":
      return { x: cx, y: a.y + a.h + gap, w: req.w, h: req.h };
    case "left":
      return { x: a.x - gap - req.w, y: cy, w: req.w, h: req.h };
    case "right":
      return { x: a.x + a.w + gap, y: cy, w: req.w, h: req.h };
    case "top-left":
      return { x: a.x - gap - req.w, y: a.y - gap - req.h, w: req.w, h: req.h };
    case "top-right":
      return { x: a.x + a.w + gap, y: a.y - gap - req.h, w: req.w, h: req.h };
    case "bottom-left":
      return { x: a.x - gap - req.w, y: a.y + a.h + gap, w: req.w, h: req.h };
    case "bottom-right":
      return { x: a.x + a.w + gap, y: a.y + a.h + gap, w: req.w, h: req.h };
    case "inside":
      return { x: cx, y: cy, w: req.w, h: req.h };
  }
}

export function placeLabels(
  requests: readonly LabelRequest[],
  obstacles: readonly Box[],
  canvas: Box,
  options: { gap?: number } = {},
): Placement[] {
  const gap = options.gap ?? 2;
  const placed: Box[] = [];
  const out = new Map<string, Placement>();
  // Stable order: priority first, then the order given.
  const order = requests
    .map((r, i) => ({ r, i }))
    .sort((p, q) => (q.r.priority ?? 0) - (p.r.priority ?? 0) || p.i - q.i);

  for (const { r } of order) {
    const sides = r.sides ?? DEFAULT_SIDES;
    let best: { box: Box; side: Side; cost: number } | null = null;
    let chosen: Placement | null = null;
    for (const side of sides) {
      const box = candidateBox(r, side, gap);
      let cost = contains(canvas, box) ? 0 : 1e6;
      for (const o of obstacles) cost += overlapArea(box, o);
      for (const p of placed) cost += overlapArea(box, p);
      if (cost === 0) {
        chosen = { id: r.id, box, side, hidden: false, forced: false };
        break;
      }
      if (best === null || cost < best.cost) best = { box, side, cost };
    }
    if (!chosen) {
      chosen = r.optional
        ? { id: r.id, box: best!.box, side: best!.side, hidden: true, forced: false }
        : { id: r.id, box: best!.box, side: best!.side, hidden: false, forced: true };
    }
    if (!chosen.hidden) placed.push(chosen.box);
    out.set(r.id, chosen);
  }
  // Return in the caller's order.
  return requests.map((r) => out.get(r.id)!);
}
