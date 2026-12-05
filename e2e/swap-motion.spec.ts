import { expect, test, type Page } from "@playwright/test";
import { getModule } from "../src/engine/registry";
import type { AlgorithmModule, ArrayFrame } from "../src/engine/types";

/**
 * Phase 3 acceptance (docs/animation-language.md section 8):
 * - Swap: each swapped cell is seen at several intermediate positions.
 * - Reduced motion on (OS setting or the in-app toggle): positions jump.
 *
 * Positions are sampled on every animation frame from the same DOM elements
 * before and after the step, so a cell that is unmounted and remounted (the old
 * behaviour) shows up as a stale element that never moves.
 */

const CANVAS = 'svg[role="img"]';
const NEXT = 'button[aria-label="Next step (→)"]';

function firstPresetRun(mod: AlgorithmModule) {
  const parsed = mod.validate(mod.presets[0]!.values);
  if (!parsed.ok) throw new Error(`preset 0 rejected: ${parsed.error}`);
  return mod.run(parsed.parsed);
}

const run = firstPresetRun(getModule("bubble-sort")!);
const total = run.steps.length;
/** First step after which the array's values change order (the swap itself). */
const swapAt = run.steps.findIndex((s, i) => {
  const next = run.steps[i + 1];
  if (!next || s.frame.kind !== "array" || next.frame.kind !== "array") return false;
  return (s.frame as ArrayFrame).values.join() !== (next.frame as ArrayFrame).values.join();
});

interface Track {
  xs: number[];
  ys: number[];
}

async function sampleSwap(page: Page): Promise<Track[]> {
  await page.goto("/algorithms/bubble-sort");
  await expect(page.locator(CANVAS).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(`step 1 / ${total}`)).toBeVisible();

  // Keyboard handlers attach after hydration; retry until a press lands.
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("ArrowRight");
    if (await page.getByText(`step 2 / ${total}`).isVisible()) break;
    await page.waitForTimeout(300);
  }
  for (let i = 1; i < swapAt; i++) await page.keyboard.press("ArrowRight");
  await expect(page.getByText(`step ${swapAt + 1} / ${total}`)).toBeVisible();
  await page.waitForTimeout(600); // let the previous step settle

  await page.evaluate((canvas) => {
    const svg = document.querySelector(canvas)!;
    const cells = [...svg.querySelectorAll('rect[rx="8"]')] as SVGRectElement[];
    const tracks = cells.map(() => ({ xs: [] as number[], ys: [] as number[] }));
    (window as unknown as { __tracks: typeof tracks }).__tracks = tracks;
    const start = performance.now();
    const tick = () => {
      cells.forEach((c, i) => {
        // Relative to the canvas, so a page-level shift is not mistaken for motion.
        const r = c.getBoundingClientRect();
        const o = svg.getBoundingClientRect();
        tracks[i]!.xs.push(Math.round((r.left - o.left) * 10) / 10);
        tracks[i]!.ys.push(Math.round((r.top - o.top) * 10) / 10);
      });
      if (performance.now() - start < 1000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, CANVAS);
  await page.locator(NEXT).click();
  await page.waitForTimeout(1200);
  await expect(page.getByText(`step ${swapAt + 2} / ${total}`)).toBeVisible();
  return page.evaluate(() => (window as unknown as { __tracks: Track[] }).__tracks);
}

/** Positions strictly between the first and last sample. */
function intermediates(values: number[]): number {
  const first = values[0]!;
  const last = values[values.length - 1]!;
  const lo = Math.min(first, last) + 0.5;
  const hi = Math.max(first, last) - 0.5;
  return new Set(values.filter((v) => v > lo && v < hi)).size;
}

const moved = (t: Track) => Math.abs(t.xs[0]! - t.xs[t.xs.length - 1]!) > 1;

test("swap: both cells travel through intermediate positions and arc past each other", async ({
  page,
}) => {
  expect(swapAt, "bubble-sort preset has a swap").toBeGreaterThan(0);
  const tracks = await sampleSwap(page);
  const movers = tracks.filter(moved);
  expect(movers, "exactly the two swapped cells change slot").toHaveLength(2);
  for (const t of movers) {
    expect(intermediates(t.xs), "intermediate x positions").toBeGreaterThanOrEqual(4);
  }
  // One goes over, one goes under.
  const lifts = movers.map((t) => {
    const base = t.ys[0]!;
    const up = Math.min(...t.ys) - base;
    const down = Math.max(...t.ys) - base;
    return Math.abs(up) > Math.abs(down) ? up : down;
  });
  expect(Math.sign(lifts[0]!) * Math.sign(lifts[1]!), "arcs go opposite ways").toBe(-1);
  for (const l of lifts) expect(Math.abs(l)).toBeGreaterThan(5);
});

test("reduced motion (OS setting): the swap is a jump", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const tracks = await sampleSwap(page);
  const movers = tracks.filter(moved);
  expect(movers).toHaveLength(2);
  for (const t of movers) {
    expect(intermediates(t.xs), "no intermediate x positions").toBe(0);
    expect(new Set(t.ys).size, "no arc").toBe(1);
  }
});

test("reduced motion (in-app toggle): the swap is a jump", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    localStorage.setItem(
      "algora-prefs",
      JSON.stringify({ state: { reducedMotion: true }, version: 2 }),
    );
  });
  const tracks = await sampleSwap(page);
  const movers = tracks.filter(moved);
  expect(movers).toHaveLength(2);
  for (const t of movers) {
    expect(intermediates(t.xs), "no intermediate x positions").toBe(0);
    expect(new Set(t.ys).size, "no arc").toBe(1);
  }
});

