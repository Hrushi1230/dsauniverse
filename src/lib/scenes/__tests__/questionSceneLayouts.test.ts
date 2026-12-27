import { describe, expect, it } from "vitest";
import { resolveModule } from "@/engine/registry";
import type {
  BucketsScene,
  ChainScene,
  CountRowsScene,
  ForestScene,
  QueueLoopScene,
  DpGridScene,
  RainBasinScene,
  BarSwapScene,
  ColumnsScene,
  PickBarsScene,
  BinsScene,
  CardsScene,
  HalvingScene,
  RingScene,
  DpRowScene,
  GroupsScene,
  StairsScene,
  LedgerScene,
  StripScene,
  ThermoScene,
  TileRowScene,
  TowersScene,
  TreeStageScene,
} from "@/engine/types";
import { layoutBuckets } from "@/lib/scenes/bucketsLayout";
import { layoutCountRows } from "@/lib/scenes/countRowsLayout";
import { layoutForest } from "@/lib/scenes/forestLayout";
import { layoutQueueLoop } from "@/lib/scenes/queueLoopLayout";
import { layoutBins } from "@/lib/scenes/binsLayout";
import type { BoardDrawing } from "@/lib/scenes/board";
import { layoutBarSwap } from "@/lib/scenes/barSwapLayout";
import { layoutColumns } from "@/lib/scenes/columnsLayout";
import { layoutPickBars } from "@/lib/scenes/pickBarsLayout";
import { layoutCards } from "@/lib/scenes/cardsLayout";
import { layoutHalving } from "@/lib/scenes/halvingLayout";
import { layoutRing, lineHits } from "@/lib/scenes/ringLayout";
import { layoutDpRow } from "@/lib/scenes/dpRowLayout";
import { layoutGroups } from "@/lib/scenes/groupsLayout";
import { layoutStairs } from "@/lib/scenes/stairsLayout";
import { layoutLedger } from "@/lib/scenes/ledgerLayout";
import { layoutThermo } from "@/lib/scenes/thermoLayout";
import { layoutTileRow } from "@/lib/scenes/tileRowLayout";
import { layoutTowers } from "@/lib/scenes/towersLayout";
import { layoutChain } from "@/lib/scenes/chainLayout";
import { layoutDpGrid } from "@/lib/scenes/dpGridLayout";
import { layoutRainBasin } from "@/lib/scenes/rainBasinLayout";
import { contains, overlapArea, type Box } from "@/lib/scenes/rect";
import { layoutStrip } from "@/lib/scenes/stripLayout";
import { layoutTreeStage } from "@/lib/scenes/treeStageLayout";
import { FONT_FLOOR, textWidth } from "@/lib/scenes/text";

/** Canvases measured in the browser at the review viewports, plus the narrowest phone. */
const SIZES = [
  [627, 290],
  [682, 305],
  [466, 260],
  [728, 337],
  [728, 364],
  [324, 320],
  [722, 377],
  [1434, 904],
  [290, 320],
  [390, 320],
  [560, 280],
  [1084, 640],
].map(([width, height]) => ({ width: width!, height: height! }));

const DEEP = "-99,-98,null,-97,null,-96,null,-95";
const WIDE_8 = "-91,-92,-93,-94,-95,-96,-97,-98";
const WIDE_9 = `${WIDE_8},-99`;
const DEEP_9 = "-91,-92,-93,-94,-95,-96,-97,-98,null,null,null,null,null,null,null,-99";
const TREES = [DEEP, WIDE_9, DEEP_9, "1,null,2,null,3,null,4,null,5"].map((root) => ({ root }));
const SHORT_TREES = [DEEP, WIDE_8, "1,null,2,null,3,null,4,null,5"].map((root) => ({ root }));
const ROOTED = "-20,-60,60,-80,-40,40,80,-90,null,null,null,null,null,null,99";

/** Fixed awkward networks, then random ones: labels must find room however arrows cross. */
const RINGS: Array<Record<string, string>> = [
  { n: "6", k: "1", times: "1-2:99,2-3:99,3-4:99,4-5:99,5-6:99,6-1:99,1-4:99,2-5:99" },
  { n: "6", k: "1", times: "1-4:99,2-5:99,3-6:99,4-1:99,5-2:99,6-3:99,1-3:99,4-6:99" },
  { n: "4", k: "1", times: "1-2:10,2-1:11,3-4:12,4-3:13,1-3:14,3-1:15,2-4:16,4-2:17" },
  { n: "3", k: "1", times: "1-2:10,2-1:11,2-3:12,3-2:13,1-3:14,3-1:15" },
  { n: "1", k: "1", times: "" },
];
for (let seed = 7, k = 0; k < 40; k += 1) {
  const next = (m: number): number => (seed = (seed * 48271) % 2147483647) % m;
  const n = 2 + next(5);
  const arrows = new Map<string, number>();
  for (let e = 0; e < 8; e += 1) {
    const u = next(n);
    arrows.set(`${u + 1}-${((u + 1 + next(n - 1)) % n) + 1}`, next(100));
  }
  RINGS.push({
    n: String(n),
    k: String(1 + next(n)),
    times: [...arrows].map(([a, w]) => `${a}:${w}`).join(),
  });
}

