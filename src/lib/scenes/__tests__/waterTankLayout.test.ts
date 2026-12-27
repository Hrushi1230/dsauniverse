import { describe, expect, it } from "vitest";
import type { CellState, WaterTankScene } from "@/engine/types";
import {
  DROP_CAPTION,
  EQUAL_CAPTION,
  FONT_FLOOR,
  MONO_ADVANCE,
  layoutWaterTank,
  type WaterTankLayout,
} from "@/lib/scenes/waterTankLayout";
import { textFits } from "@/lib/scenes/fit";
import { containerWithMostWaterModule } from "@/engine/algorithms/containerWithMostWater";
import { overlapArea, type Box } from "@/lib/scenes/rect";

/** Deterministic pseudo-random numbers (no Math.random, so a failure reproduces). */
function rng(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
}

const WIDTHS = [290, 320, 360, 390, 480, 640, 820, 924, 1024, 1280, 1440, 1900, 2560];
const HEIGHTS = [300, 360, 480, 640, 900];
/** Laptop-height canvases (1280x720 now leaves about 279 px; 220 is the floor we design for): only where the gauge fits on one row. */
const SHORT_HEIGHTS = [220, 250, 279];
const sizesFor = (width: number): number[] =>
  width >= 640 ? [...SHORT_HEIGHTS, ...HEIGHTS] : HEIGHTS;
const EPS = 1e-6;

type Stage = WaterTankScene["stage"];

/** A frame like the engine's: pointers nested inside the best container, water or not. */
function makeFrame(heights: number[], next: () => number): WaterTankScene {
  const n = heights.length;
  const lo = Math.floor(next() * (n - 1));
  const hi = lo + 1 + Math.floor(next() * (n - 1 - lo));
  const stages: Stage[] = ["setup", "measure", "record", "move", "done"];
  let stage = stages[Math.floor(next() * stages.length)]!;
  // a move step needs a wider pair to have come from
  const fromLeft = lo >= 1 && (hi > n - 2 || next() < 0.5);
  const fromRight = !fromLeft && hi <= n - 2;
  if (stage === "move" && !fromLeft && !fromRight) stage = "measure";
  const bl = Math.floor(next() * (lo + 1));
  const br = hi + Math.floor(next() * (n - hi));
  const bestLevel = Math.min(heights[bl]!, heights[br]!);
  const hasBest = stage !== "setup" && next() < 0.85;
  const best = hasBest ? { left: bl, right: br, area: bestLevel * (br - bl) } : null;
  const pair =
    stage === "done" && best ? { left: best.left, right: best.right } : { left: lo, right: hi };
  const measured = stage === "measure" || stage === "record" || stage === "done";
  const level = measured ? Math.min(heights[pair.left]!, heights[pair.right]!) : null;
  const states: Record<number, CellState> = {};
  for (let i = 0; i < n; i += 1) states[i] = i < lo || i > hi ? "excluded" : "idle";
  const done = stage === "done" && best !== null;
  let drop: WaterTankScene["drop"] = null;
  if (stage === "move") {
    const g = fromLeft ? { left: lo - 1, right: hi } : { left: lo, right: hi + 1 };
    drop = {
      wall: fromLeft ? lo - 1 : hi + 1,
      to: fromLeft ? lo : hi,
      ghost: { ...g, level: Math.min(heights[g.left]!, heights[g.right]!) },
    };
  }
  return {
    kind: "scene",
    scene: "water-tank",
    stage,
    heights,
    pair,
    level: done || measured ? level : null,
    best,
    verdict: stage === "record" ? (next() < 0.5 ? "new-best" : "kept") : null,
    pointers: done
      ? [
          { name: "best", index: pair.left },
          { name: "best", index: pair.right },
        ]
      : [
          { name: "L", index: lo },
          { name: "R", index: hi },
        ],
    drop,
    states,
  };
}

function makeHeights(n: number, next: () => number, mode: number): number[] {
  switch (mode % 5) {
    case 0:
      return Array.from({ length: n }, () => 1 + Math.floor(next() * 30));
    case 1:
      return Array.from({ length: n }, (_, i) => (i % 2 === 0 ? 30 : 1)); // extremes
    case 2:
      return Array.from({ length: n }, () => 17); // equal
    case 3:
      return Array.from({ length: n }, (_, i) => 1 + Math.floor((i * 29) / Math.max(1, n - 1)));
    default:
      return Array.from({ length: n }, (_, i) =>
        i === Math.floor(n / 2) ? 30 : 1 + Math.floor(next() * 4),
      );
  }
}

