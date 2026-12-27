import type { CellState, WaterTankScene } from "@/engine/types";
import { fitScale } from "@/lib/scenes/fit";
import {
  placeLabels,
  type LabelRequest,
  type Placement,
  type Side,
} from "@/lib/scenes/placeLabels";
import { overlapArea, type Box } from "@/lib/scenes/rect";

/**
 * Pure layout for the water-tank scene (container-with-most-water).
 *
 * `layoutWaterTank(frame, size)` returns every box the renderer draws, in the units of a
 * virtual canvas whose size is `canvas` (equal to the measured size unless the content
 * could not fit at readable text size, in which case it is larger and `scale` < 1). The
 * renderer only paints these boxes; nothing is positioned anywhere else, so the property
 * test in `__tests__/waterTankLayout.test.ts` is a proof about what ends up on screen.
 *
 * Two lists are returned, with different guarantees:
 *   - `boxes`: things that must never share area (walls, text, tags, gauge).
 *   - `overlays`: things drawn over or behind those on purpose (the water and the ghost of the
 *     last container, the level line and tick, the dashed best outline, the dimension line, the
 *     move arrow, the gauge fills). A wall's height label may sit on the translucent water or
 *     ghost (it is a tint, not an object); no other text may touch an overlay.
 *
 * All floating text goes through `placeLabels` (one request at a time, with a few anchors to try,
 * so each label picks the first spot that is clear of everything already placed).
 */

export const FONT_FLOOR = 12;
/** Width of one monospace glyph in em. 0.62 is above every mono face we ship, so boxes are never short. */
export const MONO_ADVANCE = 0.62;

export type BoxKind =
  | "wall"
  | "height-label"
  | "index-label"
  | "width-label"
  | "level-label"
  | "best-label"
  | "caption"
  | "tag-caret"
  | "tag"
  | "gauge-text"
  | "gauge-track"
  | "gauge-swatch"
  | "gauge-chip"
  | "water"
  | "ghost"
  | "level-line"
  | "level-tick"
  | "outline"
  | "dimension"
  | "arrow"
  | "gauge-fill"
  | "gauge-tick";

export interface LayoutBox extends Box {
  id: string;
  kind: BoxKind;
  /** Text drawn centred in the box (labels only). */
  text?: string;
  /** Font size in canvas units; the real size is `fontPx * scale`. */
  fontPx?: number;
}

export interface WallGeom extends LayoutBox {
  index: number;
  height: number;
  state: CellState;
  /** Column centre, shared by everything that hangs off this wall. */
  cx: number;
}

/** A wall's height, drawn above it. `chip` marks the wall that sets the level (a badge wider than a thin wall). */
export interface HeightLabel extends LayoutBox {
  wall: number;
  chip: "shorter" | "equal" | null;
}

export interface IndexLabel extends LayoutBox {
  wall: number;
  /** a pointer stands on this wall: drawn bold */
  pointed: boolean;
}

export interface TagGeom {
  id: string;
  name: string;
  index: number;
  text: string;
  caret: LayoutBox;
  pill: LayoutBox;
}

export interface GaugeRow {
  text: LayoutBox;
  track: LayoutBox;
  /** the part of the track that is filled; width = track width x fraction */
  fill: LayoutBox;
  fraction: number;
}

/**
 * The best-so-far readout. With room it is a second row with its own bar (`track`, `fill`);
 * in the one-row gauge it is a tick on the first row's bar (`tick`) plus its number.
 */
export interface BestReadout {
  text: LayoutBox;
  swatch: LayoutBox;
  track: LayoutBox | null;
  fill: LayoutBox | null;
  tick: LayoutBox | null;
  fraction: number;
}