/** Widest and fullest inputs each question accepts, beside its presets. */
const EXTREMES: Record<string, Array<Record<string, string>>> = {
  "longest-substring-without-repeating-characters": [
    { s: "abcdefghijkl" },
    { s: "aaaaaaaaaaaa" },
    { s: "a b c a b c " },
    { s: "abcdefghijka" },
  ],
  "two-sum": [
    { numbers: "-99,-98,-97,-96,-95,-94,-93,-92,-91,-90", target: "-189" },
    { numbers: "-99,-50,-49,-20,10,11,12,13,98,99", target: "-1" },
    { numbers: "1,1,1,1,1,1,1,1,1,1", target: "2" },
  ],
  "valid-palindrome": [
    { s: "abcdefghhgfedcba" },
    { s: "abcdefghXgfedcba" },
    { s: "a,,,,,,,,,,,,,a" },
  ],
  "valid-parentheses": [
    { s: "((((((" + "))))))" },
    { s: "((((((((((((" },
    { s: "()()()()()()" },
    { s: "((((((]" },
  ],
  "trapping-rain-water": [
    { height: "12,0,12,0,12,0,12,0,12,0,12,0" },
    { height: "12,0,0,0,0,0,0,0,0,0,0,12" },
    { height: "0" },
    { height: "0,0,0" },
    { height: "0,1,0,2,1,0,12,11,10,1,2,1" },
  ],
  "reverse-linked-list": [{ head: "-99,-98,-97,-96,-95,-94" }],
  "middle-of-linked-list": [{ head: "-99,-98,-97,-96,-95,-94,-93" }],
  "merge-two-sorted-lists": [
    { list1: "-99,-98,-97,-96,-95,-94,-93", list2: "" },
    { list1: "-99,-97,-95,-93", list2: "-98,-96,-94" },
  ],
  "linked-list-cycle": [0, 3, 5, 6].map((pos) => ({
    head: "-99,-98,-97,-96,-95,-94,-93",
    pos: String(pos),
  })),
  "remove-nth-node-from-end": [1, 3, 6].map((n) => ({
    head: "-99,-98,-97,-96,-95,-94",
    n: String(n),
  })),
  "binary-tree-level-order": SHORT_TREES,
  "maximum-depth-of-binary-tree": TREES,
  "invert-binary-tree": TREES,
  "lowest-common-ancestor-bst": [
    { root: ROOTED, p: "-90", q: "-40" },
    { root: ROOTED, p: "80", q: "99" },
    { root: "-99,null,-98,null,-97,null,-96,null,-95", p: "-96", q: "-95" },
  ],
  "validate-binary-search-tree": [...TREES, { root: ROOTED }, { root: "5,5,5" }],
  "diameter-of-binary-tree": TREES,
  "binary-tree-right-side-view": SHORT_TREES,
  "unique-paths": [
    { m: "7", n: "7" },
    { m: "7", n: "1" },
    { m: "1", n: "7" },
  ],
  "longest-common-subsequence": [
    { text1: "abcdef", text2: "abcdefgh" },
    { text1: "abcdef", text2: "z" },
    { text1: "a", text2: "hgfedcba" },
  ],
  "edit-distance": [
    { word1: "abcdef", word2: "stuvwxyz" },
    { word1: "abcdef", word2: "" },
    { word1: "", word2: "" },
  ],
  "move-zeroes": [
    { nums: "-91,-92,-93,-94,-95,-96,-97,-98,-99,0" },
    { nums: "0,-92,0,-94,0,-96,0,-98,0,-99" },
    { nums: "5" },
  ],
  "remove-duplicates-from-sorted-array": [
    { nums: "-99,-99,-98,-97,-96,-95,-94,-93,-92,-91" },
    { nums: "7" },
  ],
  "sort-colors": [
    { nums: "2,2,2,2,2,1,1,0,0,0" },
    { nums: "2,1,2,1,2,0,1,0,2,0" },
    { nums: "0,0,0,0,0,0,0,0,0,0" },
    { nums: "2" },
  ],
  "three-sum": [
    // as many different triples as eight values allow
    { nums: "-4,-3,-2,-1,0,1,3,5" },
    { nums: "-20,-19,-10,-9,10,10,19,20" },
    { nums: "-3,-2,-1,0,1,2,3,4" },
    { nums: "-20,-18,-16,0,2,16,18,20" },
  ],
  "min-stack": [
    { ops: "push -99,push -98,push -97,push -96,push -95,getMin,top,getMin" },
    { ops: "push -99,pop,push -99,pop,push -99,getMin,getMin,getMin" },
    { ops: "push 1" },
  ],
  "implement-queue-using-stacks": [
    { ops: "push -99,push -98,push -97,push -96,push -95,peek,empty,pop" },
    { ops: "push -99,push -98,push -97,push -96,push -95,pop,push -94,peek" },
    { ops: "empty" },
  ],
  "evaluate-reverse-polish-notation": [
    { tokens: "-200 -199 -198 -197 -196 + + + +" },
    { tokens: "-100 99 * -1 / 2 - 4 -" },
    { tokens: "-200" },
  ],
  "daily-temperatures": [
    { temperatures: "100,99,98,97,96,95,94,100" },
    { temperatures: "100,99,98,97,96,95,94,93" },
    { temperatures: "1,2,3,4,5,6,7,100" },
    { temperatures: "50" },
  ],
  "two-sum-hash-map": [
    { nums: "-99,-98,-97,-96,-95,-94,-93", target: "-187" },
    { nums: "-99,-98,-97,-96,-95,-94,-93", target: "198" },
    { nums: "5,5", target: "-198" },
  ],
  "binary-search-classic": [
    { nums: "88,89,90,91,92,93,94,95,96,97,98,99", target: "-99" },
    { nums: "-9,-8,-7,-6,-5,-4,-3,-2,-1,0,1,2", target: "999" },
    { nums: "1,2,3,4,5,6,7,8", target: "8" },
    { nums: "1,2", target: "3" },
  ],
  "linear-search-find-target": [
    { nums: "-90,-91,-92,-93,-94,-95,-96,-97,-98,-99", target: "-89" },
    { nums: "-90,-91,-92,-93,-94,-95,-96,-97,-98,-99", target: "-99" },
    { nums: "1", target: "2" },
  ],
  "bubble-sort-steps": [
    { nums: "999,888,777,666,555,444,333" },
    { nums: "-93,-94,-95,-96,-97,-98,-99" },
    { nums: "5,5,5,5,5,5,5" },
    { nums: "7" },
    { nums: "2,1" },
  ],
  "selection-sort-k-passes": [
    { nums: "999,888,777,666,555,444,333", k: "7" },
    { nums: "-93,-94,-95,-96,-97,-98,-99", k: "1" },
    { nums: "5,5,5,5,5,5,5", k: "6" },
    { nums: "-99,999,999,999,999,999,-99", k: "2" },
    { nums: "7", k: "1" },
  ],
  "count-smaller-numbers": [
    { nums: "9,9,9,9,9,9,9,9" },
    { nums: "0,0,0,0,0,0,0,0" },
    { nums: "9,8,7,6,5,4,3,2" },
    { nums: "0" },
  ],
  "build-min-heap": [
    { nums: "-93,-94,-95,-96,-97,-98,-99" },
    { nums: "93,94,95,96,97,98,99" },
    { nums: "-5,-5" },
  ],
  "insertion-sort-list": [
    { nums: "999,888,777,666,555,444,333,222" },
    { nums: "-92,-93,-94,-95,-96,-97,-98,-99" },
    { nums: "7" },
  ],
  "course-schedule": [
    { n: "6", pairs: "1-0,2-1,3-2,4-3,5-4,0-5" },
    { n: "6", pairs: "5-0,5-1,5-2,5-3,5-4" },
    { n: "6", pairs: "0-1,1-0,2-3,3-2,4-5,5-4,5-0,0-5,3-5" },
    { n: "6", pairs: "3-0,4-0,5-1,4-1,5-2,0-4,1-5,0-3,2-5" },
    { n: "5", pairs: "0-1,1-2,2-3,3-4,4-0,0-2,2-4,4-1,1-3" },
    { n: "3", pairs: "0-1,1-2,2-0,1-0,2-1,0-2" },
    { n: "1", pairs: "" },
  ],
  "network-delay-time": RINGS,
  "climbing-stairs": [{ n: "10" }, { n: "2" }, { n: "7" }],
  "house-robber": [
    { nums: "200,200,200,200,200,200,200,200" },
    { nums: "0,0,0,0,0,0,0,0" },
    { nums: "200,1,1,200" },
  ],
  "coin-change": [
    { coins: "1,2,3,4", amount: "12" },
    { coins: "96,97,98,99", amount: "12" },
    { coins: "1", amount: "12" },
    { coins: "12,11,10,9", amount: "12" },
  ],
  "longest-increasing-subsequence": [
    { nums: "100,200,300,400,500,600,700,999" },
    { nums: "-92,-93,-94,-95,-96,-97,-98,-99" },
    { nums: "5,5,5,5,5,5,5,5" },
    { nums: "-99,999,-98,998,-97,997,-96,996" },
  ],
  "number-of-connected-components": [
    { n: "8", edges: "0-1,1-2,2-3,3-4,4-5,5-6,6-7,7-0" },
    { n: "8", edges: "0-7,1-6,2-5,3-4,0-1,2-3,0-2,7-3" },
    { n: "8", edges: "" },
    { n: "8", edges: "7-6,6-5,7-5,4-3,3-2,2-1,1-0,4-7" },
    { n: "7", edges: "0-3,3-6,6-2,2-5,5-1,1-4,4-0" },
    { n: "1", edges: "" },
    { n: "2", edges: "1-0,0-1" },
  ],
  "group-anagrams": [
    { strs: "mmmmm,wwwww,abcde,fghij,klmno,pqrst" },
    { strs: "abcde,bcdea,cdeab,deabc,eabcd,edcba" },
    { strs: 'abcde,edcba,fghij,jihgf,"",a' },
    { strs: '""' },
  ],
  "counting-sort": [
    { values: "7,7,7,7,7,7,7,7" },
    { values: "7,6,5,4,3,2,1,0" },
    { values: "0,0,7,7,0,0,7,7" },
    { values: "0" },
  ],
  "two-pointers": [{ values: "-90,-91,-92,-93,-94,-95,-96,-97,-98,-99" }, { values: "-7,-8,-9" }],
  "stack-basics": [
    { ops: "push -99,push -98,push -97,push -96,push -95,peek,pop,peek" },
    { ops: "push -99" },
  ],
  "queue-basics": [
    { ops: "enqueue -99,enqueue -98,enqueue -97,enqueue -96,dequeue,enqueue -95,dequeue,front" },
    { ops: "enqueue 1,dequeue,enqueue 2,dequeue,enqueue 3,dequeue,enqueue 4,dequeue" },
  ],
  "linked-list-reversal": [{ head: "-99,-98,-97,-96,-95,-94" }],
  "bst-insert": [
    { values: "-10,-50,30,-80,-20,20,70,-99" },
    { values: "-99,-98,-97,-96,-95" },
    { values: "50,-50,-40,-45,-42,50,60,-50" },
  ],
  "bst-traversals": ["in-order", "pre-order", "post-order"].flatMap((order) => [
    { values: "-10,-50,30,-80,-20,20,70,-99", order },
    { values: "-99,-98,-97,-96,-95", order },
  ]),
  "level-order": SHORT_TREES,
  "heap-insert": [
    { heap: "-98,-97,-96,-95,-94,-93,-92", x: "-99" },
    { heap: "-98,-97,-96,-95", x: "99" },
    { heap: "1", x: "0" },
  ],
  "hash-table-chaining": [
    { ops: "add 996,add 990,add 984,add 978,find 972,find 978,add 996,find 999", size: "6" },
    { ops: "add 999,add 996,add 993,add 990,add 1,add 2,find 987,find 0", size: "3" },
    { ops: "find 999", size: "6" },
  ],
  "union-find": [
    { n: "8", ops: "0-1,2-3,4-5,6-7,1-3,5-7,3-7,find 7" },
    { n: "8", ops: "7-0,6-7,5-7,4-7,3-7,2-7,1-7,find 1" },
    { n: "8", ops: "0-7,1-6,2-5,3-4,0-6,2-4,7-3,find 4" },
    { n: "8", ops: "find 7" },
    { n: "2", ops: "1-0,0-1" },
  ],
  "dp-1d": [
    { values: "-99,-98,-97,-96,-95,-94,-93,-92" },
    { values: "99,99,99,99,99,99,99,99" },
    { values: "-99,99,-99,99,-99,99,-99,99" },
  ],
  "dp-2d": [
    { grid: "9 9 9 9 9; 9 9 9 9 9; 9 9 9 9 9; 9 9 9 9 9" },
    { grid: "9; 9; 9; 9" },
    { grid: "9 9 9 9 9" },
  ],
};

