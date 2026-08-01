import type { CellState, EdgeState } from "@/engine/types";

export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const DURATION = 0.35;

export const FILL: Record<CellState, string> = {
  idle: "var(--viz-idle)",
  active: "var(--viz-active)",
  visited: "var(--viz-visited)",
  frontier: "var(--viz-frontier)",
  found: "var(--viz-found)",
  excluded: "var(--viz-excluded)",
  compare: "var(--viz-compare)",
  sorted: "var(--viz-sorted)",
};

export const INK: Record<CellState, string> = {
  idle: "var(--viz-idle-ink)",
  active: "var(--viz-active-ink)",
  visited: "var(--viz-visited-ink)",
  frontier: "var(--viz-frontier-ink)",
  found: "var(--viz-found-ink)",
  excluded: "var(--viz-excluded-ink)",
  compare: "var(--viz-compare-ink)",
  sorted: "var(--viz-sorted-ink)",
};

export const EDGE_STROKE: Record<EdgeState, string> = {
  idle: "var(--viz-edge)",
  active: "var(--viz-edge-active)",
  tree: "var(--viz-edge-tree)",
  rejected: "var(--viz-edge-rejected)",
};

export const EDGE_WIDTH: Record<EdgeState, number> = {
  idle: 0.7,
  active: 1.4,
  tree: 1.2,
  rejected: 0.6,
};

export const VIEW_BOX = "-8 -8 116 116";
export const NODE_R = 5;
