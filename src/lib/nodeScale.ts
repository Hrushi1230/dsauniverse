/**
 * Sizing for node-link drawings (graphs and trees) whose layout lives in a
 * 0-100 coordinate space but whose text must stay readable in real pixels.
 *
 * The drawing keeps its layout; only the node "glyph" (circle, label, badges,
 * weight pills, stroke) is scaled by one factor `k`, so a label renders at
 * `labelPx` regardless of how large the canvas is. `k` is capped so circles of
 * neighbouring nodes can never touch.
 */

/** Node label font size in layout units when k = 1. */
export const LABEL_UNITS = 4;
/** Circle radius in layout units when k = 1. */
export const BASE_NODE_R = 5;
/** Viewbox margin around the 0-100 layout when k = 1. */
export const BASE_MARGIN = 8;

const MIN_LABEL_PX = 14;
const MAX_LABEL_PX = 18;
/** Label grows gently with the canvas between the two bounds above. */
const LABEL_PX_PER_SIDE_PX = 0.018;
/** Largest fraction of the closest centre-to-centre gap one diameter may take. */
const MAX_DIAMETER_SHARE = 0.72;
const MIN_K = 0.3;

export interface NodeScaleInput {
  /** Rendered side of the square SVG in CSS px (min of width and height). */
  sidePx: number;
  /** Node centres in layout units. */
  points: readonly { x: number; y: number }[];
}

export interface NodeScale {
  /** Glyph scale factor. */
  k: number;
  /** Viewbox margin in layout units. */
  margin: number;
  /** Label size the drawing will actually render at, in CSS px. */
  labelPx: number;
}

/** Smallest centre-to-centre distance, or Infinity with fewer than two nodes. */
export function minNodeGap(points: readonly { x: number; y: number }[]): number {
  let best = Infinity;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const d = Math.hypot(points[i]!.x - points[j]!.x, points[i]!.y - points[j]!.y);
      if (d < best) best = d;
    }
  }
  return best;
}

/** Upper bound on k so two neighbouring circles keep a visible gap. */
export function maxScaleForSpacing(points: readonly { x: number; y: number }[]): number {
  const gap = minNodeGap(points);
  if (!Number.isFinite(gap) || gap <= 0) return Infinity;
  return (gap * MAX_DIAMETER_SHARE) / (2 * BASE_NODE_R);
}

export function viewBoxFor(margin: number): string {
  return `${-margin} ${-margin} ${100 + 2 * margin} ${100 + 2 * margin}`;
}

export function nodeScale({ sidePx, points }: NodeScaleInput): NodeScale {
  const side = Number.isFinite(sidePx) && sidePx > 0 ? sidePx : 400;
  const target = Math.min(MAX_LABEL_PX, Math.max(MIN_LABEL_PX, side * LABEL_PX_PER_SIDE_PX));
  const cap = Math.max(MIN_K, maxScaleForSpacing(points));

  // The margin grows with k (bigger glyphs need more room at the edges), which
  // shrinks px-per-unit a little; a few fixed-point rounds settle it.
  let k = 1;
  for (let i = 0; i < 4; i++) {
    const margin = BASE_MARGIN * Math.max(1, k);
    const pxPerUnit = side / (100 + 2 * margin);
    k = Math.min(cap, Math.max(MIN_K, target / (LABEL_UNITS * pxPerUnit)));
  }
  const margin = BASE_MARGIN * Math.max(1, k);
  const labelPx = LABEL_UNITS * k * (side / (100 + 2 * margin));
  return { k, margin, labelPx };
}