function framesOf<T>(slug: string): T[][] {
  const mod = resolveModule(slug)!;
  return [...mod.presets.map((p) => p.values), ...EXTREMES[slug]!].map((raw) => {
    const v = mod.validate(raw);
    if (!v.ok) throw new Error(`${slug} ${JSON.stringify(raw)}: ${v.error}`);
    return mod.run(v.parsed).steps.map((s) => s.frame as T);
  });
}

interface Named extends Box {
  round?: boolean;
  id: string;
  text?: string;
}
/** Disjoint, on the canvas, and wide enough for the text. */
function boxProblems(boxes: Named[], fontPx: number, size: { width: number; height: number }) {
  const out: string[] = [];
  const canvas = { x: 0, y: 0, w: size.width, h: size.height };
  boxes.forEach((a, i) => {
    if (!contains(canvas, a)) out.push(`${a.id} leaves the canvas`);
    if (a.text && a.w < textWidth(a.text, fontPx)) out.push(`${a.id} is narrower than "${a.text}"`);
    for (const z of boxes.slice(i + 1)) {
      // two circles meet when their centres are too close, not when their corners cross
      const meet =
        a.round && z.round && Math.abs(a.w - a.h) + Math.abs(z.w - z.h) < 1e-6
          ? Math.hypot(a.x + a.w / 2 - z.x - z.w / 2, a.y + a.h / 2 - z.y - z.h / 2) <
            (a.w + z.w) / 2
          : overlapArea(a, z) > 1e-6;
      if (meet) out.push(`${a.id} overlaps ${z.id}`);
    }
  });
  if (fontPx < FONT_FLOOR) out.push("text too small");
  return out;
}

function sweep<F, L extends { boxes: Named[]; fontPx: number }>(
  slug: string,
  layout: (f: F, size: { width: number; height: number }) => L,
  extra: (f: F, l: L, bad: (what: string) => void, size: { width: number; height: number }) => void,
  /** what must stay put for the whole run */
  still: (l: L) => unknown,
): string[] {
  const failures: string[] = [];
  for (const size of SIZES) {
    framesOf<F>(slug).forEach((frames, r) => {
      const seen = new Set<string>();
      frames.forEach((f, i) => {
        const l = layout(f, size);
        const bad = (what: string): void =>
          void failures.push(`${size.width}x${size.height} run ${r} step ${i + 1}: ${what}`);
        boxProblems(l.boxes, l.fontPx, size).forEach(bad);
        extra(f, l, bad, size);
        seen.add(JSON.stringify(still(l)));
      });
      if (seen.size !== 1) failures.push(`${size.width}x${size.height} run ${r}: drawing moves`);
    });
  }
  return failures;
}

describe("strip layout", () => {
  it.each([
    "longest-substring-without-repeating-characters",
    "two-sum",
    "valid-palindrome",
    "valid-parentheses",
  ])(
    "%s: nothing overlaps, arcs never cross, the strip never moves",
    (slug) => {
      const failures = sweep<StripScene, ReturnType<typeof layoutStrip>>(
        slug,
        layoutStrip,
        (f, l, bad) => {
          const readoutBottom = l.readout[0]!.y + l.readout[0]!.h;
          for (const a of l.arcs) {
            if (a.top < readoutBottom + 6) bad("arc runs into the readout");
            if (a.base > l.cells[0]!.y) bad("arc cuts a cell");
            for (const z of l.arcs) {
              if (a === z) continue;
              const inside = z.from > a.from && z.to < a.to;
              if (inside && z.top < a.top + 2) bad(`arc ${z.key} touches ${a.key}`);
              const crossing = z.from > a.from && z.from < a.to && z.to > a.to;
              if (crossing) bad(`arc ${z.key} crosses ${a.key}`);
            }
          }
          if (l.bridge) {
            if (l.bridge.pill.y < readoutBottom) bad("bridge runs into the readout");
            if (l.bridge.pill.y + l.bridge.pill.h > l.cells[0]!.y) bad("bridge covers a cell");
          }
          for (const p of l.pointers)
            if (Math.abs(p.cx - (l.cells[p.index]!.x + l.cells[p.index]!.w / 2)) > 1e-6)
              bad(`${p.name} is off its cell`);
          for (const c of l.cells)
            if ([...c.text!].length * l.cellFontPx * 0.62 > c.w) bad(`${c.id} text too wide`);
          if (f.lens) {
            const last = l.cells[f.lens.to]!;
            if (l.lens!.x > l.cells[f.lens.from]!.x || l.lens!.x + l.lens!.w < last.x + last.w)
              bad("lens misses a cell");
          }
        },
        (l) => [l.cells.map((c) => [c.x, c.y, c.w, c.h]), l.tray?.slots, l.readout[0]!.y],
      );
      expect(failures.slice(0, 6)).toEqual([]);
    },
    60_000,
  );
});

describe("rain basin layout", () => {
  it("draws the true quantities, overlaps nothing and never moves", () => {
    const failures = sweep<RainBasinScene, ReturnType<typeof layoutRainBasin>>(
      "trapping-rain-water",
      layoutRainBasin,
      (f, l, bad) => {
        l.bars.forEach((b) => {
          if (Math.abs(b.h - f.heights[b.index]! * l.unit) > 1e-6) bad("bar height");
        });
        const drawn = l.water.reduce((s, w) => s + w.h, 0);
        if (Math.abs(drawn - f.total * l.unit) > 1e-6) bad("water drawn is not the total");
        for (const w of l.water) {
          const bar = l.bars[w.index]!;
          if (Math.abs(w.y + w.h - bar.y) > 1e-6) bad("water floats above the ground");
          const walls = [l.leftLine, l.rightLine].flatMap((line) => (line ? [line.y] : []));
          if (walls.length === 2 && w.y < Math.min(...walls) - 1e-6) bad("water above both walls");
        }
        if (l.plot.h < 60) bad(`plot only ${l.plot.h}px tall`);
      },
      (l) => [l.plot, l.bars.map((b) => [b.x, b.y, b.w, b.h]), l.grid],
    );
    expect(failures.slice(0, 6)).toEqual([]);
  }, 60_000);
});