const TEXT_KINDS = new Set([
  "height-label",
  "index-label",
  "width-label",
  "level-label",
  "best-label",
  "caption",
  "tag",
  "gauge-text",
  "gauge-chip",
]);
const inside = (outer: Box, b: Box): boolean =>
  b.x >= outer.x - EPS &&
  b.y >= outer.y - EPS &&
  b.x + b.w <= outer.x + outer.w + EPS &&
  b.y + b.h <= outer.y + outer.h + EPS;
const touch = (a: Box, b: Box): boolean => overlapArea(a, b) > EPS;
const wallIndex = (id: string): number => Number(id.slice(5));

/** Everything wrong with one layout, as readable strings (empty = clean). */
function problems(frame: WaterTankScene, size: { width: number; height: number }): string[] {
  const out: string[] = [];
  const L = layoutWaterTank(frame, size);
  const where = `${size.width}x${size.height} n=${frame.heights.length} ${frame.stage}`;
  const canvas: Box = { x: 0, y: 0, w: L.canvas.width, h: L.canvas.height };
  const pair = frame.pair!;

  // 1. nothing that must stay apart shares area
  for (let i = 0; i < L.boxes.length; i += 1) {
    for (let j = i + 1; j < L.boxes.length; j += 1) {
      if (touch(L.boxes[i]!, L.boxes[j]!))
        out.push(`${where}: ${L.boxes[i]!.id} overlaps ${L.boxes[j]!.id}`);
    }
  }
  // 2. overlays may sit over submerged walls, never over text (but a wall's height may sit on the tint of water or ghost)
  for (const o of L.overlays) {
    for (const b of L.boxes) {
      if (!touch(o, b)) continue;
      // the dashed outline is a stroke with no fill: only its three edges can touch text
      // (a pointer wall's height or the level may cross it as a last resort: both have a halo)
      if (o.kind === "outline" && TEXT_KINDS.has(b.kind)) {
        if (b.kind === "height-label" || b.kind === "level-label") continue;
        const edges: Box[] = [
          { x: o.x, y: o.y - 1, w: o.w, h: 2 },
          { x: o.x - 1, y: o.y, w: 2, h: o.h },
          { x: o.x + o.w - 1, y: o.y, w: 2, h: o.h },
        ];
        if (edges.some((e) => touch(e, b))) out.push(`${where}: outline stroke touches ${b.id}`);
        continue;
      }
      const span = o.kind === "ghost" ? frame.drop!.ghost : pair;
      const inner =
        b.kind === "wall" && wallIndex(b.id) > span.left && wallIndex(b.id) < span.right;
      const ok =
        ((o.kind === "water" || o.kind === "ghost") &&
          (inner || b.kind === "height-label" || b.kind === "level-label")) ||
        (o.kind === "level-line" && inner) ||
        // a label centred on its own tick breaks the tick, like a dimension line's number
        (o.kind === "level-tick" && b.kind === "level-label") ||
        (o.kind === "outline" && b.kind === "wall") ||
        (o.kind === "arrow" && b.kind === "wall") ||
        (o.kind === "dimension" && (b.kind === "tag" || b.kind === "tag-caret")) ||
        (o.kind === "gauge-fill" &&
          b.kind === "gauge-track" &&
          b.id === o.id.replace("fill", "track")) ||
        (o.kind === "gauge-tick" && b.kind === "gauge-track" && b.id === "gauge-now-track");
      if (!ok) out.push(`${where}: overlay ${o.id} covers ${b.id}`);
    }
  }
  // gauge fills live inside their own track
  for (const row of [L.gauge.now, L.gauge.best]) {
    if (row && row.track && row.fill && !inside(row.track, row.fill))
      out.push(`${where}: ${row.fill.id} escapes its track`);
  }
  // 3. everything is on the canvas
  for (const b of [...L.boxes, ...L.overlays]) {
    if (!inside(canvas, b)) out.push(`${where}: ${b.id} leaves the canvas`);
  }
  // 4. text is readable after scaling
  for (const b of L.boxes) {
    if (b.fontPx !== undefined && !textFits(b.fontPx, L.scale, FONT_FLOOR)) {
      out.push(`${where}: ${b.id} text is ${(b.fontPx * L.scale).toFixed(1)} px`);
    }
  }
  // 5. walls are proportional to their value, and stand on the ground
  for (const w of L.walls) {
    if (Math.abs(w.h - w.height * L.unit) > 1e-6)
      out.push(`${where}: ${w.id} height is not proportional`);
    if (Math.abs(w.y + w.h - L.groundY) > 1e-6)
      out.push(`${where}: ${w.id} does not stand on the ground`);
  }
  // 6. heights sit above their wall (never inside it), indexes under the ground, pair walls always named
  for (const h of L.heightLabels) {
    const w = L.walls[h.wall]!;
    if (h.text !== String(w.height)) out.push(`${where}: height label of wall ${h.wall} is wrong`);
    if (h.y + h.h > w.y + EPS) out.push(`${where}: height label of wall ${h.wall} is not above it`);
    if (Math.abs(h.x + h.w / 2 - w.cx) > h.w + 2)
      out.push(`${where}: height label of wall ${h.wall} strayed from its column`);
  }
  for (const i of frame.pointers.map((p) => p.index)) {
    if (!L.heightLabels.some((h) => h.wall === i)) out.push(`${where}: wall ${i} has no height`);
    if (!L.indexLabels.some((x) => x.wall === i && x.pointed))
      out.push(`${where}: pointer wall ${i} has no bold position`);
  }
  for (const x of L.indexLabels) {
    if (x.text !== String(x.wall)) out.push(`${where}: index label of wall ${x.wall} is wrong`);
    if (x.y < L.groundY) out.push(`${where}: index label of wall ${x.wall} is above the ground`);
  }
  // pointer tags carry names only, so a position can never be read as a height
  for (const t of L.tags) {
    if (/\d/.test(t.text)) out.push(`${where}: tag ${t.id} contains a number`);
  }
  // 7. the width is drawn: a dimension line from pointer to pointer and its label
  if (!L.dimension) out.push(`${where}: no dimension line`);
  else {
    const colL = L.walls[pair.left]!.cx;
    const colR = L.walls[pair.right]!.cx;
    if (
      Math.abs(L.dimension.line.x - colL) > EPS ||
      Math.abs(L.dimension.line.w - (colR - colL)) > EPS
    )
      out.push(`${where}: dimension line does not span the pair`);
    if (L.dimension.label.text !== `width ${pair.right - pair.left}`)
      out.push(`${where}: width label says ${L.dimension.label.text}`);
    if (L.dimension.label.y < L.dimension.line.y) out.push(`${where}: width label above its line`);
  }
  // 8. the level is drawn when there is water: a tick up from the ground, label above the water
  if (frame.level !== null && frame.pair) {
    if (!L.water || !L.levelTick) out.push(`${where}: water without a level tick`);
    else {
      if (Math.abs(L.levelTick.tick.h - frame.level * L.unit) > 1e-6)
        out.push(`${where}: level tick is not as tall as the level`);
      if (Math.abs(L.levelTick.tick.y - L.water.y) > 1e-6)
        out.push(`${where}: level tick does not reach the water line`);
      const lab = L.levelTick.label;
      if (lab) {
        if (lab.text !== `level ${frame.level}` && lab.text !== `lvl ${frame.level}`)
          out.push(`${where}: level label says ${lab.text}`);
        // above the water line, or wholly under it (in the water beside the tick), never across it
        if (lab.y + lab.h > L.water.y + EPS && lab.y < L.water.y - EPS)
          out.push(`${where}: level label straddles the water line`);
      }
    }
  } else if (L.levelTick || L.water) out.push(`${where}: water drawn with no level`);
  // 9. the move step: ghost of the container just measured, arrow from the dropped wall inward
  if (frame.drop) {
    const d = frame.drop;
    // the sentence names the dropped wall's height ("L's wall (height 22) is shorter..."): draw it
    if (!L.heightLabels.some((h) => h.wall === d.wall))
      out.push(`${where}: dropped wall ${d.wall} has no height label`);
    if (!L.ghost || !L.arrow) out.push(`${where}: move frame without ghost or arrow`);
    else {
      if (Math.abs(L.ghost.h - d.ghost.level * L.unit) > 1e-6)
        out.push(`${where}: ghost height wrong`);
      const gl = L.walls[d.ghost.left]!;
      const gr = L.walls[d.ghost.right]!;
      if (Math.abs(L.ghost.x - (gl.x + gl.w)) > EPS || Math.abs(L.ghost.x + L.ghost.w - gr.x) > EPS)
        out.push(`${where}: ghost does not span the old pair`);
      const inward = Math.sign(L.walls[d.to]!.cx - L.walls[d.wall]!.cx);
      const towardsPair = Math.sign(
        (L.walls[pair.left]!.cx + L.walls[pair.right]!.cx) / 2 - L.walls[d.wall]!.cx,
      );
      if (Math.sign(L.arrow.x2 - L.arrow.x1) !== inward || inward !== towardsPair)
        out.push(`${where}: arrow does not point inward`);
      if (
        Math.abs(L.arrow.x1 - L.walls[d.wall]!.cx) > EPS ||
        Math.abs(L.arrow.x2 - L.walls[d.to]!.cx) > EPS
      )
        out.push(`${where}: arrow does not run from the dropped wall to the new one`);
      if (!L.caption || L.caption.text !== DROP_CAPTION)
        out.push(`${where}: move frame lacks its caption`);
    }
  } else if (L.ghost || L.arrow) out.push(`${where}: ghost or arrow on a frame that is not a move`);
  // 10. equal pair: one caption, always shown
  const equalNow =
    (frame.stage === "measure" || frame.stage === "record") &&
    frame.heights[pair.left] === frame.heights[pair.right];
  if (equalNow && (!L.caption || L.caption.text !== EQUAL_CAPTION))
    out.push(`${where}: equal pair without its caption`);
  if (!equalNow && !frame.drop && L.caption) out.push(`${where}: caption with nothing to say`);
  // 11. the dashed best container has its own label, when it has room
  if (L.outline?.label && !L.outline.label.text!.endsWith(String(frame.best!.area)))
    out.push(`${where}: best label says ${L.outline.label.text}`);
  // 12. the gauge text starts at the same x on every input
  if (L.gauge.now.text.x !== 8) out.push(`${where}: gauge text starts at ${L.gauge.now.text.x}`);
  return out;
}