export interface WaterTankLayout {
  /** the measured size */
  size: { width: number; height: number };
  /** the virtual canvas the boxes live in (use as the viewBox) */
  canvas: { width: number; height: number };
  /** canvas units to CSS px; text is `fontPx * scale` tall on screen */
  scale: number;
  fontPx: number;
  /** canvas units per unit of wall height (every wall is `height * unit` tall) */
  unit: number;
  groundY: number;
  ground: { x1: number; x2: number; y: number };
  /** the plot band (walls stand in it), so tests can report how tall the drawing really is */
  plot: Box;
  walls: WallGeom[];
  heightLabels: HeightLabel[];
  indexLabels: IndexLabel[];
  water: LayoutBox | null;
  /** faint copy of the container just measured, shown on the move step */
  ghost: LayoutBox | null;
  levelLine: LayoutBox | null;
  /** vertical tick from the ground to the water level, with its label when there is room */
  levelTick: { tick: LayoutBox; label: LayoutBox | null } | null;
  /** the best container as a dashed outline, only when it is not the pair being shown */
  outline: { box: LayoutBox; label: LayoutBox | null } | null;
  /** horizontal dimension line between the two pointer tags, and its "width N" label */
  dimension: { line: LayoutBox; label: LayoutBox } | null;
  /** inward arrow from the dropped wall to the pointer's new wall (move step only) */
  arrow: { box: LayoutBox; x1: number; x2: number; y: number } | null;
  /** one short line above the tank: why the equal pair sets the level, or why the dropped wall can go */
  caption: LayoutBox | null;
  tags: TagGeom[];
  gauge: {
    rows: 1 | 2 | 3;
    now: GaugeRow;
    best: BestReadout | null;
    chip: (LayoutBox & { verdict: "new-best" | "kept" }) | null;
  };
  boxes: LayoutBox[];
  overlays: LayoutBox[];
}

const PAD = 8;
const PAD_TOP = 4;
const TRACK_H = 10;
const GAUGE_MAX_W = 900;
const MIN_TRACK_W = 90;
const GAP = 4;
const MIN_PLOT = 70;

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function fontFor(width: number): number {
  return width < 600 ? 12 : width < 1000 ? 13 : width < 1500 ? 14 : width < 2000 ? 15 : 17;
}

/** Width a string needs, from its length (monospace). */
export function textWidth(text: string | number, fontPx: number): number {
  return Math.ceil(String(text).length * fontPx * MONO_ADVANCE);
}

export function formulaText(width: number, level: number | null): string {
  return level === null
    ? `width ${width} × level – = –`
    : `width ${width} × level ${level} = ${width * level}`;
}

/** Sideways nudges to try, smallest first, alternating sides, never more than a label's width. */
function nudges(lw: number): number[] {
  const out = [0];
  for (let d = 3; d <= lw + 2; d += 3) out.push(-d, d);
  return out;
}

export const EQUAL_CAPTION = "equal: both set the level";
export const DROP_CAPTION = "dropped wall can't do better";

/** Vertical bands, top to bottom, that do not depend on the frame. */
function bands(fontPx: number, rows: number): { top: number; capH: number; bottom: number } {
  const labelH = fontPx + 4;
  const capH = labelH + 2;
  return {
    // gauge rows, gap, caption strip, row for the tallest wall's height label
    top: PAD_TOP + rows * (fontPx + 8) + 4 + capH + labelH + GAP,
    capH,
    // under the ground: index row, tag row (caret + pill), width label row, pad
    bottom: GAP + labelH + 2 + 5 + labelH + GAP + labelH + 4,
  };
}

