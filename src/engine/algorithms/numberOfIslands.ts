import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  AuxPanel,
  CellState,
  CodeLineMap,
  GridFrame,
  ValidationResult,
} from "@/engine/types";

const MAX_ROWS = 6;
const MAX_COLS = 8;

const PSEUDOCODE: string[] = [
  "function numIslands(grid)",
  "  count <- 0",
  "  for each cell (r, c) in row order",
  "    if grid[r][c] is land",
  "      count <- count + 1",
  "      flood(r, c)",
  "  return count",
  "function flood(r, c)",
  "  if outside the grid or not land: return",
  "  sink (r, c): mark it visited",
  "  flood the four neighbours",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function numIslands(grid) {",
    "  let count = 0;",
    "  for (let r = 0; r < grid.length; r++) {",
    "    for (let c = 0; c < grid[0].length; c++) {",
    '      if (grid[r][c] === "1") {',
    "        count++;",
    "        flood(grid, r, c);",
    "      }",
    "    }",
    "  }",
    "  return count;",
    "}",
    "function flood(grid, r, c) {",
    "  if (r < 0 || c < 0 || r >= grid.length || c >= grid[0].length) return;",
    '  if (grid[r][c] !== "1") return;',
    '  grid[r][c] = "0";',
    "  flood(grid, r + 1, c);",
    "  flood(grid, r - 1, c);",
    "  flood(grid, r, c + 1);",
    "  flood(grid, r, c - 1);",
    "}",
  ],
  ts: [
    "function numIslands(grid: string[][]): number {",
    "  let count = 0;",
    "  for (let r = 0; r < grid.length; r++) {",
    "    for (let c = 0; c < grid[0].length; c++) {",
    '      if (grid[r][c] === "1") {',
    "        count++;",
    "        flood(grid, r, c);",
    "      }",
    "    }",
    "  }",
    "  return count;",
    "}",
    "function flood(grid: string[][], r: number, c: number): void {",
    "  if (r < 0 || c < 0 || r >= grid.length || c >= grid[0].length) return;",
    '  if (grid[r][c] !== "1") return;',
    '  grid[r][c] = "0";',
    "  flood(grid, r + 1, c);",
    "  flood(grid, r - 1, c);",
    "  flood(grid, r, c + 1);",
    "  flood(grid, r, c - 1);",
    "}",
  ],
  py: [
    "def num_islands(grid):",
    "    count = 0",
    "    for r in range(len(grid)):",
    "        for c in range(len(grid[0])):",
    '            if grid[r][c] == "1":',
    "                count += 1",
    "                flood(grid, r, c)",
    "    return count",
    "",
    "def flood(grid, r, c):",
    "    if r < 0 or c < 0 or r >= len(grid) or c >= len(grid[0]):",
    "        return",
    '    if grid[r][c] != "1":',
    "        return",
    '    grid[r][c] = "0"',
    "    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):",
    "        flood(grid, r + dr, c + dc)",
  ],
};

/** Pseudocode line (1-based, by index) to the listing line that does it. */
const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 5, 6, 7, 11, 13, 14, 16, 17],
  ts: [1, 2, 3, 5, 6, 7, 11, 13, 14, 16, 17],
  py: [1, 2, 3, 5, 6, 7, 8, 10, 11, 15, 16],
};

/** Neighbour order matches the listings: down, up, right, left. */
const DIRS: ReadonlyArray<readonly [number, number, string]> = [
  [1, 0, "below"],
  [-1, 0, "above"],
  [0, 1, "to the right"],
  [0, -1, "to the left"],
];

const at = (r: number, c: number): string => `(${r}, ${c})`;
const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;

type Land = boolean[][];