describe("chain layout", () => {
  it.each([
    "reverse-linked-list",
    "middle-of-linked-list",
    "merge-two-sorted-lists",
    "linked-list-cycle",
    "remove-nth-node-from-end",
    "linked-list-reversal",
  ])(
    "%s: nothing overlaps and every arrow has room",
    (slug) => {
      const failures = sweep<ChainScene, ReturnType<typeof layoutChain>>(
        slug,
        layoutChain,
        (f, l, bad) => {
          for (const link of l.links) {
            const a = l.nodes.find((v) => v.nodeId === link.from)!;
            const z = l.nodes.find((v) => v.nodeId === link.to)!;
            if (!link.under) {
              const room = Math.abs(z.x - a.x) - a.w;
              if (room < 9) bad(`arrow ${link.key} has only ${room}px`);
            } else if (!f.under) bad(`arrow ${link.key} runs underneath without room`);
          }
          for (const p of l.pointers) {
            const node = l.nodes.find(
              (v) => v.nodeId === f.pointers.find((q) => q.name === p.name)!.node,
            )!;
            if (Math.abs(p.cx - (node.x + node.w / 2)) > 1e-6) bad(`${p.name} is off its node`);
            if (p.stemTo > node.y || p.y + p.h > node.y) bad(`${p.name} covers its node`);
          }
        },
        (l) => [l.nodes[0]!.w, l.nodes[0]!.h, l.readout[0]!.y, l.labels],
      );
      expect(failures.slice(0, 6)).toEqual([]);
    },
    60_000,
  );
});

/** Shortest distance from a point to a box; zero inside it. */
const gapTo = (x: number, y: number, b: Box): number =>
  Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h));

describe("tree stage layout", () => {
  it.each([
    "binary-tree-level-order",
    "maximum-depth-of-binary-tree",
    "invert-binary-tree",
    "lowest-common-ancestor-bst",
    "validate-binary-search-tree",
    "diameter-of-binary-tree",
    "binary-tree-right-side-view",
    "bst-insert",
    "bst-traversals",
    "level-order",
    "heap-insert",
    "build-min-heap",
  ])(
    "%s: nothing overlaps, edges miss every other node, the stage never moves",
    (slug) => {
      const grows = ["bst-insert", "heap-insert", "build-min-heap"].includes(slug);
      const places = new Map<string, string>();
      const failures = sweep<TreeStageScene, ReturnType<typeof layoutTreeStage>>(
        slug,
        layoutTreeStage,
        (f, l, bad, size) => {
          l.edges.forEach((e, i) => {
            const { from, to } = f.edges[i]!;
            const a = l.nodes.find((n) => n.nodeId === from)!;
            const z = l.nodes.find((n) => n.nodeId === to)!;
            const ends = [e.x - a.x - a.w / 2, e.y - a.y - a.h];
            ends.push(e.x + e.dx - z.x - z.w / 2, e.y + e.dy - z.y);
            if (ends.some((d) => Math.abs(d) > 1e-6)) bad(`edge ${from}>${to} is off its nodes`);
            for (const box of [...l.nodes, ...l.badges]) {
              const own = box.nodeId === from || box.nodeId === to;
              for (let k = 0; k <= 20; k += 1) {
                const gap = gapTo(e.x + (e.dx * k) / 20, e.y + (e.dy * k) / 20, box);
                if (!own && gap < 2) bad(`edge ${from}>${to} touches ${box.id}`);
              }
            }
            if (e.dy < 9) bad(`edge ${from}>${to} is only ${e.dy}px tall`);
          });
          for (const n of l.nodes) {
            if (n.text!.length * Math.max(l.fontPx, Math.min(n.w * 0.3, n.h * 0.44)) * 0.62 > n.w)
              bad(`${n.id} text too wide`);
            for (const s of l.shelves)
              if (n.y + n.h > s.slots[0]!.y - 3) bad(`${n.id} sits on the ${s.label.text} row`);
          }
          if (l.eye) {
            const { x1, x2, y } = l.eye.sight;
            if (f.sees && x2 - x1 < 8) bad("no room for the line of sight");
            for (const n of l.nodes)
              if (f.sees && n.nodeId !== f.sees && gapTo(Math.max(x1, n.x), y, n) < 1 && n.x > x1)
                bad(`${n.id} blocks the eye`);
          }
          if (l.line && l.line.to <= l.line.from) bad("allowed stretch is empty");
          // a node that was added later stands in the place kept for it, and pushes nobody aside
          if (grows)
            f.nodes.forEach((n, i) => {
              const box = l.nodes[i]!;
              const slots = l.shelves[0]!.slots;
              const key = JSON.stringify([
                size,
                slots,
                l.shelves[1]?.slots,
                f.slots,
                f.levels,
                n.slot,
                n.level,
              ]);
              const at = JSON.stringify([box.x, box.y, box.w, box.h].map((v) => v.toFixed(2)));
              if ((places.get(key) ?? at) !== at) bad(`${n.text} pushed a node aside`);
              places.set(key, at);
            });
        },
        (l) => [
          // two lessons add nodes on the way: their places are compared above
          grows ? 0 : l.nodes.map((n) => [n.w, n.h, n.y]),
          l.shelves.map((s) => s.slots),
          l.line && [l.line.y, l.line.ticks.map((t) => t.x)],
          l.ladder,
          l.readout[0]!.y,
          // inverting is the one question whose nodes are meant to travel
          slug === "invert-binary-tree" || grows ? 0 : l.nodes.map((n) => n.x),
        ],
      );
      expect(failures.slice(0, 6)).toEqual([]);
    },
    60_000,
  );
});

describe("table layout", () => {
  it.each(["unique-paths", "longest-common-subsequence", "edit-distance", "dp-2d"])(
    "%s: numbers fit, arrows stay in the gutters, the table never moves",
    (slug) => {
      const failures = sweep<DpGridScene, ReturnType<typeof layoutDpGrid>>(
        slug,
        layoutDpGrid,
        (_, l, bad) => {
          l.costs.forEach(({ corner, rest }, i) => {
            const c = l.cells[i]!;
            if (!contains(c, corner) || !contains(c, rest)) bad(`${corner.id} leaves its cell`);
            if (overlapArea(corner, rest) > 1e-6) bad(`${corner.id} covers the total`);
            if (l.cellFontPx > rest.h) bad(`${c.id} total is taller than its room`);
            if (corner.w < textWidth(corner.text!, l.fontPx)) bad(`${corner.id} too narrow`);
          });
          for (const c of l.cells) {
            if (c.text && c.text.length * l.cellFontPx * 0.62 > c.w) bad(`${c.id} text too wide`);
            if (l.cellFontPx * 1.1 > c.h) bad(`${c.id} text too tall`);
            for (const a of l.arrows) {
              const turn = (a.angle * Math.PI) / 180;
              for (const end of [-0.5, 0, 0.5]) {
                const x = a.x + Math.cos(turn) * a.length * end;
                const y = a.y + Math.sin(turn) * a.length * end;
                if (x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h)
                  bad(`arrow ${a.key} runs into ${c.id}`);
              }
            }
          }
        },
        (l) => [l.cells.map((c) => [c.x, c.y, c.w, c.h]), l.rowHeads.map((h) => h.x), l.cellFontPx],
      );
      expect(failures.slice(0, 6)).toEqual([]);
    },
    60_000,
  );
});

/** Text inside its own tile, in height and in width. */
function tileProblems(d: BoardDrawing, bad: (what: string) => void): void {
  for (const t of d.tiles) {
    if (t.text === "") {
      if (t.h < 4) bad(`${t.id} is only ${t.h}px tall`);
      continue;
    }
    const lines = t.sub === undefined ? 1 : 2;
    const wide = Math.max(t.text.length, t.sub?.length ?? 0) * t.fontPx * 0.62;
    if (wide > t.w) bad(`${t.id} "${t.text}" is ${wide - t.w}px too wide`);
    if (t.fontPx * 1.1 * lines > t.h) bad(`${t.id} text is taller than its ${t.h}px tile`);
    if (t.fontPx < FONT_FLOOR) bad(`${t.id} text too small`);
  }
}
const inSlot = (b: Box, slots: Box[]): boolean =>
  slots.some((s) => Math.abs(s.x - b.x) + Math.abs(s.y - b.y) < 1e-6);

