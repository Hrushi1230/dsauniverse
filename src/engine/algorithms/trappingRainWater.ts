import { StepBuilder } from "@/engine/builder";
import { parseNumberList } from "@/engine/algorithms/binarySearch";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  RainBasinScene,
  ValidationResult,
} from "@/engine/types";

/** 12 columns keep a two-digit height readable on a 290 px phone canvas. */
export const MAX_COLUMNS = 12;
export const MAX_HEIGHT = 12;

const PSEUDOCODE: string[] = [
  "function trap(height)",
  "  l <- 0; r <- length(height) - 1",
  "  leftMax <- 0; rightMax <- 0; water <- 0",
  "  while l <= r",
  "    if leftMax <= rightMax",
  "      leftMax <- max(leftMax, height[l])",
  "      water <- water + leftMax - height[l]; l <- l + 1",
  "    else",
  "      rightMax <- max(rightMax, height[r])",
  "      water <- water + rightMax - height[r]; r <- r - 1",
  "  return water",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function trap(height) {",
    "  let l = 0, r = height.length - 1;",
    "  let leftMax = 0, rightMax = 0, water = 0;",
    "  while (l <= r) {",
    "    if (leftMax <= rightMax) {",
    "      leftMax = Math.max(leftMax, height[l]);",
    "      water += leftMax - height[l++];",
    "    } else {",
    "      rightMax = Math.max(rightMax, height[r]);",
    "      water += rightMax - height[r--];",
    "    }",
    "  }",
    "  return water;",
    "}",
  ],
  ts: [
    "function trap(height: number[]): number {",
    "  let l = 0, r = height.length - 1;",
    "  let leftMax = 0, rightMax = 0, water = 0;",
    "  while (l <= r) {",
    "    if (leftMax <= rightMax) {",
    "      leftMax = Math.max(leftMax, height[l]);",
    "      water += leftMax - height[l++];",
    "    } else {",
    "      rightMax = Math.max(rightMax, height[r]);",
    "      water += rightMax - height[r--];",
    "    }",
    "  }",
    "  return water;",
    "}",
  ],
  py: [
    "def trap(height):",
    "    l, r = 0, len(height) - 1",
    "    left_max = right_max = water = 0",
    "    while l <= r:",
    "        if left_max <= right_max:",
    "            left_max = max(left_max, height[l])",
    "            water += left_max - height[l]",
    "            l += 1",
    "        else:",
    "            right_max = max(right_max, height[r])",
    "            water += right_max - height[r]",
    "            r -= 1",
    "    return water",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13],
  ts: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13],
  py: [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 13],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const h = parsed["height"] as number[];
  const n = h.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  let l = 0;
  let r = n - 1;
  let leftMax = 0;
  let rightMax = 0;
  let leftWall: number | null = null;
  let rightWall: number | null = null;
  let total = 0;
  const water: Array<number | null> = h.map(() => null);

  const frame = (stage: RainBasinScene["stage"], side: RainBasinScene["side"]): RainBasinScene => {
    const done = stage === "done";
    const now = side === "left" ? l : side === "right" ? r : null;
    const states: Record<number, CellState> = {};
    for (let i = 0; i < n; i += 1) {
      if (i === now) states[i] = "active";
      else if (!done && (i === leftWall || i === rightWall)) states[i] = "frontier";
      else states[i] = water[i] === null ? "idle" : "visited";
    }
    return {
      kind: "scene",
      scene: "rain-basin",
      stage,
      heights: [...h],
      water: [...water],
      left: done ? null : l,
      right: done ? null : r,
      leftMax,
      rightMax,
      side,
      total,
      states,
    };
  };

  b.emit({
    frame: frame("setup", null),
    codeLine: 3,
    narration: `Rain falls on ${n} ${n === 1 ? "column" : "columns"}; L starts at the left edge, R at the right edge, and no wall has been met yet.`,
    detail:
      "Water above a column rises to the lower of two walls: the tallest one to its left and the tallest one to its right. We never need both exactly, only to know which side is lower.",
    phase: "setup",
    isMilestone: true,
  });

  while (l <= r) {
    const side = leftMax <= rightMax ? "left" : "right";
    const onLeft = side === "left";
    const i = onLeft ? l : r;
    const wall = onLeft ? leftMax : rightMax;
    const other = onLeft ? rightMax : leftMax;
    b.bump("columns checked");
    b.emit({
      frame: frame("choose", side),
      codeLine: 5,
      narration:
        wall === other
          ? `Both walls are ${wall} high, so the left side is safe to settle: check index ${i}.`
          : `The ${side} wall (${wall}) is lower than the ${onLeft ? "right" : "left"} wall (${other}), so the ${side} side is safe to settle: check index ${i}.`,
      detail: onLeft
        ? `A wall at least ${other} high already stands on the right, and nothing taller than ${wall} stands on the left. So the left wall alone sets the water level here.`
        : `A wall at least ${other} high already stands on the left, and nothing taller than ${wall} stands on the right. So the right wall alone sets the water level here.`,
      phase: "choose",
    });

    const height = h[i]!;
    const held = Math.max(0, wall - height);
    water[i] = held;
    total += held;
    if (height > wall) {
      if (onLeft) {
        leftMax = height;
        leftWall = i;
      } else {
        rightMax = height;
        rightWall = i;
      }
    }
    b.emit({
      frame: frame(held > 0 ? "fill" : "raise", side),
      codeLine: held > 0 ? (onLeft ? 7 : 10) : onLeft ? 6 : 9,
      narration:
        held > 0
          ? `Water stands at ${wall} and the ground here is ${height}, so index ${i} holds ${wall} − ${height} = ${held}.`
          : height > wall
            ? `The ground at index ${i} is ${height}, above the ${side} wall of ${wall}: it holds no water and becomes the new ${side} wall.`
            : `The ground at index ${i} is ${height}, level with the ${side} wall, so it holds no water.`,
      phase: held > 0 ? "fill" : "raise",
      isMilestone: held > 0,
    });
    if (onLeft) l += 1;
    else r -= 1;
  }

  b.emit({
    frame: frame("done", null),
    codeLine: 11,
    narration:
      total === 0
        ? "Every column is settled and none of them holds water, so the answer is 0."
        : `Every column is settled: adding up the water row gives ${total}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("trapping-rain-water", `[${h.join(", ")}]`, `Trapped water = ${total}`);
}

export const trappingRainWaterModule: AlgorithmModule = {
  slug: "trapping-rain-water",
  inputs: [
    {
      name: "height",
      label: "Height of each column",
      kind: "numbers",
      default: "0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1",
      help: `1 to ${MAX_COLUMNS} whole numbers from 0 to ${MAX_HEIGHT}.`,
      max: MAX_COLUMNS,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseNumberList(raw["height"] ?? "");
    if (!list.ok) return { ok: false, error: list.error };
    if (list.values.length > MAX_COLUMNS) {
      return {
        ok: false,
        error: `That is ${list.values.length} columns. Use at most ${MAX_COLUMNS} so each stays readable.`,
      };
    }
    if (!list.values.every((v) => Number.isInteger(v) && v >= 0 && v <= MAX_HEIGHT)) {
      return { ok: false, error: `Heights must be whole numbers from 0 to ${MAX_HEIGHT}.` };
    }
    return { ok: true, parsed: { height: list.values } };
  },
  run,
  presets: [
    { label: "Textbook (12 columns)", values: { height: "0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1" } },
    { label: "One deep basin", values: { height: "4, 2, 0, 3, 2, 5" } },
    { label: "Lower wall on the right", values: { height: "7, 1, 3, 0, 4" } },
    { label: "A hill holds nothing", values: { height: "1, 3, 5, 4, 2" } },
    { label: "Two basins", values: { height: "5, 1, 4, 6, 2, 0, 5" } },
  ],
};

export default trappingRainWaterModule;
