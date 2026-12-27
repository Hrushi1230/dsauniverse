import { StepBuilder } from "@/engine/builder";
import { parseNumberList } from "@/engine/algorithms/binarySearch";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  ValidationResult,
  WaterTankScene,
} from "@/engine/types";

/** Walls on screen. 16 keeps every wall at least 17 px wide on a 290 px phone canvas. */
export const MIN_WALLS = 2;
export const MAX_WALLS = 16;
export const MAX_HEIGHT = 30;

const PSEUDOCODE: string[] = [
  "function maxArea(height)",
  "  lo <- 0; hi <- length(height) - 1; best <- 0",
  "  while lo < hi",
  "    area <- min(height[lo], height[hi]) * (hi - lo)",
  "    best <- max(best, area)",
  "    if height[lo] <= height[hi]: lo <- lo + 1",
  "    else: hi <- hi - 1",
  "  return best",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function maxArea(height) {",
    "  let lo = 0, hi = height.length - 1, best = 0;",
    "  while (lo < hi) {",
    "    const area = Math.min(height[lo], height[hi]) * (hi - lo);",
    "    best = Math.max(best, area);",
    "    if (height[lo] <= height[hi]) lo++;",
    "    else hi--;",
    "  }",
    "  return best;",
    "}",
  ],
  ts: [
    "function maxArea(height: number[]): number {",
    "  let lo = 0, hi = height.length - 1, best = 0;",
    "  while (lo < hi) {",
    "    const area = Math.min(height[lo], height[hi]) * (hi - lo);",
    "    best = Math.max(best, area);",
    "    if (height[lo] <= height[hi]) lo++;",
    "    else hi--;",
    "  }",
    "  return best;",
    "}",
  ],
  py: [
    "def max_area(height):",
    "    lo, hi, best = 0, len(height) - 1, 0",
    "    while lo < hi:",
    "        area = min(height[lo], height[hi]) * (hi - lo)",
    "        best = max(best, area)",
    "        if height[lo] <= height[hi]:",
    "            lo += 1",
    "        else:",
    "            hi -= 1",
    "    return best",
  ],
};

/** Pseudocode line (by index) to the listing line that does it. */
const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 7, 9],
  ts: [1, 2, 3, 4, 5, 6, 7, 9],
  py: [1, 2, 3, 4, 5, 7, 9, 10],
};

interface Best {
  left: number;
  right: number;
  area: number;
}

interface Board {
  heights: number[];
  lo: number;
  hi: number;
  stage: WaterTankScene["stage"];
  /** water drawn between lo and hi, or null while that pair is not measured yet */
  level: number | null;
  best: Best | null;
  verdict: WaterTankScene["verdict"];
  drop: WaterTankScene["drop"];
}

function statesFor(bd: Board): Record<number, CellState> {
  const { heights, lo, hi } = bd;
  const states: Record<number, CellState> = {};
  for (let i = 0; i < heights.length; i += 1) {
    if (bd.stage === "done") {
      // Only walls a pointer really moved past are "dropped"; the last pair was never dropped.
      if (bd.best && (i === bd.best.left || i === bd.best.right)) states[i] = "found";
      else states[i] = i < lo || i > hi ? "excluded" : "active";
    } else if (i < lo || i > hi) {
      states[i] = "excluded";
    } else if (i !== lo && i !== hi) {
      states[i] = "idle";
    } else {
      const mine = heights[i]!;
      const other = heights[i === lo ? hi : lo]!;
      // "Shorter wall" only means something while there is water to set the level of, and an
      // equal pair has no shorter wall.
      const watered = bd.stage === "measure" || bd.stage === "record";
      states[i] = watered && mine < other ? "frontier" : "active";
    }
  }
  return states;
}