describe("tile row layout", () => {
  it.each([
    "move-zeroes",
    "remove-duplicates-from-sorted-array",
    "sort-colors",
    "three-sum",
    "two-pointers",
  ])(
    "%s: tiles sit in their slots, tags point at them, the row never moves",
    (slug) => {
      const failures = sweep<TileRowScene, ReturnType<typeof layoutTileRow>>(
        slug,
        layoutTileRow,
        (f, l, bad) => {
          tileProblems(l, bad);
          for (const t of l.tiles) if (!inSlot(t, l.slots)) bad(`${t.id} is off its slot`);
          for (const p of f.pointers) {
            const tag = l.tags.find((t) => t.text === p.name)!;
            const s = l.slots[p.index]!;
            if (Math.abs(tag.cx - s.x - s.w / 2) > 1e-6) bad(`${p.name} is off its tile`);
            if (tag.y + tag.h > tag.stemTo || tag.stemTo > s.y) bad(`${p.name} covers the row`);
          }
          (f.zones ?? []).forEach((z, i) => {
            const b = l.bars[i]!;
            const last = l.slots[z.to]!;
            if (Math.abs(b.x - l.slots[z.from]!.x) + Math.abs(b.x + b.w - last.x - last.w) > 1e-6)
              bad(`zone ${z.label} misses its tiles`);
            for (const t of l.boxes) if (overlapArea(b, t) > 0) bad(`zone bar cuts ${t.id}`);
          });
          if (l.link) for (const x of l.link.xs) if (x < 0 || x > 2000) bad("link");
        },
        (l) => l.slots,
      );
      expect(failures.slice(0, 6)).toEqual([]);
    },
    60_000,
  );
});

describe("towers layout", () => {
  it.each([
    "min-stack",
    "implement-queue-using-stacks",
    "evaluate-reverse-polish-notation",
    "stack-basics",
  ])(
    "%s: plates stand in their racks and nothing overlaps",
    (slug) => {
      const failures = sweep<TowersScene, ReturnType<typeof layoutTowers>>(
        slug,
        layoutTowers,
        (f, l, bad) => {
          tileProblems(l, bad);
          l.racks.forEach((r, i) => {
            for (const z of l.racks.slice(i + 1)) if (overlapArea(r, z) > 0) bad("racks overlap");
            for (const t of l.texts) if (overlapArea(r, t) > 0) bad(`rack cuts ${t.id}`);
          });
          if (f.mark && f.plates.length > 0) {
            const top = l.tiles.find((t) => t.id === f.plates[f.plates.length - 1]!.id)!;
            const { box, to } = l.mark!;
            if (Math.abs(box.y + box.h / 2 - top.y - top.h / 2) > 1e-6) bad("mark is off the top");
            if (to < box.x + box.w + 8 || to > l.racks[0]!.x) bad("mark line");
          }
          for (const p of f.plates) {
            const t = l.tiles.find((x) => x.id === p.id)!;
            if (p.tower >= 0 && !contains(l.racks[p.tower]!, t)) bad(`${p.id} leaves its rack`);
            if (p.tower < 0 && !inSlot(t, l.slots)) bad(`${p.id} is off the bench`);
          }
        },
        (l) => [l.racks, l.slots, l.tiles.filter((t) => t.id.startsWith("track")).map((t) => t.x)],
      );
      expect(failures.slice(0, 6)).toEqual([]);
    },
    60_000,
  );
});

describe("thermometer layout", () => {
  it("a warmer day is always drawn taller and nothing overlaps", () => {
    const failures = sweep<ThermoScene, ReturnType<typeof layoutThermo>>(
      "daily-temperatures",
      layoutThermo,
      (f, l, bad) => {
        tileProblems(l, bad);
        l.tubes.forEach((t, i) => {
          if (t.fill <= 0 || t.fill > 1) bad(`fill ${t.fill}`);
          if (t.h < 30) bad(`thermometer only ${t.h}px tall`);
          l.tubes.forEach((z, j) => {
            if (f.temps[i]! > f.temps[j]! !== t.fill > z.fill) bad("height order");
          });
        });
        if (f.measure && l.measure) {
          const mid = (i: number): number => l.tubes[i]!.x + l.tubes[i]!.w / 2;
          const off = l.measure.x1 - mid(f.measure.from) + (l.measure.x2 - mid(f.measure.to));
          if (Math.abs(off) > 1e-6) bad("measure ends off its days");
        } else if (f.measure) bad("no measure");
        for (const t of l.tiles) if (!inSlot(t, l.slots)) bad(`${t.id} is off its slot`);
      },
      (l) => [l.slots, l.tubes.map((t) => [t.x, t.y, t.h, t.fill])],
    );
    expect(failures.slice(0, 6)).toEqual([]);
  }, 60_000);
});

describe("ledger layout", () => {
  it("rows stay on the page and the look-up ends on the right row", () => {
    const failures = sweep<LedgerScene, ReturnType<typeof layoutLedger>>(
      "two-sum-hash-map",
      layoutLedger,
      (f, l, bad) => {
        tileProblems(l, bad);
        for (const t of l.tiles) {
          const row = t.id.startsWith("row-");
          if (row && !contains(l.page, t)) bad(`${t.id} leaves the page`);
          if (!row && overlapArea(l.page, t) > 0) bad(`${t.id} covers the page`);
        }
        for (const t of l.texts)
          if (t.id !== "header" && overlapArea(l.page, t) > 0) bad(`${t.id} covers the page`);
        if (f.need?.hit != null) {
          const r = l.tiles.find((t) => t.id === `row-${f.need!.value}`)!;
          if (Math.abs(l.look!.y2 - r.y - r.h / 2) > 1e-6) bad("line ends on another row");
        }
        if (l.look) {
          const { x1, y1, turn, x2, y2 } = l.look;
          if (turn - x1 < 8 || x2 < turn) bad("no room for the look-up line");
          const parts: Box[] = [
            { x: x1, y: y1 - 1, w: turn - x1, h: 2 },
            { x: turn - 1, y: Math.min(y1, y2), w: 2, h: Math.abs(y2 - y1) },
          ];
          for (const t of l.boxes)
            if (parts.some((p) => overlapArea(p, t) > 0)) bad(`look-up line crosses ${t.id}`);
        }
      },
      (l) => [l.page, l.tiles.filter((t) => t.id.startsWith("num")).map((t) => [t.x, t.y, t.w])],
    );
    expect(failures.slice(0, 6)).toEqual([]);
  }, 60_000);
});

describe("bins layout", () => {
  it("words stay in their bin and nothing overlaps", () => {
    const failures = sweep<BinsScene, ReturnType<typeof layoutBins>>(
      "group-anagrams",
      layoutBins,
      (f, l, bad) => {
        tileProblems(l, bad);
        l.bins.forEach((b, k) => {
          for (const z of l.bins.slice(k + 1)) if (overlapArea(b, z) > 0) bad("bins overlap");
          for (const i of f.bins[k]!.words)
            if (!contains(b, l.tiles.find((t) => t.id === `in-${i}`)!)) bad(`word ${i} fell out`);
        });
        for (const x of f.bench)
          if (!inSlot(l.tiles.find((t) => t.id === x.id)!, l.slots))
            bad(`${x.id} is off the bench`);
      },
      (l) => [l.slots, l.tiles.filter((t) => t.id.startsWith("word")).map((t) => [t.x, t.y])],
    );
    expect(failures.slice(0, 6)).toEqual([]);
  }, 60_000);
});

/** Straight pieces as thin boxes, so a line can be tested against tiles and texts. */
const across = (x1: number, x2: number, y: number): Box => ({
  x: Math.min(x1, x2),
  y: y - 0.5,
  w: Math.abs(x2 - x1),
  h: 1,
});
const upright = (x: number, y1: number, y2: number): Box => ({
  x: x - 0.5,
  y: Math.min(y1, y2),
  w: 1,
  h: Math.abs(y2 - y1),
});