describe("waterTankLayout property sweep", () => {
  it("never overlaps, never leaves the canvas, never drops below 12 px (all sizes, n = 2..16)", () => {
    const next = rng(2024);
    let layouts = 0;
    const failures: string[] = [];
    for (let n = 2; n <= 16; n += 1) {
      for (let mode = 0; mode < 5; mode += 1) {
        const heights = makeHeights(n, next, mode);
        for (const width of WIDTHS) {
          for (const height of sizesFor(width)) {
            for (let k = 0; k < 6; k += 1) {
              const frame = makeFrame(heights, next);
              {
                const found = problems(frame, { width, height });
                if (found.length && !failures.length) found.push(`frame: ${JSON.stringify(frame)}`);
                failures.push(...found);
              }
              layouts += 1;
            }
          }
        }
      }
    }
    expect(failures.slice(0, 6)).toEqual([]);
    expect(layouts).toBeGreaterThan(20_000);
  }, 240_000);

  it("is clean on REAL engine frames too, including every step of the presets and short canvases", () => {
    const next = rng(77);
    const sizes: Array<{ width: number; height: number }> = [
      ...WIDTHS.flatMap((width) => sizesFor(width).map((height) => ({ width, height }))),
      { width: 1280, height: 280 },
      { width: 924, height: 220 },
      { width: 1024, height: 260 },
      { width: 1063, height: 311 },
      { width: 1281, height: 289 },
    ];
    const arrays: number[][] = [
      [15, 5, 14],
      [6, 6, 6, 6, 6],
      [2, 3, 4, 30, 5, 3, 2],
    ];
    for (const p of containerWithMostWaterModule.presets) {
      arrays.push(p.values["heights"]!.split(",").map(Number));
    }
    // presets and hand-picked walls meet every size; random walls rotate through the sizes, a
    // quarter per step, so each size still sees thousands of frames in a quarter of the time
    const everySize = arrays.length;
    for (let t = 0; t < 80; t += 1) {
      const n = 2 + Math.floor(next() * 15);
      arrays.push(Array.from({ length: n }, () => 1 + Math.floor(next() * 30)));
    }
    const failures: string[] = [];
    let layouts = 0;
    let turn = 0;
    for (const [a, heights] of arrays.entries()) {
      const validated = containerWithMostWaterModule.validate({ heights: heights.join(", ") });
      if (!validated.ok) throw new Error(validated.error);
      const run = containerWithMostWaterModule.run(validated.parsed);
      for (const step of run.steps) {
        turn += 1;
        for (const [k, size] of sizes.entries()) {
          if (a >= everySize && (k + turn) % 4 !== 0) continue;
          const found = problems(step.frame as WaterTankScene, size);
          if (found.length && !failures.length) found.push(`frame: ${JSON.stringify(step.frame)}`);
          failures.push(...found);
          layouts += 1;
        }
      }
    }
    expect(failures.slice(0, 6)).toEqual([]);
    expect(layouts).toBeGreaterThan(50_000);
  }, 400_000);

  it("always labels the water level on real engine frames at the app's real canvas sizes", () => {
    // canvas sizes measured in the browser for 1280x720, 1366x768, 1024x768, 1440x900,
    // 390x844, 820x1180 and 2560x1440
    const sizes = [
      { width: 924, height: 279 },
      { width: 1010, height: 327 },
      { width: 668, height: 327 },
      { width: 1084, height: 410 },
      { width: 290, height: 320 },
      { width: 704, height: 368 },
      { width: 2204, height: 950 },
    ];
    const next = rng(91);
    const arrays: number[][] = containerWithMostWaterModule.presets.map((p) =>
      p.values["heights"]!.split(",").map(Number),
    );
    for (let t = 0; t < 120; t += 1) {
      const n = 2 + Math.floor(next() * 15);
      arrays.push(Array.from({ length: n }, () => 1 + Math.floor(next() * 30)));
    }
    const missing: string[] = [];
    let withWater = 0;
    let tooNarrow = 0;
    for (const heights of arrays) {
      const validated = containerWithMostWaterModule.validate({ heights: heights.join(", ") });
      if (!validated.ok) throw new Error(validated.error);
      for (const step of containerWithMostWaterModule.run(validated.parsed).steps) {
        const frame = step.frame as WaterTankScene;
        for (const size of sizes) {
          const l = layoutWaterTank(frame, size);
          if (!l.water) continue;
          withWater += 1;
          if (l.levelTick?.label) continue;
          // the only excuse: even "lvl N" is wider than the gap between two walls, so no spot
          // above or in the water can hold it (the gauge formula still says "level N")
          const fontPx = l.fontPx;
          const gap = l.walls[1]!.x - (l.walls[0]!.x + l.walls[0]!.w);
          if (Math.ceil(`lvl ${frame.level}`.length * fontPx * MONO_ADVANCE) > gap) {
            tooNarrow += 1;
            continue;
          }
          missing.push(`${size.width}x${size.height} [${heights.join(",")}] ${frame.stage}`);
        }
      }
    }
    expect(withWater).toBeGreaterThan(5_000);
    expect(tooNarrow).toBeLessThan(withWater * 0.5);
    expect(missing.slice(0, 6)).toEqual([]);
  }, 120_000);

  it("puts the level label in the water, not across the dashed outline, when the water can hold it", () => {
    // hand-checked: above the water the dashed best outline is in the way, but the water is deep
    // and the gap between two walls is just wider than the text
    const cases: Array<{
      heights: string;
      pair: [number, number];
      size: { width: number; height: number };
    }> = [
      {
        heights: "19, 27, 26, 18, 18, 25, 7, 23, 6, 19, 13",
        pair: [1, 4],
        size: { width: 1084, height: 410 },
      },
      {
        heights: "21, 4, 2, 2, 21, 25, 20, 9, 25",
        pair: [7, 8],
        size: { width: 704, height: 368 },
      },
    ];
    for (const c of cases) {
      const v = containerWithMostWaterModule.validate({ heights: c.heights });
      if (!v.ok) throw new Error(v.error);
      const frame = containerWithMostWaterModule
        .run(v.parsed)
        .steps.map((s) => s.frame as WaterTankScene)
        .find(
          (f) => f.stage === "measure" && f.pair?.left === c.pair[0] && f.pair?.right === c.pair[1],
        )!;
      const l = layoutWaterTank(frame, c.size);
      const lab = l.levelTick?.label;
      expect(lab, c.heights).toBeTruthy();
      expect(lab!.y, c.heights).toBeGreaterThanOrEqual(l.water!.y);
      expect(lab!.y + lab!.h, c.heights).toBeLessThanOrEqual(l.water!.y + l.water!.h);
      // the tick runs under the label (the renderer breaks it there)
      const cx = l.levelTick!.tick.x + 1;
      expect(cx > lab!.x && cx < lab!.x + lab!.w, c.heights).toBe(true);
    }
  });

  it("keeps the picture still between frames: same walls, ground, plot, gauge for one input", () => {
    const next = rng(5);
    for (let t = 0; t < 40; t += 1) {
      const n = 2 + Math.floor(next() * 15);
      const heights = makeHeights(n, next, t);
      const size = { width: WIDTHS[t % WIDTHS.length]!, height: HEIGHTS[t % HEIGHTS.length]! };
      const a = layoutWaterTank(makeFrame(heights, next), size);
      for (let k = 0; k < 8; k += 1) {
        const b = layoutWaterTank(makeFrame(heights, next), size);
        expect(b.walls.map((w) => [w.x, w.y, w.w, w.h])).toEqual(
          a.walls.map((w) => [w.x, w.y, w.w, w.h]),
        );
        expect(b.groundY).toBe(a.groundY);
        expect(b.plot).toEqual(a.plot);
        expect(b.gauge.rows).toBe(a.gauge.rows);
        expect(b.gauge.now.track).toEqual(a.gauge.now.track);
        expect(b.unit).toBe(a.unit);
      }
    }
  });

  it("anchors the gauge text at the same x for every input (a two-wall preset must not start at 390)", () => {
    for (const width of [924, 1440, 2560]) {
      const xs = new Set<number>();
      for (const n of [2, 3, 9, 16]) {
        const heights = Array.from({ length: n }, (_, i) => 1 + ((i * 7) % 30));
        xs.add(
          layoutWaterTank(makeFrame(heights, rng(n)), { width, height: 400 }).gauge.now.text.x,
        );
      }
      expect([...xs]).toEqual([8]);
    }
  });

  it("does not scale text down: text-size floor holds at every size >= 290 px wide", () => {
    for (const width of WIDTHS) {
      for (const height of HEIGHTS) {
        const l = layoutWaterTank(makeFrame(makeHeights(16, rng(1), 0), rng(2)), { width, height });
        expect(l.scale).toBe(1);
        expect(l.fontPx).toBeGreaterThanOrEqual(FONT_FLOOR);
      }
    }
  });

  it("asks for a bigger virtual canvas instead of shrinking text on a canvas that is too small", () => {
    const frame = makeFrame(makeHeights(16, rng(3), 0), rng(4));
    const l = layoutWaterTank(frame, { width: 200, height: 220 });
    expect(l.scale).toBeLessThan(1);
    expect(l.canvas.width).toBeGreaterThan(200);
    expect(
      problems(frame, { width: 200, height: 220 }).filter((p) => p.includes("overlaps")),
    ).toEqual([]);
  });

  it("on thin walls (phone, 16 walls) labels the pair and every second wall, never two neighbours, and the badge is wider than the wall", () => {
    const heights = [7, 1, 22, 9, 3, 14, 6, 28, 2, 11, 18, 4, 25, 8, 13, 5];
    for (let lo = 0; lo < 15; lo += 1) {
      const hi = Math.min(15, lo + 3);
      const level = Math.min(heights[lo]!, heights[hi]!);
      const frame: WaterTankScene = {
        kind: "scene",
        scene: "water-tank",
        stage: "measure",
        heights,
        pair: { left: lo, right: hi },
        level,
        best: null,
        verdict: null,
        pointers: [
          { name: "L", index: lo },
          { name: "R", index: hi },
        ],
        drop: null,
        states: {},
      };
      const l = layoutWaterTank(frame, { width: 290, height: 340 });
      const walls = l.heightLabels.map((h) => h.wall);
      expect(walls).toContain(lo);
      expect(walls).toContain(hi);
      expect(walls.length).toBeLessThan(16); // thinned
      for (const h of l.heightLabels) {
        for (const g of l.heightLabels) {
          if (h !== g && Math.abs(h.x + h.w / 2 - (g.x + g.w / 2)) < 14)
            throw new Error(`labels ${h.wall} and ${g.wall} nearly touch (lo ${lo})`);
        }
      }
      const chip = l.heightLabels.find((h) => h.chip === "shorter")!;
      expect(chip).toBeDefined();
      expect(chip.w).toBeGreaterThan(l.walls[chip.wall]!.w * 2); // larger than a thin wall
      expect(problems(frame, { width: 290, height: 340 })).toEqual([]);
    }
  });

  it("never drops the equal caption, even at 290 px", () => {
    const heights = Array.from({ length: 16 }, () => 9);
    for (const width of [290, 390, 820, 1440]) {
      const frame: WaterTankScene = {
        kind: "scene",
        scene: "water-tank",
        stage: "measure",
        heights,
        pair: { left: 0, right: 15 },
        level: 9,
        best: null,
        verdict: null,
        pointers: [
          { name: "L", index: 0 },
          { name: "R", index: 15 },
        ],
        drop: null,
        states: {},
      };
      const l = layoutWaterTank(frame, { width, height: 340 });
      expect(l.caption?.text).toBe(EQUAL_CAPTION);
      expect(l.heightLabels.filter((h) => h.chip === "equal")).toHaveLength(2);
    }
  });

  it("shows the level label and the best label on most roomy frames, so those rules are not vacuous", () => {
    const next = rng(77);
    let water = 0;
    let levelLabels = 0;
    let outlines = 0;
    let bestLabels = 0;
    for (let t = 0; t < 600; t += 1) {
      // ordinary random walls: the adversarial shapes (30,1,30,1...) legitimately leave no room
      const heights = makeHeights(5 + Math.floor(next() * 11), next, 0);
      const frame = makeFrame(heights, next);
      const l = layoutWaterTank(frame, { width: 1280, height: 300 });
      if (l.levelTick) {
        water += 1;
        if (l.levelTick.label) levelLabels += 1;
      }
      if (l.outline) {
        outlines += 1;
        if (l.outline.label) bestLabels += 1;
      }
    }
    expect(water).toBeGreaterThan(200);
    expect(levelLabels).toBeGreaterThan(water * 0.6);
    expect(outlines).toBeGreaterThan(200);
    expect(bestLabels).toBeGreaterThan(outlines * 0.5);
  });

  it("reports the textbook picture sanely (a hand-checked case)", () => {
    const frame: WaterTankScene = {
      kind: "scene",
      scene: "water-tank",
      stage: "measure",
      heights: [1, 8, 6, 2, 5, 4, 8, 3, 7],
      pair: { left: 0, right: 8 },
      level: 1,
      best: null,
      verdict: null,
      pointers: [
        { name: "L", index: 0 },
        { name: "R", index: 8 },
      ],
      drop: null,
      states: {},
    };
    const l: WaterTankLayout = layoutWaterTank(frame, { width: 1280, height: 480 });
    expect(l.walls).toHaveLength(9);
    expect(l.water).not.toBeNull();
    // the water reaches exactly the shorter wall's top
    expect(l.water!.y).toBeCloseTo(l.walls[0]!.y, 6);
    expect(l.heightLabels.filter((h) => h.chip === "shorter").map((h) => h.wall)).toEqual([0]);
    expect(l.gauge.now.text.text).toBe("width 8 × level 1 = 8");
    expect(l.tags.map((t) => t.text)).toEqual(["L", "R"]);
    expect(l.dimension?.label.text).toBe("width 8");
    expect(l.levelTick?.label?.text).toBe("level 1");
    expect(problems(frame, { width: 1280, height: 480 })).toEqual([]);
  });
});