/**
 * Step 2 acceptance: the movement ends inside the step's budget at every speed,
 * and anything other than a single step jumps instead of sliding.
 */
async function openAtSwap(page: Page, speedKey: string) {
  await page.goto("/algorithms/bubble-sort");
  await expect(page.locator(CANVAS).first()).toBeVisible({ timeout: 30_000 });
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("ArrowRight");
    if (await page.getByText(`step 2 / ${total}`).isVisible()) break;
    await page.waitForTimeout(300);
  }
  await page.keyboard.press(speedKey);
  for (let i = 1; i < swapAt; i++) await page.keyboard.press("ArrowRight");
  await expect(page.getByText(`step ${swapAt + 1} / ${total}`)).toBeVisible();
  await page.waitForTimeout(700);
}

/** ms from the action until the last cell stopped moving, plus how many cells moved. */
async function timeAction(page: Page, act: () => Promise<void>) {
  await page.evaluate((canvas) => {
    const svg = document.querySelector(canvas)!;
    const cells = [...svg.querySelectorAll('rect[rx="8"]')] as SVGRectElement[];
    const w = window as unknown as { __log: { t: number; xs: number[] }[] };
    w.__log = [];
    const t0 = performance.now();
    const tick = () => {
      const o = svg.getBoundingClientRect();
      w.__log.push({
        t: performance.now() - t0,
        xs: cells.map((c) => Math.round((c.getBoundingClientRect().left - o.left) * 10) / 10),
      });
      if (performance.now() - t0 < 1500) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, CANVAS);
  await act();
  await page.waitForTimeout(1700);
  return page.evaluate(() => {
    const log = (window as unknown as { __log: { t: number; xs: number[] }[] }).__log;
    const final = log[log.length - 1]!.xs;
    let lastMoving = 0;
    let firstMoving = -1;
    const distinct = final.map(() => new Set<number>());
    for (const f of log) {
      f.xs.forEach((x, i) => distinct[i]!.add(x));
      if (f.xs.some((x, i) => Math.abs(x - log[0]!.xs[i]!) > 0.5)) {
        if (firstMoving < 0) firstMoving = f.t;
      }
      if (f.xs.some((x, i) => Math.abs(x - final[i]!) > 0.5)) lastMoving = f.t;
    }
    return {
      startMs: firstMoving,
      endMs: lastMoving,
      maxIntermediate: Math.max(...distinct.map((d) => d.size)),
    };
  });
}

for (const [key, speed, budget] of [
  ["3", 1, 400],
  ["5", 2, 315],
  ["6", 4, 158],
] as const) {
  test(`timing: at ${speed}x the movement ends inside ${budget} ms`, async ({ page }) => {
    await openAtSwap(page, key);
    const r = await timeAction(page, () => page.locator(NEXT).click());
    expect(r.maxIntermediate, "it still travels").toBeGreaterThanOrEqual(3);
    // Allow one frame of sampling and scheduling slack on top of the budget.
    expect(r.endMs - r.startMs).toBeLessThanOrEqual(budget + 60);
  });
}

test("scrub: jumping several steps is instant, not a slide", async ({ page }) => {
  await openAtSwap(page, "3");
  const r = await timeAction(page, () => page.keyboard.press("End"));
  expect(r.maxIntermediate, "positions between start and end").toBeLessThanOrEqual(2);
});

/** Step 3: tree values travel between nodes; edges draw in. */
test("heap sort: a swapped value travels between its two nodes", async ({ page }) => {
  const mod = getModule("heap-sort")!;
  const run = firstPresetRun(mod);
  const labels = (i: number) =>
    run.steps[i]!.frame.kind === "tree"
      ? run.steps[i]!.frame.nodes.map((n) => String(n.label)).join()
      : "";
  const at = run.steps.findIndex((_, i) => i + 1 < run.steps.length && labels(i) !== labels(i + 1));
  expect(at).toBeGreaterThan(0);
  const n = run.steps.length;

  await page.goto("/algorithms/heap-sort");
  await expect(page.locator(CANVAS).first()).toBeVisible({ timeout: 30_000 });
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("ArrowRight");
    if (await page.getByText(`step 2 / ${n}`).isVisible()) break;
    await page.waitForTimeout(300);
  }
  for (let i = 1; i < at; i++) await page.keyboard.press("ArrowRight");
  await expect(page.getByText(`step ${at + 1} / ${n}`)).toBeVisible();
  await page.waitForTimeout(700);

  await page.evaluate((canvas) => {
    const svg = document.querySelector(canvas)!;
    // value tokens are the <text> elements that are not badges: font-size 4*k, no "#"
    const toks = [...svg.querySelectorAll("text")].filter((t) => !t.textContent!.startsWith("#"));
    const w = window as unknown as { __t: { id: string; xs: number[]; ys: number[] }[] };
    w.__t = toks.map((t) => ({ id: t.textContent!, xs: [], ys: [] }));
    const t0 = performance.now();
    const tick = () => {
      const o = svg.getBoundingClientRect();
      toks.forEach((t, i) => {
        const r = t.getBoundingClientRect();
        w.__t[i]!.xs.push(Math.round((r.left - o.left) * 10) / 10);
        w.__t[i]!.ys.push(Math.round((r.top - o.top) * 10) / 10);
      });
      if (performance.now() - t0 < 1000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, CANVAS);
  await page.locator(NEXT).click();
  await page.waitForTimeout(1200);
  const tracks = await page.evaluate(() => (window as unknown as { __t: Track[] }).__t);
  const movers = tracks.filter(
    (t) =>
      Math.abs(t.xs[0]! - t.xs[t.xs.length - 1]!) > 1 ||
      Math.abs(t.ys[0]! - t.ys[t.ys.length - 1]!) > 1,
  );
  expect(movers.length, "two values trade places").toBe(2);
  for (const t of movers) {
    expect(new Set(t.xs.concat(t.ys)).size, "intermediate positions").toBeGreaterThanOrEqual(6);
  }
});

test("bfs: an edge draws in along its length", async ({ page }) => {
  await page.goto("/algorithms/bfs");
  await expect(page.locator(CANVAS).first()).toBeVisible({ timeout: 30_000 });
  const total = Number(
    (await page.getByText(/step 1 \/ \d+/).textContent())!.match(/\/ (\d+)/)![1],
  );
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("ArrowRight");
    if (await page.getByText(`step 2 / ${total}`).isVisible()) break;
    await page.waitForTimeout(300);
  }
  const lengthOf = () =>
    page.evaluate(() => {
      const lines = [...document.querySelectorAll('svg[role="img"] line')].filter(
        (l) => l.getAttribute("pathLength") === "1",
      );
      return lines.map((l) => Number((l.getAttribute("stroke-dasharray") ?? "1 1").split(" ")[0]));
    });
  // Step forward until some overlay is partway, sampling right after each press.
  const seen = new Set<number>();
  for (let step = 0; step < total - 1 && seen.size < 3; step++) {
    await page.keyboard.press("ArrowRight");
    for (let s = 0; s < 14; s++) {
      for (const v of await lengthOf()) if (v > 0.05 && v < 0.95) seen.add(Math.round(v * 20));
      await page.waitForTimeout(25);
    }
  }
  expect(seen.size, "edge overlays seen partway drawn").toBeGreaterThanOrEqual(3);
});
