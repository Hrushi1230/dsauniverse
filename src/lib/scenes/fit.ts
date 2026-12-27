/**
 * Fit a scene's content into the canvas it was given, without letting its text
 * fall below a readable size.
 */
export interface Size {
  w: number;
  h: number;
}

/** Largest uniform scale at which `content` fits in `canvas`, capped at `max`. */
export function fitScale(content: Size, canvas: Size, max = Infinity): number {
  if (content.w <= 0 || content.h <= 0 || canvas.w <= 0 || canvas.h <= 0) return 1;
  return Math.min(canvas.w / content.w, canvas.h / content.h, max);
}

/**
 * Whether text of `fontUnits` (in content units) stays at least `floorPx` tall once
 * the content is scaled to fit. A scene whose layout cannot meet the floor must
 * simplify (drop a label, use a shorter caption) rather than shrink the text.
 */
export function textFits(fontUnits: number, scale: number, floorPx = 12): boolean {
  return fontUnits * scale >= floorPx - 1e-9;
}

/** Scale needed for `fontUnits` to render at `targetPx`. */
export function scaleForText(fontUnits: number, targetPx: number): number {
  return targetPx / fontUnits;
}