export function layoutWaterTank(
  frame: WaterTankScene,
  size: { width: number; height: number },
): WaterTankLayout {
  const { heights } = frame;
  const n = heights.length;
  const maxH = Math.max(1, ...heights);
  const fontPx = fontFor(size.width);
  const labelH = fontPx + 4;
  const rowH = fontPx + 8;

  /* ---- how many gauge rows fit across the top (a property of the width only, so it never changes mid-run) ---- */
  const maxWidthU = n - 1;
  const maxArea = Math.max(1, maxWidthU * maxH);
  const textColW = textWidth(formulaText(maxWidthU, maxH), fontPx) + 4;
  const chipW = 16 + 4 + textWidth("not better", fontPx) + 12;
  const bestBlockW = 22 + textWidth(`best ${maxArea}`, fontPx);
  const gaugeW = Math.min(size.width - 2 * PAD, GAUGE_MAX_W);
  const oneRowTrackW = gaugeW - textColW - 12 - 12 - bestBlockW - 12 - chipW;
  const twoRowTrackW = gaugeW - textColW - 12 - chipW - 12;
  const rows: 1 | 2 | 3 = oneRowTrackW >= MIN_TRACK_W ? 1 : twoRowTrackW >= MIN_TRACK_W ? 2 : 3;

  const band = bands(fontPx, rows);
  const need = {
    w: n * (textWidth(maxH, fontPx) + 2) + 2 * PAD,
    h: band.top + MIN_PLOT + band.bottom,
  };
  const scale = fitScale(need, { w: size.width, h: size.height }, 1);
  const VW = size.width / scale;
  const VH = size.height / scale;
  const trackW = rows === 1 ? oneRowTrackW : rows === 2 ? twoRowTrackW : gaugeW - textColW - 12;
  const gaugeBottom = PAD_TOP + rows * rowH;
  const capY = gaugeBottom + 4;

  /* ---- plot: walls proportional to their height ---- */
  const plotTop = band.top;
  const groundY = VH - band.bottom;
  const plotH = Math.max(40, groundY - plotTop);
  const unit = plotH / maxH;
  const cwMax = Math.max(64, 0.9 * plotH + 40);
  const cw = Math.min((VW - 2 * PAD) / n, cwMax);
  const plotW = cw * n;
  const plotX = (VW - plotW) / 2;
  const wallW = clamp(cw * 0.45, 5, 44);
  const colX = (i: number): number => plotX + (i + 0.5) * cw;

  // anchored at a fixed left edge so the text never jumps sideways between inputs
  const gaugeX = PAD;
  const trackX = gaugeX + textColW + 12;

  const pair = frame.pair;
  const width = pair ? pair.right - pair.left : 0;
  const level = frame.level;
  const area = level === null ? 0 : width * level;
  const textH = labelH;

  const rowY = (r: number): number => PAD_TOP + r * rowH;
  const textBox = (id: string, x: number, r: number, text: string): LayoutBox => ({
    id,
    kind: "gauge-text",
    x,
    y: rowY(r) + (rowH - textH) / 2,
    w: textWidth(text, fontPx),
    h: textH,
    text,
    fontPx,
  });
  const trackBox = (id: string, r: number): LayoutBox => ({
    id,
    kind: "gauge-track",
    x: trackX,
    y: rowY(r) + (rowH - TRACK_H) / 2,
    w: trackW,
    h: TRACK_H,
  });
  const fillBox = (id: string, track: LayoutBox, fraction: number): LayoutBox => ({
    id,
    kind: "gauge-fill",
    x: track.x,
    y: track.y,
    w: track.w * fraction,
    h: track.h,
  });

  const nowText = textBox("gauge-now-text", gaugeX, 0, formulaText(width, level));
  const nowTrack = trackBox("gauge-now-track", 0);
  const nowFraction = clamp(area / maxArea, 0, 1);
  const now: GaugeRow = {
    text: nowText,
    track: nowTrack,
    fill: fillBox("gauge-now-fill", nowTrack, nowFraction),
    fraction: nowFraction,
  };

  // the last frame's top row already IS the best container, so the best readout would repeat it
  let bestRow: BestReadout | null = null;
  if (frame.stage !== "done") {
    const bestFraction = frame.best ? clamp(frame.best.area / maxArea, 0, 1) : 0;
    const bestText = `best ${frame.best ? frame.best.area : "–"}`;
    if (rows === 1) {
      const bx = nowTrack.x + nowTrack.w + 12;
      bestRow = {
        text: textBox("gauge-best-text", bx + 22, 0, bestText),
        swatch: {
          id: "gauge-best-swatch",
          kind: "gauge-swatch",
          x: bx,
          y: rowY(0) + (rowH - TRACK_H) / 2,
          w: 16,
          h: TRACK_H,
        },
        track: null,
        fill: null,
        tick:
          frame.best === null
            ? null
            : {
                id: "gauge-best-tick",
                kind: "gauge-tick",
                x: clamp(
                  nowTrack.x + bestFraction * nowTrack.w - 1,
                  nowTrack.x,
                  nowTrack.x + nowTrack.w - 2,
                ),
                y: nowTrack.y - 3,
                w: 2,
                h: nowTrack.h + 6,
              },
        fraction: bestFraction,
      };
    } else {
      const bestTrack = trackBox("gauge-best-track", 1);
      bestRow = {
        text: textBox("gauge-best-text", gaugeX + 22, 1, bestText),
        swatch: {
          id: "gauge-best-swatch",
          kind: "gauge-swatch",
          x: gaugeX,
          y: rowY(1) + (rowH - TRACK_H) / 2,
          w: 16,
          h: TRACK_H,
        },
        track: bestTrack,
        fill: fillBox("gauge-best-fill", bestTrack, bestFraction),
        tick: null,
        fraction: bestFraction,
      };
    }
  }

  let chip: WaterTankLayout["gauge"]["chip"] = null;
  if (frame.verdict) {
    const text = frame.verdict === "new-best" ? "new best" : "not better";
    const w = 16 + 4 + textWidth(text, fontPx) + 12;
    const h = fontPx + 8;
    chip = {
      id: "gauge-chip",
      kind: "gauge-chip",
      verdict: frame.verdict,
      text,
      fontPx,
      x: rows === 3 ? gaugeX : gaugeX + gaugeW - chipW,
      y: rowY(rows === 3 ? 2 : 0) + (rowH - h) / 2,
      w,
      h,
    };
  }

  const walls: WallGeom[] = heights.map((h, i) => ({
    id: `wall-${i}`,
    kind: "wall",
    index: i,
    height: h,
    state: frame.states[i] ?? "idle",
    cx: colX(i),
    x: colX(i) - wallW / 2,
    y: groundY - h * unit,
    w: wallW,
    h: h * unit,
  }));

  /* ---- water, ghost, level line, best outline ---- */
  let water: LayoutBox | null = null;
  let levelLine: LayoutBox | null = null;
  const between = (
    left: number,
    right: number,
    lvl: number,
    id: string,
    kind: BoxKind,
  ): LayoutBox => {
    const l = walls[left]!;
    const r = walls[right]!;
    const x = l.x + l.w;
    return { id, kind, x, y: groundY - lvl * unit, w: r.x - x, h: lvl * unit };
  };
  if (pair && level !== null) {
    water = between(pair.left, pair.right, level, "water", "water");
    levelLine = {
      id: "level-line",
      kind: "level-line",
      x: water.x,
      y: water.y - 1,
      w: water.w,
      h: 2,
    };
  }
  const drop = frame.drop;
  const ghost = drop
    ? between(drop.ghost.left, drop.ghost.right, drop.ghost.level, "ghost", "ghost")
    : null;

  let outlineBox: LayoutBox | null = null;
  const best = frame.best;
  if (best && frame.stage !== "done") {
    const sameAsShown =
      pair !== null && level !== null && best.left === pair.left && best.right === pair.right;
    if (!sameAsShown) {
      outlineBox = between(
        best.left,
        best.right,
        best.area / (best.right - best.left),
        "best-outline",
        "outline",
      );
    }
  }

  /* ---- tags under the walls, with the dimension line between them ---- */
  const tagBase = groundY + GAP + labelH + 2;
  const pointers = [...frame.pointers].sort((a, b) => a.index - b.index);
  let bestSeen = 0;
  const tagDefs = pointers.map((p) => {
    const name = p.name === "best" ? `best-${bestSeen++}` : p.name;
    // a `best` tag carries a 12 px icon in front of its text
    const w = textWidth(p.name, fontPx) + (p.name === "best" ? 28 : 10);
    return { name: p.name, id: `tag-${name}`, index: p.index, text: p.name, w };
  });
  const tagX = tagDefs.map((t) => colX(t.index) - t.w / 2);
  for (let i = 0; i < tagX.length; i += 1) {
    tagX[i] = Math.max(tagX[i]!, i === 0 ? PAD : tagX[i - 1]! + tagDefs[i - 1]!.w + GAP);
  }
  for (let i = tagX.length - 1; i >= 0; i -= 1) {
    const limit = i === tagX.length - 1 ? VW - PAD : tagX[i + 1]! - GAP;
    tagX[i] = Math.min(tagX[i]!, limit - tagDefs[i]!.w);
  }
  const tags: TagGeom[] = tagDefs.map((t, i) => ({
    id: t.id,
    name: t.name,
    index: t.index,
    text: t.text,
    caret: { id: `${t.id}-caret`, kind: "tag-caret", x: colX(t.index) - 4, y: tagBase, w: 8, h: 5 },
    pill: {
      id: t.id,
      kind: "tag",
      x: tagX[i]!,
      y: tagBase + 5,
      w: t.w,
      h: labelH,
      text: t.text,
      fontPx,
    },
  }));
  const pillMid = tagBase + 5 + labelH / 2;
  let dimLine: LayoutBox | null = null;
  if (pair) {
    dimLine = {
      id: "dimension-line",
      kind: "dimension",
      x: colX(pair.left),
      y: pillMid - 1,
      w: colX(pair.right) - colX(pair.left),
      h: 2,
    };
  }

  /* ---- arrow from the dropped wall to the pointer's new wall ---- */
  let arrow: WaterTankLayout["arrow"] = null;
  if (drop) {
    const from = walls[drop.wall]!;
    const to = walls[drop.to]!;
    // inside the shorter of the two walls, so it never crosses a label
    const y = groundY - (Math.min(from.height, to.height) * unit) / 2;
    const x1 = from.cx;
    const x2 = to.cx;
    arrow = {
      x1,
      x2,
      y,
      box: {
        id: "move-arrow",
        kind: "arrow",
        x: Math.min(x1, x2),
        y: y - 3,
        w: Math.abs(x2 - x1),
        h: 6,
      },
    };
  }

  /* ---- static boxes: everything above is fixed, the labels below are fitted around it ---- */
  const canvasBox: Box = { x: 0, y: 0, w: VW, h: VH };
  const staticBoxes: LayoutBox[] = [
    ...walls,
    ...tags.flatMap((t) => [t.caret, t.pill]),
    now.text,
    now.track,
    ...(bestRow ? [bestRow.text, bestRow.swatch, ...(bestRow.track ? [bestRow.track] : [])] : []),
    ...(chip ? [chip] : []),
  ];
  const obstacles: Box[] = [...staticBoxes];
  // water and ghost are tints: a wall's height may sit on them, so they join the obstacles after the heights
  if (ghost) obstacles.push({ x: ghost.x, y: ghost.y - 1, w: ghost.w, h: 2 });
  if (levelLine) obstacles.push(levelLine);
  // The best-tick sticks out past its track; it is an overlay (so not in `boxes`), but a label
  // must still keep clear of it.
  if (bestRow?.tick) obstacles.push(bestRow.tick);
  if (arrow) obstacles.push(arrow.box);
  if (dimLine) obstacles.push(dimLine);
  const edgesOf = (o: Box): Box[] => [
    { x: o.x, y: o.y - 1, w: o.w, h: 2 },
    { x: o.x - 1, y: o.y, w: 2, h: o.h },
    { x: o.x + o.w - 1, y: o.y, w: 2, h: o.h },
  ];
  // a dashed outline has no fill, so only its three edges are in the way of text
  const outlineEdges = outlineBox ? edgesOf(outlineBox) : [];
  obstacles.push(...outlineEdges);

  /** Places one label at the first anchor that is clear; a hidden optional label stays hidden. */
  const place = (
    id: string,
    w: number,
    h: number,
    variants: Array<{ anchor: Box; sides: Side[] }>,
    optional: boolean,
    /** obstacles a required label may cross as a last resort (a dashed line; the text gets a halo) */
    relax: Box[] = [],
  ): Placement => {
    const attempt = (against: Box[]): Placement | null => {
      for (const v of variants) {
        const req: LabelRequest = { id, w, h, anchor: v.anchor, sides: v.sides, optional: true };
        const p = placeLabels([req], against, canvasBox, { gap: GAP })[0]!;
        if (!p.hidden) return p;
      }
      return null;
    };
    let found = attempt(obstacles);
    if (!found && !optional && relax.length) {
      found = attempt(obstacles.filter((o) => !relax.includes(o)));
    }
    if (found) {
      obstacles.push(found.box);
      return found;
    }
    const v = variants[0]!;
    const req: LabelRequest = { id, w, h, anchor: v.anchor, sides: v.sides, optional };
    const result = placeLabels([req], obstacles, canvasBox, { gap: GAP })[0]!;
    if (!result.hidden) obstacles.push(result.box);
    return result;
  };

  const lo = pair?.left ?? -10;
  const hi = pair?.right ?? -10;
  const pointed = new Set<number>(frame.pointers.map((p) => p.index));
  // walls the step's sentence names: the pointers, and on a move step the wall just dropped
  const named = new Set<number>(pointed);
  if (frame.drop) named.add(frame.drop.wall);
  const digits = textWidth(maxH, fontPx);
  // Thin walls (phone, many walls): label only the pair and every second wall, never next to the pair.
  const thin = cw < digits + 14;
  const showHeight = (i: number): boolean =>
    !thin || named.has(i) || (i % 2 === 0 && Math.abs(i - lo) > 1 && Math.abs(i - hi) > 1);

  // 1. positions, small and muted along the ground (bold under the pointers)
  const indexLabels: IndexLabel[] = [];
  const indexSlots = walls.filter((w) => !thin || named.has(w.index) || showHeight(w.index));
  for (const w of indexSlots) {
    const text = String(w.index);
    const p = place(
      `index-${w.index}`,
      textWidth(text, fontPx),
      labelH,
      [{ anchor: { x: w.x, y: w.y, w: w.w, h: w.h }, sides: ["bottom"] }],
      false,
    );
    indexLabels.push({
      id: `index-${w.index}`,
      kind: "index-label",
      wall: w.index,
      pointed: pointed.has(w.index),
      ...p.box,
      text,
      fontPx,
    });
  }

  // 2. the width label, under the dimension line, clamped inside the canvas
  let dimension: WaterTankLayout["dimension"] = null;
  if (dimLine && pair) {
    const text = `width ${width}`;
    const lw = textWidth(text, fontPx);
    const mid = (colX(pair.left) + colX(pair.right)) / 2;
    const x = clamp(mid - lw / 2, PAD, VW - PAD - lw);
    const p = place(
      "width-label",
      lw,
      labelH,
      [{ anchor: { x, y: tagBase + 5, w: lw, h: labelH }, sides: ["bottom"] }],
      false,
    );
    dimension = {
      line: dimLine,
      label: { id: "width-label", kind: "width-label", ...p.box, text, fontPx },
    };
  }

  // the caption strip is reserved: no other label may float up into it
  const strip: Box = { x: 0, y: capY, w: VW, h: band.capH };
  obstacles.push(strip);

  // 3. wall heights above the walls; the wall(s) that set the level get a badge wider than a thin wall
  const limiting = new Set<number>();
  if (pair && level !== null && (frame.stage === "measure" || frame.stage === "record")) {
    for (const i of [pair.left, pair.right]) if (heights[i] === level) limiting.add(i);
  }
  const equal = pair !== null && heights[pair.left] === heights[pair.right];
  // the wall that sets the level first, then the other pointer wall, then everything else
  const rank = (i: number): number => (limiting.has(i) ? 0 : named.has(i) ? 1 : 2);
  const order = walls
    .filter((w) => showHeight(w.index))
    .sort((a, b) => rank(a.index) - rank(b.index) || a.index - b.index);
  const badge = (i: number): number => (limiting.has(i) ? 8 : 0);
  // two neighbouring pointer walls on thin columns: start each label half the overlap apart
  const preferred = new Map<number, number>();
  if (pair && pair.right - pair.left === 1) {
    const wl = textWidth(heights[pair.left]!, fontPx) + badge(pair.left);
    const wr = textWidth(heights[pair.right]!, fontPx) + badge(pair.right);
    const need = (wl + wr) / 2 + 2 - cw;
    if (need > 0) {
      preferred.set(pair.left, -need / 2);
      preferred.set(pair.right, need / 2);
    }
  }
  const placedHeights = new Map<number, HeightLabel>();
  for (const w of order) {
    const chipKind = limiting.has(w.index) ? (equal ? "equal" : "shorter") : null;
    const text = String(w.height);
    const lw = textWidth(text, fontPx) + badge(w.index);
    // above the wall; a label that would straddle the water line, the ghost or the dashed
    // outline goes just above that line instead
    const tops = [w.y];
    for (const line of [water, ghost, outlineBox]) {
      if (line && line.y < w.y) tops.push(line.y - 2);
    }
    if (tops.length > 1) tops.push(Math.min(...tops) - 2);
    const first = preferred.get(w.index);
    const dxs = first === undefined ? nudges(lw) : [first, ...nudges(lw)];
    const p = place(
      `height-${w.index}`,
      lw,
      labelH,
      tops.flatMap((y) =>
        dxs.map((dx) => ({
          anchor: { x: w.cx - lw / 2 + dx, y, w: lw, h: 0 },
          sides: ["top"] as Side[],
        })),
      ),
      // pointer walls always get their height; another wall's label is dropped rather than overlap
      !named.has(w.index),
      outlineEdges,
    );
    if (p.hidden) continue;
    placedHeights.set(w.index, {
      id: `height-${w.index}`,
      kind: "height-label",
      wall: w.index,
      chip: chipKind,
      ...p.box,
      text,
      fontPx,
    });
  }
  const heightLabels = [...placedHeights.values()].sort((a, b) => a.wall - b.wall);
  if (water) obstacles.push(water);
  if (ghost) obstacles.push(ghost);

  obstacles.splice(obstacles.indexOf(strip), 1);
  // 4. the caption strip: reserved on every frame, used when a picture needs one line of reason
  let caption: LayoutBox | null = null;
  const captionText =
    frame.stage === "move" ? DROP_CAPTION : limiting.size === 2 ? EQUAL_CAPTION : null;
  if (captionText && pair) {
    const lw = textWidth(captionText, fontPx);
    const mid = (colX(pair.left) + colX(pair.right)) / 2;
    const x = clamp(mid - lw / 2, PAD, VW - PAD - lw);
    const p = place(
      "caption",
      lw,
      labelH,
      [{ anchor: { x, y: capY, w: lw, h: band.capH }, sides: ["inside"] }],
      false,
    );
    caption = { id: "caption", kind: "caption", ...p.box, text: captionText, fontPx };
  }

  // 5. the level tick, in a gap between two walls inside the tank, with its label above the water
  let levelTick: WaterTankLayout["levelTick"] = null;
  if (water && pair && level !== null) {
    const centre = water.x + water.w / 2;
    const candidates: number[] = [];
    for (let g = pair.left; g < pair.right; g += 1) candidates.push((colX(g) + colX(g + 1)) / 2);
    candidates.sort((a, b) => Math.abs(a - centre) - Math.abs(b - centre));
    // last resort: hard against the inner edge of the left pair wall
    candidates.push(walls[pair.left]!.x + walls[pair.left]!.w + 2.5);
    const free: LayoutBox[] = [];
    for (const gx of candidates) {
      const tick: LayoutBox = {
        id: "level-tick",
        kind: "level-tick",
        x: gx - 1,
        y: water.y,
        w: 2,
        h: water.h,
      };
      // a tick must not run through a label that already sits in the water
      if (
        obstacles.some(
          (o) =>
            o !== water &&
            o !== levelLine &&
            !outlineEdges.includes(o) &&
            overlapArea(o, tick) > 1e-6,
        )
      ) {
        continue;
      }
      free.push(tick);
    }
    // the long label first, anywhere it fits; otherwise just the number
    for (const text of [`level ${level}`, `lvl ${level}`]) {
      const lw = textWidth(text, fontPx);
      for (const tick of free) {
        const gx = tick.x + 1;
        const p = place(
          "level-label",
          lw,
          labelH,
          [0, -lw / 2 + 1, lw / 2 - 1].map((dx) => ({
            anchor: { x: gx - lw / 2 + dx, y: water.y, w: lw, h: 0 },
            sides: ["top"] as Side[],
          })),
          true,
        );
        if (!p.hidden) {
          levelTick = {
            tick,
            label: { id: "level-label", kind: "level-label", ...p.box, text, fontPx },
          };
          break;
        }
      }
      if (levelTick) break;
    }
    // no room above the water line (the shorter wall's height sits there): put the label in the
    // water itself, beside the tick, just under the surface or at mid-depth. Water and ghost are
    // tints, so text may sit on them; walls, lines and other labels still block it.
    if (!levelTick) {
      const tints = new Set<Box>([water, ...(ghost ? [ghost] : [])]);
      const against = obstacles.filter((o) => !tints.has(o));
      const ys = [water.y + 2, water.y + water.h / 2 - labelH / 2];
      for (const text of [`level ${level}`, `lvl ${level}`]) {
        const lw = textWidth(text, fontPx);
        for (const tick of free) {
          for (const y of ys) {
            for (const side of ["right", "left"] as Side[]) {
              const req: LabelRequest = {
                id: "level-label",
                w: lw,
                h: labelH,
                anchor: { x: tick.x, y, w: tick.w, h: labelH },
                sides: [side],
                optional: true,
              };
              const p = placeLabels([req], against, canvasBox, { gap: GAP })[0]!;
              if (p.hidden) continue;
              obstacles.push(p.box);
              levelTick = {
                tick,
                label: { id: "level-label", kind: "level-label", ...p.box, text, fontPx },
              };
              break;
            }
            if (levelTick) break;
          }
          if (levelTick) break;
        }
        if (levelTick) break;
      }
      // last resort, a gap only just wider than the text: put the label over the tick at
      // mid-depth, like a dimension line broken by its number (the text has a halo). The free
      // space around the tick is worked out directly, so a gap that is too narrow costs nothing.
      if (!levelTick && water.h >= labelH + 8) {
        const y = water.y + water.h / 2 - labelH / 2;
        const inBand = against.filter((o) => o.y < y + labelH - 1e-6 && o.y + o.h > y + 1e-6);
        const spaces = free.map((tick) => {
          const cx = tick.x + 1;
          let from = canvasBox.x;
          let to = canvasBox.x + canvasBox.w;
          for (const o of inBand) {
            if (o.x + o.w / 2 < cx) from = Math.max(from, o.x + o.w);
            else to = Math.min(to, o.x);
          }
          return { tick, cx, from, to };
        });
        for (const text of [`level ${level}`, `lvl ${level}`]) {
          const lw = textWidth(text, fontPx);
          // the tick must stay well under the text, not at its edge
          const space = spaces.find(
            (sp) => sp.to - sp.from >= lw && sp.from <= sp.cx - 4 && sp.to >= sp.cx + 4,
          );
          if (!space) continue;
          const box: Box = {
            x: clamp(space.cx - lw / 2, space.from, space.to - lw),
            y,
            w: lw,
            h: labelH,
          };
          obstacles.push(box);
          levelTick = {
            tick: space.tick,
            label: { id: "level-label", kind: "level-label", ...box, text, fontPx },
          };
          break;
        }
      }
    }
    // shallow water under a dashed best outline: as wall heights do, the label may cross the
    // dashed line above the water as a last resort (its halo breaks the dashes)
    if (!levelTick) {
      const dashFree = obstacles.filter((o) => !outlineEdges.includes(o));
      for (const text of [`level ${level}`, `lvl ${level}`]) {
        const lw = textWidth(text, fontPx);
        for (const tick of free) {
          const gx = tick.x + 1;
          for (const dx of [0, -lw / 2 + 1, lw / 2 - 1]) {
            const req: LabelRequest = {
              id: "level-label",
              w: lw,
              h: labelH,
              anchor: { x: gx - lw / 2 + dx, y: water.y, w: lw, h: 0 },
              sides: ["top"],
              optional: true,
            };
            const p = placeLabels([req], dashFree, canvasBox, { gap: GAP })[0]!;
            if (p.hidden) continue;
            obstacles.push(p.box);
            levelTick = {
              tick,
              label: { id: "level-label", kind: "level-label", ...p.box, text, fontPx },
            };
            break;
          }
          if (levelTick) break;
        }
        if (levelTick) break;
      }
    }
    if (!levelTick && free[0]) levelTick = { tick: free[0], label: null };
  }

  // 6. the dashed best container gets its own label
  let outline: WaterTankLayout["outline"] = null;
  if (outlineBox && best) {
    const text = `best so far ${best.area}`;
    const lw = textWidth(text, fontPx);
    const sides: Side[] = ["top"];
    const p = place(
      "best-label",
      lw,
      labelH,
      [
        {
          anchor: { x: outlineBox.x + outlineBox.w / 2 - lw / 2, y: outlineBox.y, w: lw, h: 0 },
          sides,
        },
        { anchor: { x: outlineBox.x, y: outlineBox.y, w: lw, h: 0 }, sides },
        {
          anchor: { x: outlineBox.x + outlineBox.w - lw, y: outlineBox.y, w: lw, h: 0 },
          sides,
        },
        // last resort: the free caption strip, over the left end of the outline
        {
          anchor: { x: clamp(outlineBox.x, PAD, VW - PAD - lw), y: capY, w: lw, h: band.capH },
          sides: ["inside"] as Side[],
        },
      ],
      true,
    );
    outline = {
      box: outlineBox,
      label: p.hidden ? null : { id: "best-label", kind: "best-label", ...p.box, text, fontPx },
    };
  } else if (outlineBox) {
    outline = { box: outlineBox, label: null };
  }

  const boxes: LayoutBox[] = [
    ...staticBoxes,
    ...heightLabels,
    ...indexLabels,
    ...(dimension ? [dimension.label] : []),
    ...(caption ? [caption] : []),
    ...(levelTick?.label ? [levelTick.label] : []),
    ...(outline?.label ? [outline.label] : []),
  ];
  const overlays: LayoutBox[] = [
    ...(water ? [water] : []),
    ...(ghost ? [ghost] : []),
    ...(levelLine ? [levelLine] : []),
    ...(levelTick ? [levelTick.tick] : []),
    ...(outline ? [outline.box] : []),
    ...(dimension ? [dimension.line] : []),
    ...(arrow ? [arrow.box] : []),
    now.fill,
    ...(bestRow?.fill ? [bestRow.fill] : []),
    ...(bestRow?.tick ? [bestRow.tick] : []),
  ];

  return {
    size,
    canvas: { width: VW, height: VH },
    scale,
    fontPx,
    unit,
    groundY,
    ground: { x1: plotX, x2: plotX + plotW, y: groundY },
    plot: { x: plotX, y: groundY - plotH, w: plotW, h: plotH },
    walls,
    heightLabels,
    indexLabels,
    water,
    ghost,
    levelLine,
    levelTick,
    outline,
    dimension,
    arrow,
    caption,
    tags,
    gauge: { rows, now, best: bestRow, chip },
    boxes,
    overlays,
  };
}