function frameFor(bd: Board): WaterTankScene {
  const done = bd.stage === "done" && bd.best !== null;
  const pair = done
    ? { left: bd.best!.left, right: bd.best!.right }
    : { left: bd.lo, right: bd.hi };
  const level = done ? Math.min(bd.heights[pair.left]!, bd.heights[pair.right]!) : bd.level;
  return {
    kind: "scene",
    scene: "water-tank",
    stage: bd.stage,
    heights: [...bd.heights],
    pair,
    level,
    best: bd.best ? { ...bd.best } : null,
    verdict: bd.verdict,
    pointers: done
      ? [
          { name: "best", index: pair.left },
          { name: "best", index: pair.right },
        ]
      : [
          { name: "L", index: bd.lo },
          { name: "R", index: bd.hi },
        ],
    drop: bd.stage === "move" ? bd.drop : null,
    states: statesFor(bd),
  };
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const heights = parsed["heights"] as number[];
  const n = heights.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const bd: Board = {
    heights,
    lo: 0,
    hi: n - 1,
    stage: "setup",
    level: null,
    best: null,
    verdict: null,
    drop: null,
  };
  const emit = (
    codeLine: number,
    narration: string,
    phase: string,
    extra: { detail?: string; isMilestone?: boolean } = {},
  ): void => {
    b.emit({ frame: frameFor(bd), codeLine, narration, phase, ...extra });
  };

  emit(
    2,
    `L stands on position ${bd.lo} (height ${heights[bd.lo]}) and R on position ${bd.hi} (height ${heights[bd.hi]}). That is the widest container there is, ${bd.hi - bd.lo} wide, and from here the walls only move inward.`,
    "setup",
    {
      detail:
        "Water held between two walls rises only to the shorter one, so a container holds width x shorter wall. Starting at full width, the only way to beat it is to find a taller shorter-wall, and each step inward costs one unit of width.",
      isMilestone: true,
    },
  );

  while (bd.lo < bd.hi) {
    const { lo, hi } = bd;
    const hl = heights[lo]!;
    const hr = heights[hi]!;
    const width = hi - lo;
    const level = Math.min(hl, hr);
    const area = level * width;

    // measure
    bd.stage = "measure";
    bd.level = level;
    bd.verdict = null;
    b.bump("containers measured");
    emit(
      4,
      hl === hr
        ? `L and R are both ${hl} high, so the water rises to ${level} and holds ${width} × ${level} = ${area}.`
        : `Between L (height ${hl}) and R (height ${hr}) the water can only rise to the shorter wall, ${level}, so it holds ${width} × ${level} = ${area}.`,
      "measure",
    );

    // record
    const before = bd.best;
    const improved = before === null || area > before.area;
    if (improved) bd.best = { left: lo, right: hi, area };
    bd.stage = "record";
    bd.verdict = improved ? "new-best" : "kept";
    let text: string;
    if (before === null) {
      text = `Area ${area} is the first container measured, so it is the best so far.`;
    } else if (improved) {
      text = `Area ${area} beats the best so far, so it becomes the new best.`;
    } else if (area === before.area) {
      text = `Area ${area} only equals the best of ${before.area}, so we keep the earlier container.`;
    } else {
      text = `Area ${area} is less than the best of ${before.area}, so we keep ${before.area}.`;
    }
    emit(5, text, "record", { isMilestone: improved });

    // move (the very last round has nothing left to move toward: the pointers would meet)
    if (width === 1) {
      bd.verdict = null;
      break;
    }
    const moveLeft = hl <= hr;
    if (moveLeft) bd.lo += 1;
    else bd.hi -= 1;
    bd.drop = {
      wall: moveLeft ? lo : hi,
      to: moveLeft ? bd.lo : bd.hi,
      ghost: { left: lo, right: hi, level },
    };
    b.bump("walls dropped");
    bd.stage = "move";
    bd.level = null;
    bd.verdict = null;
    emit(
      moveLeft ? 6 : 7,
      hl === hr
        ? `Both walls are ${hl} high, so by our rule L moves inward to position ${bd.lo}.`
        : moveLeft
          ? `L's wall (height ${hl}) is shorter than R's (height ${hr}), so L moves inward to position ${bd.lo}.`
          : `R's wall (height ${hr}) is shorter than L's (height ${hl}), so R moves inward to position ${bd.hi}.`,
      "move",
      {
        detail:
          hl === hr
            ? "With equal walls neither is the bottleneck on its own. Any container that keeps one of them and swaps the other for a closer wall is narrower and cannot rise above this height, so dropping either is safe. We always drop the left one, so the run is predictable."
            : "Every other container that keeps the shorter wall is narrower and its water cannot rise above that wall, so none of them can beat the one just measured. The shorter wall can be dropped for good; only a taller wall could improve the answer.",
      },
    );
  }

  const best = bd.best!;
  bd.stage = "done";
  bd.level = null;
  bd.verdict = null;
  bd.drop = null;
  emit(
    8,
    `L and R are now side by side, so moving a wall inward would leave no width and the search is over. The best container stands between positions ${best.left} and ${best.right}, holding ${best.area}.`,
    "done",
    { isMilestone: true },
  );

  return b.finish(
    "container-with-most-water",
    `[${heights.join(", ")}]`,
    `Most water = ${best.area}`,
  );
}

export const containerWithMostWaterModule: AlgorithmModule = {
  slug: "container-with-most-water",
  inputs: [
    {
      name: "heights",
      label: "Wall heights",
      kind: "numbers",
      default: "1, 8, 6, 2, 5, 4, 8, 3, 7",
      help: `${MIN_WALLS} to ${MAX_WALLS} whole numbers from 1 to ${MAX_HEIGHT}.`,
      max: MAX_WALLS,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const parsed = parseNumberList(raw["heights"] ?? "");
    if (!parsed.ok) return { ok: false, error: parsed.error };
    const { values } = parsed;
    if (values.length < MIN_WALLS) {
      return { ok: false, error: `Use at least ${MIN_WALLS} walls: one wall cannot hold water.` };
    }
    if (values.length > MAX_WALLS) {
      return {
        ok: false,
        error: `That is ${values.length} walls. Use at most ${MAX_WALLS} so every wall stays readable.`,
      };
    }
    const bad = values.find((v) => !Number.isInteger(v));
    if (bad !== undefined) {
      return { ok: false, error: `Heights must be whole numbers, but ${bad} is not.` };
    }
    const out = values.find((v) => v < 1 || v > MAX_HEIGHT);
    if (out !== undefined) {
      return {
        ok: false,
        error: `Each height must be from 1 to ${MAX_HEIGHT}, but ${out} is outside that range.`,
      };
    }
    return { ok: true, parsed: { heights: values } };
  },
  run,
  presets: [
    { label: "Textbook (9 walls)", values: { heights: "1, 8, 6, 2, 5, 4, 8, 3, 7" } },
    {
      label: "Staircase up (16 walls, longest run)",
      values: { heights: "1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16" },
    },
    {
      label: "Mixed (16 walls)",
      values: { heights: "7, 1, 22, 9, 3, 14, 6, 28, 2, 11, 18, 4, 25, 8, 13, 5" },
    },
    { label: "Equal heights (tie rule)", values: { heights: "6, 6, 6, 6, 6" } },
    { label: "Two walls only", values: { heights: "3, 9" } },
    { label: "A tall wall in the middle", values: { heights: "2, 3, 4, 30, 5, 3, 2" } },
  ],
};

export default containerWithMostWaterModule;
