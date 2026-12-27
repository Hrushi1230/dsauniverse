import { describe, expect, it } from "vitest";
import { FILL, legendLabel, legendRows, runLegendRows, statesInFrame } from "./tokens";
import type { CellState, Frame } from "@/engine/types";

const arrayFrame = (states: Record<number, CellState>): Frame => ({
  kind: "array",
  values: Object.keys(states).map(Number),
  states,
  pointers: [],
  ranges: [],
});

describe("legendLabel", () => {
  it("uses the default wording when the slug has no override", () => {
    expect(legendLabel("bubble-sort", "active")).toBe("Current");
    expect(legendLabel("bubble-sort", "sorted")).toBe("In final position");
  });

  it("uses per-slug wording where the same state means something different", () => {
    expect(legendLabel("binary-search", "compare")).toBe("Midpoint");
    expect(legendLabel("binary-search", "excluded")).toBe("Discarded");
    expect(legendLabel("sliding-window", "excluded")).toBe("Leaving");
    expect(legendLabel("heap-sort", "sorted")).toBe("Removed from heap");
  });
});

describe("statesInFrame", () => {
  it("collects the states present in an array frame", () => {
    const states = statesInFrame(arrayFrame({ 0: "idle", 1: "compare", 2: "idle", 3: "excluded" }));
    expect(states).toEqual(new Set(["idle", "compare", "excluded"]));
  });

  it("collects the per-wall states of a scene frame, so scenes get a legend too", () => {
    const scene: Frame = {
      kind: "scene",
      scene: "water-tank",
      stage: "setup",
      heights: [3, 1, 2],
      pair: { left: 0, right: 2 },
      level: null,
      best: null,
      verdict: null,
      drop: null,
      pointers: [
        { name: "L", index: 0 },
        { name: "R", index: 2 },
      ],
      states: { 0: "active", 1: "idle", 2: "active" },
    };
    expect(statesInFrame(scene)).toEqual(new Set(["active", "idle"]));
    expect(legendRows(scene, "container-with-most-water").map((r) => r.state)).toEqual([
      "active",
      "idle",
    ]);
  });

  it("includes the second row's states, so the legend can explain them", () => {
    const frame: Frame = {
      ...(arrayFrame({ 0: "idle", 1: "idle" }) as Extract<Frame, { kind: "array" }>),
      buffer: { from: 0, slots: 2, values: [1, 2], states: { 0: "visited", 1: "compare" } },
    };
    expect(statesInFrame(frame)).toEqual(new Set(["idle", "visited", "compare"]));
    expect(legendRows(frame, "merge-sorted-arrays").map((r) => r.state)).toContain("visited");
  });

  it("collects node states from graph and tree frames", () => {
    const graph: Frame = {
      kind: "graph",
      directed: false,
      weighted: false,
      nodes: [
        { id: "a", label: "A", x: 0, y: 0, state: "active" },
        { id: "b", label: "B", x: 1, y: 0, state: "frontier" },
        { id: "c", label: "C", x: 2, y: 0, state: "visited" },
      ],
      edges: [],
    };
    expect(statesInFrame(graph)).toEqual(new Set(["active", "frontier", "visited"]));
  });

  it("collects cell states from grid and table frames", () => {
    const grid: Frame = {
      kind: "grid",
      rows: 1,
      cols: 2,
      cells: [
        { r: 0, c: 0, state: "found" },
        { r: 0, c: 1, state: "idle" },
      ],
    };
    expect(statesInFrame(grid)).toEqual(new Set(["found", "idle"]));
  });
});

describe("legendRows", () => {
  it("returns nothing when the frame is all idle — nothing to explain", () => {
    expect(legendRows(arrayFrame({ 0: "idle", 1: "idle" }), "binary-search")).toEqual([]);
  });

  it("lists only the states present, in a fixed order", () => {
    const rows = legendRows(
      arrayFrame({ 0: "excluded", 1: "compare", 2: "idle" }),
      "binary-search",
    );
    expect(rows.map((r) => r.state)).toEqual(["compare", "excluded", "idle"]);
  });

  it("labels from the per-slug wording and fills from the same token the viz uses", () => {
    const rows = legendRows(arrayFrame({ 0: "compare", 1: "excluded" }), "binary-search");
    expect(rows.find((r) => r.state === "compare")?.label).toBe("Midpoint");
    expect(rows.find((r) => r.state === "excluded")?.fill).toBe(FILL.excluded);
  });
});

describe("runLegendRows", () => {
  const frame = (states: Record<number, CellState>): Frame => ({
    kind: "array",
    values: Object.keys(states).map(Number),
    states,
    pointers: [],
    ranges: [],
  });

  it("lists every state the run ever shows, in the stable order, so the legend height never changes", () => {
    const early = frame({ 0: "idle", 1: "active" });
    const late = frame({ 0: "found", 1: "visited" });
    const rows = runLegendRows([early, late], "bubble-sort").map((r) => r.state);
    expect(rows).toEqual(["active", "found", "visited", "idle"]);
    // the same list no matter which frame is on screen
    expect(runLegendRows([late, early], "bubble-sort").map((r) => r.state)).toEqual(rows);
  });

  it("is empty when the whole run is one plain state (nothing to explain)", () => {
    expect(runLegendRows([frame({ 0: "idle", 1: "idle" })], "bubble-sort")).toEqual([]);
  });
});