export function parseGrid(raw: string): { ok: true; land: Land } | { ok: false; error: string } {
  const rows = raw
    .split(/[\n/;]+/)
    .map((row) => row.replace(/[\s,'"]/g, ""))
    .filter((row) => row.length > 0);
  if (rows.length === 0) {
    return {
      ok: false,
      error: 'Enter the grid as rows of 1 (land) and 0 (water), like "110/010".',
    };
  }
  if (rows.length > MAX_ROWS) {
    return { ok: false, error: `Use at most ${MAX_ROWS} rows so every step stays readable.` };
  }
  const cols = rows[0]!.length;
  for (const row of rows) {
    if (!/^[01]+$/.test(row)) {
      return { ok: false, error: `Rows may only contain 1 (land) and 0 (water), not "${row}".` };
    }
    if (row.length !== cols) {
      return { ok: false, error: "Every row must have the same number of cells." };
    }
  }
  if (cols > MAX_COLS) {
    return { ok: false, error: `Use at most ${MAX_COLS} columns so every step stays readable.` };
  }
  return { ok: true, land: rows.map((row) => [...row].map((ch) => ch === "1")) };
}

interface Board {
  land: Land;
  /** island number that claimed the cell, 0 when none has */
  claimed: number[][];
  current: { r: number; c: number } | null;
  scan: { r: number; c: number } | null;
}

function frameFor(board: Board): GridFrame {
  const { land, claimed, current, scan } = board;
  const cells: GridFrame["cells"] = [];
  for (let r = 0; r < land.length; r += 1) {
    for (let c = 0; c < land[0]!.length; c += 1) {
      let state: CellState;
      let label: number | undefined;
      if (!land[r]![c]) state = "excluded";
      else if (claimed[r]![c]! > 0) {
        state = "visited";
        label = claimed[r]![c]!;
      } else state = "frontier";
      if (scan && scan.r === r && scan.c === c) state = "compare";
      if (current && current.r === r && current.c === c) state = "active";
      cells.push(label === undefined ? { r, c, state } : { r, c, state, label });
    }
  }
  return { kind: "grid", rows: land.length, cols: land[0]!.length, cells };
}

function stackPanel(path: Array<{ r: number; c: number }>): AuxPanel[] {
  return [
    {
      kind: "stack",
      label: "Cells waiting to be finished",
      items: path.map((p) => ({ id: `${p.r}-${p.c}`, label: at(p.r, p.c) })),
    },
  ];
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const land = parsed["land"] as Land;
  const rows = land.length;
  const cols = land[0]!.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const claimed: number[][] = land.map((row) => row.map(() => 0));
  const board: Board = { land, claimed, current: null, scan: null };
  const path: Array<{ r: number; c: number }> = [];
  let count = 0;
  const landTotal = land.flat().filter(Boolean).length;

  b.emit({
    frame: frameFor(board),
    aux: stackPanel(path),
    codeLine: 2,
    narration:
      landTotal === 0
        ? "The grid is all water, so there is nothing to count: the answer is 0."
        : `We have ${plural(landTotal, "land cell")} to account for and have counted no islands yet.`,
    detail:
      "An island is a group of land cells joined up, down, left or right. The plan: scan for land, and when we find an uncounted cell, count one island and flood the whole group so we never count it twice.",
    phase: "setup",
    isMilestone: true,
  });

  const flood = (r: number, c: number, from: { r: number; c: number } | null): void => {
    // Outside the grid, water and already-claimed land all end the call at once;
    // those calls are not drawn, the narration of the cell that made them says so.
    board.claimed[r]![c] = count;
    board.current = { r, c };
    path.push({ r, c });
    b.bump("visits");
    b.emit({
      frame: frameFor(board),
      aux: stackPanel(path),
      codeLine: 10,
      narration: from
        ? `${at(r, c)} is new land next to ${at(from.r, from.c)}, so it joins island ${count} and is marked visited.`
        : `${at(r, c)} is land, so it becomes the first cell of island ${count} and is marked visited.`,
      phase: "flood",
    });

    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
      if (!land[nr]![nc] || claimed[nr]![nc]! > 0) continue;
      flood(nr, nc, { r, c });
      board.current = { r, c };
    }

    path.pop();
    const parent = path[path.length - 1];
    board.current = parent ?? null;
    const edges = DIRS.filter(([dr, dc]) => {
      const nr = r + dr;
      const nc = c + dc;
      return nr < 0 || nc < 0 || nr >= rows || nc >= cols || !land[nr]![nc];
    }).length;
    b.emit({
      frame: frameFor(board),
      aux: stackPanel(path),
      codeLine: 11,
      narration: parent
        ? `Every neighbour of ${at(r, c)} is water, the edge, or already visited, so we step back to ${at(parent.r, parent.c)}.`
        : `Every neighbour of ${at(r, c)} is water, the edge, or already visited: island ${count} is fully flooded.`,
      detail:
        edges > 0
          ? "Water and the grid edge stop the flood; land we already visited is skipped, which is what stops it going round in circles."
          : "Only land we already visited is left around it, which is what stops the flood going round in circles.",
      phase: "backtrack",
    });
  };

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (!land[r]![c] || claimed[r]![c]! > 0) continue;
      count += 1;
      b.bump("islands");
      board.scan = { r, c };
      board.current = null;
      b.emit({
        frame: frameFor(board),
        aux: stackPanel(path),
        codeLine: 5,
        narration: `Scanning row by row, ${at(r, c)} is land that no island has claimed, so this is island ${count}.`,
        phase: "new-island",
        isMilestone: true,
      });
      board.scan = null;
      flood(r, c, null);
      board.current = null;
    }
  }

  b.emit({
    frame: frameFor(board),
    aux: stackPanel(path),
    codeLine: 7,
    narration: `The scan has covered every cell, so the grid holds ${plural(count, "island")}.`,
    phase: "done",
    isMilestone: true,
  });

  return b.finish(
    "number-of-islands",
    `${rows} x ${cols} grid, ${plural(landTotal, "land cell")}`,
    `${plural(count, "island")}`,
  );
}

export const numberOfIslandsModule: AlgorithmModule = {
  slug: "number-of-islands",
  inputs: [
    {
      name: "grid",
      label: "Grid",
      kind: "grid",
      default: "11000/11000/00100/00011",
      help: `1 is land, 0 is water. Separate rows with "/". Up to ${MAX_ROWS} rows and ${MAX_COLS} columns.`,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const parsed = parseGrid(raw["grid"] ?? "");
    if (!parsed.ok) return { ok: false, error: parsed.error };
    return { ok: true, parsed: { land: parsed.land } };
  },
  run,
  presets: [
    { label: "Three islands", values: { grid: "11000/11000/00100/00011" } },
    { label: "One big island", values: { grid: "11110/11010/11000/00000" } },
    { label: "Diagonal is not connected", values: { grid: "100/010/001" } },
    { label: "All water", values: { grid: "000/000" } },
  ],
};

export default numberOfIslandsModule;