describe("stairs layout", () => {
  it("each step is higher than the last and hops touch nothing on the way", () => {
    const failures = sweep<StairsScene, ReturnType<typeof layoutStairs>>(
      "climbing-stairs",
      layoutStairs,
      (f, l, bad) => {
        tileProblems(l, bad);
        l.blocks.forEach((b, i) => {
          if (i > 0 && l.blocks[i - 1]!.y - b.y < 5) bad(`step ${i} is not a step up`);
          for (const t of l.boxes) if (overlapArea(b, t) > 0) bad(`${t.id} is cut by block ${i}`);
        });
        if (l.hops.length !== f.hops.length) bad("a hop is missing");
        const [near, far] = l.hops;
        if (near && far) {
          if (far.y > near.y - 6) bad("the long hop does not pass over the short one");
          if (far.x2 < near.x2 + 6) bad("the hops land on top of each other");
        }
        for (const h of l.hops) {
          const parts = [
            upright(h.x1, h.y1, h.y),
            across(h.x1, h.x2, h.y),
            upright(h.x2, h.y, h.y2),
          ];
          for (const t of [...l.boxes, ...l.slots])
            if (parts.some((p) => overlapArea(p, t) > 0)) bad("a hop crosses something");
          const land = l.slots[f.current!]!;
          if (h.x2 < land.x || h.x2 > land.x + land.w) bad("a hop misses its step");
          const from = l.slots[h.from]!;
          if (Math.abs(h.x1 - from.x - from.w / 2) > 1e-6) bad("a hop starts beside its step");
        }
      },
      (l) => [l.blocks.map((b) => [b.x, b.y, b.h]), l.slots],
    );
    expect(failures.slice(0, 6)).toEqual([]);
  }, 60_000);
});

describe("best-answer row layout", () => {
  it.each(["house-robber", "coin-change", "longest-increasing-subsequence", "dp-1d"])(
    "%s: columns line up and arrows end where they should",
    (slug) => {
      const failures = sweep<DpRowScene, ReturnType<typeof layoutDpRow>>(
        slug,
        layoutDpRow,
        (f, l, bad) => {
          tileProblems(l, bad);
          const n = f.labels.length;
          const solid = [
            ...l.bars,
            ...l.houses.map((h) => ({ ...h, y: h.y - h.roof, h: h.h + h.roof })),
          ];
          solid.forEach((b, i) => {
            if (Math.abs(b.x - l.slots[i]!.x) > 1e-6) bad(`column ${i} is not over its answer`);
            for (const t of l.boxes)
              if (!t.id.startsWith("money") && overlapArea(b, t) > 0)
                bad(`${t.id} is on column ${i}`);
          });
          l.houses.forEach((h, i) => {
            const money = l.texts.find((t) => t.id === `money-${i}`)!;
            if (!contains(h, money)) bad(`money ${i} is outside its house`);
          });
          l.bars.forEach((a, i) => {
            if (a.h < 4) bad(`bar ${i} is only ${a.h}px tall`);
            l.bars.forEach((z, j) => {
              if (f.inputs[i]! > f.inputs[j]! !== a.h > z.h + 1e-6) bad(`bars ${i} and ${j}`);
            });
          });
          const lines = l.links.map((k) => [
            upright(k.x1, k.y0, k.y),
            across(k.x1, k.x2, k.y),
            upright(k.x2, k.y0, k.y),
          ]);
          l.links.forEach((k, i) => {
            const { from, to } = f.links[i]!;
            const [a, z] = [l.slots[from]!, l.slots[to]!];
            if (k.x1 < a.x || k.x1 > a.x + a.w) bad(`arrow ${k.key} starts off its column`);
            if (k.x2 < z.x || k.x2 > z.x + z.w) bad(`arrow ${k.key} ends off its column`);
            for (const t of l.boxes)
              if (lines[i]!.some((p) => overlapArea(p, t) > 0)) bad(`arrow cuts ${t.id}`);
            lines.slice(i + 1).forEach((other) => {
              if (lines[i]!.some((p) => other.some((q) => overlapArea(p, q) > 0)))
                bad(`arrow ${k.key} touches another`);
            });
          });
          if (f.links.length > 0 && l.links.length !== f.links.length) bad("an arrow is missing");
          if (l.slots.length !== n) bad("columns");
          const coins = l.tiles.filter((t) => t.id.startsWith("coin-"));
          if (coins.length !== (f.piles ?? []).flat().length) bad("a coin is missing");
          if (new Set(coins.map((t) => t.text === "")).size > 1)
            bad("only some coins have numbers");
          for (const t of coins) {
            const [, x, k] = t.id.split("-").map(Number) as [number, number, number];
            if (Math.abs(t.x - l.slots[x]!.x) > 1e-6) bad(`${t.id} is off its amount`);
            const under = coins.find((o) => o.id === `coin-${x}-${k - 1}`);
            if (under && Math.abs(t.y + t.h - under.y) > 3) bad(`${t.id} floats`);
          }
        },
        (l) => [l.slots, l.houses.map((h) => [h.x, h.y, h.w, h.h]), l.bars.map((b) => [b.x, b.h])],
      );
      expect(failures.slice(0, 6)).toEqual([]);
    },
    60_000,
  );
});

describe("groups layout", () => {
  it("nodes stay in their pen, lines miss every other node, node size never changes", () => {
    const failures = sweep<GroupsScene, ReturnType<typeof layoutGroups>>(
      "number-of-connected-components",
      layoutGroups,
      (f, l, bad) => {
        tileProblems(l, bad);
        const node = (v: number): Box => l.tiles.find((t) => t.id === `n-${v}`)!;
        l.pens.forEach((p, k) => {
          for (const z of l.pens.slice(k + 1)) if (overlapArea(p, z) > 0) bad("pens overlap");
          for (const v of f.groups[k]!.members) if (!contains(p, node(v))) bad(`${v} is outside`);
          for (const t of l.boxes)
            if (!contains(p, t) && overlapArea(p, t) > 0) bad(`${t.id} is cut by a pen`);
        });
        for (const e of l.edges) {
          const { a, b } = f.edges.find((x) => x.id === e.id)!;
          const mid = (v: number): [number, number] => [
            node(v).x + node(v).w / 2,
            node(v).y + node(v).h / 2,
          ];
          const off = Math.hypot(e.x - mid(a)[0], e.y - mid(a)[1]);
          const end = Math.hypot(e.x + e.dx - mid(b)[0], e.y + e.dy - mid(b)[1]);
          if (off > 0.02 || end > 0.02) bad(`edge ${a}-${b} is off its nodes`);
          if (e.dx === 0 || e.dy === 0) bad(`edge ${a}-${b} would not be painted`);
          for (let v = 0; v < f.n; v += 1)
            for (let k = 0; k <= 40 && v !== a && v !== b; k += 1) {
              const [x, y] = mid(v);
              const d = Math.hypot(e.x + (e.dx * k) / 40 - x, e.y + (e.dy * k) / 40 - y);
              if (d < node(v).w / 2 + 1.5) {
                bad(`edge ${a}-${b} runs through node ${v}`);
                break;
              }
            }
        }
      },
      (l) => [
        l.tiles.filter((t) => t.id.startsWith("n-")).map((t) => t.w),
        l.tiles.filter((t) => /^(edge|parent)/.test(t.id)).map((t) => [t.x, t.y]),
      ],
    );
    expect(failures.slice(0, 6)).toEqual([]);
  }, 60_000);
});

