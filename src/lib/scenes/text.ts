/** Text sizing shared by scene layouts. Monospace, so the width follows from the length. */
export const FONT_FLOOR = 12;
const MONO_ADVANCE = 0.62;

export function textWidth(text: string, fontPx: number): number {
  return Math.ceil([...text].length * fontPx * MONO_ADVANCE);
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** How far size caps may grow on a big monitor: 1 on a laptop, up to 1.9. */
export function roomScale(width: number, height: number): number {
  return clamp(Math.min(width / 728, height / 364), 1, 1.9);
}

/** Scene text size for a canvas: 12 px on phones and short laptops, larger on big screens. */
export function sceneFont(width: number, height: number): number {
  return clamp(Math.round(Math.min(width / 48, height / 20)), FONT_FLOOR, 18);
}
