/**
 * Axis-aligned boxes for scene layout. Pure geometry: no React, no DOM.
 * A scene's layout returns every box it will draw; the tests then prove no two
 * of them intersect, so "nothing overlaps" is a property, not a hope.
 */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const right = (b: Box): number => b.x + b.w;
export const bottom = (b: Box): number => b.y + b.h;

/** True when the boxes share area. `gap` demands that much clear space between them. */
export function overlaps(a: Box, b: Box, gap = 0): boolean {
  return (
    a.x < right(b) + gap && b.x < right(a) + gap && a.y < bottom(b) + gap && b.y < bottom(a) + gap
  );
}

export function overlapArea(a: Box, b: Box): number {
  const w = Math.min(right(a), right(b)) - Math.max(a.x, b.x);
  const h = Math.min(bottom(a), bottom(b)) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/** True when `inner` lies entirely inside `outer`. */
export function contains(outer: Box, inner: Box, tolerance = 1e-6): boolean {
  return (
    inner.x >= outer.x - tolerance &&
    inner.y >= outer.y - tolerance &&
    right(inner) <= right(outer) + tolerance &&
    bottom(inner) <= bottom(outer) + tolerance
  );
}

export function inset(b: Box, by: number): Box {
  return { x: b.x + by, y: b.y + by, w: Math.max(0, b.w - 2 * by), h: Math.max(0, b.h - 2 * by) };
}

export function centre(b: Box): { x: number; y: number } {
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

/** First pair of boxes that overlap, or null. Used by layout tests. */
export function firstOverlap(
  boxes: ReadonlyArray<{ id: string } & Box>,
  gap = 0,
): [string, string] | null {
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      if (overlaps(boxes[i]!, boxes[j]!, gap)) return [boxes[i]!.id, boxes[j]!.id];
    }
  }
  return null;
}