describe("queue loop layout", () => {
  it("values lie in their places, tags stand over them, and the way round touches nothing", () => {
    const failures = sweep<QueueLoopScene, ReturnType<typeof layoutQueueLoop>>(
      "queue-basics",
      layoutQueueLoop,
      (f, l, bad) => {
        tileProblems(l, bad);
        for (const t of f.tiles) {
          const box = l.tiles.find((x) => x.id === t.id)!;
          if (Math.abs(box.x - l.slots[t.slot]!.x) > 1e-6 || box.y !== l.slots[0]!.y)
            bad(`${t.id} is off its place`);
        }
        for (const [name, at] of [
          ["head", f.head],
          ["tail", f.tail],
        ] as const) {
          const tag = l.tags.find((t) => t.text === name)!;
          const s = l.slots[at]!;
          if (Math.abs(tag.cx - s.x - s.w / 2) > 1e-6) bad(`${name} is off its place`);
          if (tag.y + tag.h > tag.stemTo || tag.stemTo > s.y) bad(`${name} covers the row`);
        }
        const k = l.loop;
        const parts = [
          across(k.from, k.right, k.y),
          upright(k.right, k.y, k.low),
          across(k.left, k.right, k.low),
          upright(k.left, k.y, k.low),
          across(k.left, k.to, k.y),
        ];
        for (const t of [...l.boxes, ...l.slots])
          if (parts.some((p) => overlapArea(p, t) > 0)) bad(`the way round cuts a box`);
        if (k.left < 2 || k.right > 2 * l.slots[0]!.x + 4000) bad("the way round leaves");
      },
      (l) => [l.slots, l.loop],
    );
    expect(failures.slice(0, 6)).toEqual([]);
  }, 60_000);
});

describe("counting rows layout", () => {
  it("lines join the right two boxes and cross nothing", () => {
    const failures = sweep<CountRowsScene, ReturnType<typeof layoutCountRows>>(
      "counting-sort",
      layoutCountRows,
      (f, l, bad) => {
        tileProblems(l, bad);
        const mid = (id: string): number => {
          const t = [...l.tiles, ...l.texts].find((x) => x.id === id)!;
          return t.x + t.w / 2;
        };
        const want = [
          ...(f.read ? [["read", mid(`in-${f.read.from}`), mid(`count-${f.read.to}`)]] : []),
          ...(f.write
            ? [["write", mid(`count-${f.write.from}`), l.slots[f.write.to]!.x + l.slots[0]!.w / 2]]
            : []),
        ];
        if (l.lines.length !== want.length) bad("a line is missing");
        l.lines.forEach((k, i) => {
          if (Math.abs(k.x1 - Number(want[i]![1])) + Math.abs(k.x2 - Number(want[i]![2])) > 1e-6)
            bad(`${k.key} line is off its boxes`);
          if (k.y2 - k.y1 < 9) bad(`${k.key} line has no room`);
          for (const t of [...l.boxes, ...l.slots])
            if (lineHits({ x: k.x1, y: k.y1 }, { x: k.x2, y: k.y2 }, t, 0))
              bad(`${k.key} line runs into a box`);
        });
        if (l.carry) {
          const parts = [
            upright(l.carry.x, l.carry.y, l.carry.y + 7),
            across(l.carry.x, l.carry.x + l.carry.length, l.carry.y + 7),
          ];
          for (const t of [...l.boxes, ...l.slots])
            if (parts.some((p) => overlapArea(p, t) > 0)) bad("the carry cuts a box");
          if (Math.abs(l.carry.x + l.carry.length - mid(`count-${f.carry! + 1}`)) > 1e-6)
            bad("the carry misses its counter");
        }
        for (const o of f.output)
          if (!inSlot(l.tiles.find((t) => t.id === `out-${o.from}`)!, l.slots)) bad("output slot");
      },
      (l) => [l.slots, l.tiles.filter((t) => !t.id.startsWith("out")).map((t) => [t.x, t.y, t.w])],
    );
    expect(failures.slice(0, 6)).toEqual([]);
  }, 60_000);
});

describe("buckets layout", () => {
  it("each chain hangs under its own bucket with room for every arrow", () => {
    const failures = sweep<BucketsScene, ReturnType<typeof layoutBuckets>>(
      "hash-table-chaining",
      layoutBuckets,
      (f, l, bad) => {
        tileProblems(l, bad);
        f.chains.forEach((chain, b) => {
          let above = l.tiles.find((t) => t.id === `bucket-${b}`)!;
          for (const k of chain) {
            const t = l.tiles.find((x) => x.id === k.id)!;
            const link = l.links.find((x) => x.key === `link-${k.id}`)!;
            if (Math.abs(t.x - above.x) > 1e-6) bad(`${k.text} hangs in the wrong bucket`);
            if (link.y2 - link.y1 < 7) bad(`arrow to ${k.text} is too short`);
            if (link.y1 < above.y + above.h || link.y2 > t.y) bad(`arrow to ${k.text} cuts a box`);
            above = t;
          }
        });
      },
      (l) => l.tiles.filter((t) => /^(bucket|track)/.test(t.id)).map((t) => [t.x, t.y, t.w, t.h]),
    );
    expect(failures.slice(0, 6)).toEqual([]);
  }, 60_000);
});

describe("forest layout", () => {
  it("parents stand above their children and no line touches another node", () => {
    const failures = sweep<ForestScene, ReturnType<typeof layoutForest>>(
      "union-find",
      layoutForest,
      (f, l, bad) => {
        tileProblems(l, bad);
        const node = (v: number): Box => l.tiles.find((t) => t.id === `n-${v}`)!;
        if (l.edges.length !== f.parent.filter((p, v) => p !== v).length) bad("a link is missing");
        for (const e of l.edges) {
          const [a, z] = [node(e.child), node(f.parent[e.child]!)];
          const end = [e.x + e.dx - z.x - z.w / 2, e.y + e.dy - z.y - z.h];
          if (Math.abs(end[0]!) > 0.02 || Math.abs(end[1]!) > 1e-6)
            bad(`${e.child} misses its parent`);
          if (Math.abs(e.x - a.x - a.w / 2) + Math.abs(e.y - a.y) > 1e-6)
            bad(`${e.child} is loose`);
          if (e.dy > -9) bad(`link of ${e.child} is only ${-e.dy}px tall`);
          for (const t of l.boxes) {
            if (t.id === `n-${e.child}` || t.id === `n-${f.parent[e.child]}`) continue;
            if (lineHits({ x: e.x, y: e.y }, { x: e.x + e.dx, y: e.y + e.dy }, t, 1))
              bad(`link of ${e.child} touches ${t.id}`);
          }
        }
      },
      (l) => [
        l.tiles.filter((t) => t.id.startsWith("n-")).map((t) => t.w),
        l.tiles.filter((t) => /^(track|parent)/.test(t.id)).map((t) => [t.x, t.y]),
      ],
    );
    expect(failures.slice(0, 6)).toEqual([]);
  }, 60_000);
});

const column = (b: Box, slots: Box[]): number =>
  slots.findIndex((s) => Math.abs(s.x - b.x) + Math.abs(s.w - b.w) < 1e-6);

describe("layouts of the six that used to play their parent", () => {
  it("binary search: a number keeps its column and every look is below the last", () => {
    const failures = sweep<HalvingScene, ReturnType<typeof layoutHalving>>(
      "binary-search-classic",
      layoutHalving,
      (f, l, bad) => {
        tileProblems(l, bad);
        const at = new Map(l.tiles.map((t) => [t.id, t]));
        f.rows.forEach((r, k) =>
          r.cells.forEach((_, j) => {
            const t = at.get(`cell-${k}-${r.lo + j}`);
            const head = l.texts.find((x) => x.id === `index-${r.lo + j}`)!;
            if (!t) return bad(`cell ${k}/${j} is missing`);
            if (Math.abs(t.x + t.w / 2 - head.x - head.w / 2) > 9) bad(`${t.id} left its column`);
            const up = at.get(`cell-${k - 1}-${r.lo + j}`);
            if (up && (up.x !== t.x || t.y < up.y + up.h + 4)) bad(`${t.id} is not under its past`);
          }),
        );
      },
      (l) => [
        l.texts.filter((t) => t.id.startsWith("index")).map((t) => [t.x, t.y]),
        l.tiles[0]!.y,
      ],
    );
    expect(failures.slice(0, 6).map((f) => f.slice(0, 200))).toEqual([]);
  }, 60_000);

  it.each(["linear-search-find-target", "insertion-sort-list"])(
    "%s: cards lie on their places, the held one floats above",
    (slug) => {
      const failures = sweep<CardsScene, ReturnType<typeof layoutCards>>(
        slug,
        layoutCards,
        (f, l, bad) => {
          tileProblems(l, bad);
          f.cards.forEach((c, i) => {
            const t = l.tiles[i]!;
            const s = l.slots[c.slot]!;
            if (column(t, l.slots) !== c.slot) bad(`${c.id} is off its place`);
            if (c.held ? t.y + t.h > s.y - 8 : t.y !== s.y) bad(`${c.id} is at the wrong height`);
          });
        },
        (l) => l.slots,
      );
      expect(failures.slice(0, 6)).toEqual([]);
    },
    60_000,
  );

  it("bubble sort: a taller bar is a larger number, and all stand on one line", () => {
    const failures = sweep<BarSwapScene, ReturnType<typeof layoutBarSwap>>(
      "bubble-sort-steps",
      layoutBarSwap,
      (f, l, bad) => {
        tileProblems(l, bad);
        const bars = f.bars.map((b) => ({ ...b, box: l.tiles.find((t) => t.id === b.id)! }));
        for (const a of bars) {
          const foot = bars[0]!.box.y + bars[0]!.box.h;
          if (Math.abs(a.box.y + a.box.h - foot) > 1e-6) bad(`${a.id} does not stand`);
          for (const z of bars) {
            if (a.value > z.value !== a.box.h > z.box.h + 1e-6) bad(`${a.id} and ${z.id}`);
            if (a.slot < z.slot && a.box.x + a.box.w > z.box.x) bad(`${a.id} is not before`);
          }
        }
      },
      (l) => [l.slots, l.texts.filter((t) => t.id.startsWith("index")).map((t) => t.x)],
    );
    expect(failures.slice(0, 6)).toEqual([]);
  }, 60_000);

  it("selection sort passes: the tag stands on the smallest bar", () => {
    const failures = sweep<PickBarsScene, ReturnType<typeof layoutPickBars>>(
      "selection-sort-k-passes",
      layoutPickBars,
      (f, l, bad) => {
        tileProblems(l, bad);
        const bars = f.bars.map((b) => ({ ...b, box: l.tiles.find((t) => t.id === b.id)! }));
        const foot = bars[0]!.box.y + bars[0]!.box.h;
        for (const a of bars) {
          if (Math.abs(a.box.y + a.box.h - foot) > 1e-6) bad(`${a.id} does not stand`);
          for (const z of bars) {
            if (a.value > z.value !== a.box.h > z.box.h + 1e-6) bad(`${a.id} and ${z.id}`);
            if (a.slot < z.slot && a.box.x + a.box.w > z.box.x) bad(`${a.id} is not before`);
          }
        }
        if ((f.smallest === null) !== (l.tags.length === 0)) bad("tag");
        for (const tag of l.tags) {
          const { box } = bars.find((b) => b.slot === f.smallest)!;
          if (Math.abs(tag.cx - box.x - box.w / 2) > 1e-6 || tag.stemTo !== box.y)
            bad("the tag misses its bar");
          if (tag.stemTo - tag.y - tag.h < 8) bad("the stem is too short to see");
          if (tag.cx < tag.x || tag.cx > tag.x + tag.w) bad("the stem leaves its tag");
        }
        f.picks.forEach((v, i) => {
          const t = l.tiles.find((x) => x.id === `pick-${i}`);
          if ((v === null) !== (t === undefined)) bad(`pick ${i}`);
          if (t && !inSlot(t, l.slots)) bad(`pick ${i} is off its place`);
        });
      },
      (l) => [l.slots, l.texts.filter((t) => t.id.startsWith("index")).map((t) => [t.x, t.y])],
    );
    expect(failures.slice(0, 6)).toEqual([]);
  }, 60_000);

  it("columns: blocks pile up on the ground over their own value", () => {
    const failures = sweep<ColumnsScene, ReturnType<typeof layoutColumns>>(
      "count-smaller-numbers",
      layoutColumns,
      (f, l, bad) => {
        tileProblems(l, bad);
        for (const b of f.blocks) {
          const t = l.tiles.find((x) => x.id === `block-${b.from}`)!;
          const name = l.texts.find((x) => x.id === `value-${b.column}`)!;
          if (Math.abs(t.x + t.w / 2 - name.x - name.w / 2) > 1) bad(`block ${b.from} is aside`);
          if (t.h < 8) bad(`block ${b.from} is only ${t.h}px tall`);
          const under = f.blocks.find((x) => x.column === b.column && x.level === b.level - 1);
          const floor = under ? l.tiles.find((x) => x.id === `block-${under.from}`)!.y : l.ground.y;
          const gap = floor - t.y - t.h;
          if (gap < 0 || gap > 3.01) bad(`block ${b.from} floats ${gap}px`);
          if (t.x < l.ground.x1 || t.x + t.w > l.ground.x2) bad("ground too short");
        }
        f.input.forEach((_, i) => {
          const [top, low] = ["num", "answer"].map((k) =>
            l.tiles.find((t) => t.id === `${k}-${i}`),
          );
          if (low && Math.abs(top!.x - low.x) > 1e-6) bad(`answer ${i} is not under its number`);
          if (low && !inSlot(low, l.slots)) bad(`answer ${i} is off its place`);
        });
      },
      (l) => [
        l.slots,
        l.ground,
        l.tiles.filter((t) => t.id.startsWith("num")).map((t) => [t.x, t.y]),
      ],
    );
    expect(failures.slice(0, 6)).toEqual([]);
  }, 60_000);

  it.each(["course-schedule", "network-delay-time"])(
    "%s: arrows touch only their own two nodes, and numbers sit clear on their own arrow",
    (slug) => {
      const failures = sweep<RingScene, ReturnType<typeof layoutRing>>(
        slug,
        layoutRing,
        (f, l, bad) => {
          tileProblems(l, bad);
          const node = (v: number): Box => l.tiles.find((t) => t.id === `node-${v}`)!;
          l.edges.forEach((e, i) => {
            const [p, q] = [
              { x: e.x1, y: e.y1 },
              { x: e.x2, y: e.y2 },
            ];
            if (Math.hypot(q.x - p.x, q.y - p.y) < 14) bad(`${e.key} is too short to see`);
            for (const v of f.nodes) {
              const own = v.id === e.from || v.id === e.to;
              if (lineHits(p, q, node(v.id), own ? 0 : 3)) bad(`${e.key} runs into ${v.id}`);
            }
            if (!lineHits(p, p, node(e.from), 4)) bad(`${e.key} starts away from its node`);
            if (!lineHits(q, q, node(e.to), 5)) bad(`${e.key} ends away from its node`);
            for (const o of l.edges.slice(i + 1)) {
              if (o.from !== e.to || o.to !== e.from) continue;
              const apart = Math.abs(
                ((q.x - p.x) * (o.y1 - p.y) - (q.y - p.y) * (o.x1 - p.x)) /
                  Math.hypot(q.x - p.x, q.y - p.y),
              );
              if (apart < 10) bad(`${e.key} covers its way back`);
            }
            const label = f.edges[i]!.label;
            if (label === undefined) return;
            const box = l.texts.find((t) => t.id === `weight-${e.key}`)!;
            if (!lineHits(p, q, box, 0)) bad(`${e.key} lost its number`);
            const t = Math.hypot(box.x + box.w / 2 - p.x, box.y + box.h / 2 - p.y);
            if (t < 6) bad(`${e.key} number covers its start`);
          });
          // the lines leave each other's numbers readable
          for (const b of l.texts.filter((t) => t.id.startsWith("weight-")))
            for (const e of l.edges)
              if (
                b.id !== `weight-${e.key}` &&
                lineHits({ x: e.x1, y: e.y1 }, { x: e.x2, y: e.y2 }, b, -4)
              )
                bad(`${e.key} runs through the number of ${b.id.slice(7)}`);
        },
        (l) => [
          l.edges.map((e) => [e.x1, e.y1, e.x2, e.y2]),
          l.slots,
          l.tiles.filter((t) => t.id.startsWith("node")).map((t) => [t.x, t.y, t.w]),
        ],
      );
      expect([...new Set(failures.map((x) => x.replace(/step \d+/, "")))]).toEqual([]);
    },
    60_000,
  );
});
