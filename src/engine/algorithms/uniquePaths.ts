import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  DpGridScene,
  ValidationResult,
} from "@/engine/types";

export const MAX_SIDE = 7;

const PSEUDOCODE: string[] = [
  "function uniquePaths(m, n)",
  "  paths <- table with m rows and n columns",
  "  first column and first row of paths <- 1",
  "  for r from 1 to m - 1",
  "    for c from 1 to n - 1",
  "      paths[r][c] <- paths[r-1][c] + paths[r][c-1]",
  "  return paths[m-1][n-1]",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function uniquePaths(m, n) {",
    "  const paths = Array.from({ length: m },",
    "    () => Array(n).fill(0));",
    "  for (let r = 0; r < m; r++) paths[r][0] = 1;",
    "  for (let c = 0; c < n; c++) paths[0][c] = 1;",
    "  for (let r = 1; r < m; r++) {",
    "    for (let c = 1; c < n; c++) {",
    "      const up = paths[r - 1][c];",
    "      const left = paths[r][c - 1];",
    "      paths[r][c] = up + left;",
    "    }",
    "  }",
    "  return paths[m - 1][n - 1];",
    "}",
  ],
  ts: [
    "function uniquePaths(m: number, n: number) {",
    "  const paths = Array.from({ length: m },",
    "    () => Array<number>(n).fill(0));",
    "  for (let r = 0; r < m; r++) paths[r]![0] = 1;",
    "  for (let c = 0; c < n; c++) paths[0]![c] = 1;",
    "  for (let r = 1; r < m; r++) {",
    "    const above = paths[r - 1]!, row = paths[r]!;",
    "    for (let c = 1; c < n; c++) {",
    "      row[c] = above[c]! + row[c - 1]!;",
    "    }",
    "  }",
    "  return paths[m - 1]![n - 1]!;",
    "}",
  ],
  py: [
    "def unique_paths(m, n):",
    "    paths = [[0] * n for _ in range(m)]",
    "    for r in range(m):",
    "        paths[r][0] = 1",
    "    for c in range(n):",
    "        paths[0][c] = 1",
    "    for r in range(1, m):",
    "        for c in range(1, n):",
    "            up, left = paths[r-1][c], paths[r][c-1]",
    "            paths[r][c] = up + left",
    "    return paths[m-1][n-1]",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 4, 6, 7, 10, 13],
  ts: [1, 2, 4, 6, 8, 9, 12],
  py: [1, 2, 3, 7, 8, 10, 11],
};

const ways = (n: number): string => `${n} ${n === 1 ? "path" : "paths"}`;

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const m = parsed["m"] as number;
  const n = parsed["n"] as number;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const values: Array<number | null> = Array<number | null>(m * n).fill(null);
  /* the last square is the largest: C(m + n - 2, m - 1) */
  let largest = 1;
  for (let k = 1; k < m; k += 1) largest = (largest * (n - 1 + k)) / k;
  const digits = String(largest).length;
  const at = (r: number, c: number): number => r * n + c;

  const frame = (
    stage: string,
    readout: string[],
    cell: { r: number; c: number } | null = null,
  ): DpGridScene => {
    const states: Record<number, CellState> = {};
    values.forEach((v, i) => (states[i] = v === null ? "idle" : "visited"));
    const sources = cell
      ? [
          { r: cell.r - 1, c: cell.c, chosen: true },
          { r: cell.r, c: cell.c - 1, chosen: true },
        ]
      : [];
    for (const s of sources) states[at(s.r, s.c)] = "frontier";
    if (cell) states[at(cell.r, cell.c)] = "active";
    if (stage === "done") states[m * n - 1] = "found";
    return {
      kind: "scene",
      scene: "dp-grid",
      stage,
      rowLabels: Array.from({ length: m }, (_, r) => String(r)),
      colLabels: Array.from({ length: n }, (_, c) => String(c)),
      digits,
      values: [...values],
      current: cell,
      sources,
      trail: [],
      readout,
      states,
    };
  };

  b.emit({
    frame: frame("setup", ["paths[r][c] = above + left"]),
    codeLine: 2,
    narration: `Each square will hold the number of ways to reach it from the top-left corner.`,
    detail:
      "The robot only moves right or down, so it can enter a square from exactly two places: the one above and the one to the left. Every path belongs to one of those two groups and never to both.",
    phase: "setup",
    isMilestone: true,
  });
  for (let r = 0; r < m; r += 1) values[at(r, 0)] = 1;
  for (let c = 0; c < n; c += 1) values[c] = 1;
  b.emit({
    frame: frame("seed", ["edges = 1"]),
    codeLine: 3,
    narration:
      "Along the top row and the left column there is only one way: keep going straight, so write 1.",
    phase: "seed",
    isMilestone: true,
  });
  for (let r = 1; r < m; r += 1) {
    for (let c = 1; c < n; c += 1) {
      const up = values[at(r - 1, c)]!;
      const left = values[at(r, c - 1)]!;
      values[at(r, c)] = up + left;
      b.bump("squares filled");
      b.emit({
        frame: frame("fill", [`${up} + ${left} = ${up + left}`], { r, c }),
        codeLine: 6,
        narration: `Row ${r}, column ${c}: ${ways(up)} from above plus ${ways(left)} from the left makes ${up + left}.`,
        phase: "fill",
        isMilestone: c === n - 1,
      });
    }
  }
  const answer = values[m * n - 1]!;
  b.emit({
    frame: frame("done", [`answer ${answer}`]),
    codeLine: 7,
    narration: `The bottom-right corner holds the answer: ${ways(answer)}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("unique-paths", `m = ${m}, n = ${n}`, `Paths = ${answer}`);
}

export const uniquePathsModule: AlgorithmModule = {
  slug: "unique-paths",
  inputs: [
    { name: "m", label: "Rows (m)", kind: "number", default: 3, min: 1, max: MAX_SIDE },
    { name: "n", label: "Columns (n)", kind: "number", default: 4, min: 1, max: MAX_SIDE },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const sides: number[] = [];
    for (const name of ["m", "n"]) {
      const text = (raw[name] ?? "").trim();
      const value = Number(text);
      if (text === "" || !Number.isInteger(value) || value < 1 || value > MAX_SIDE)
        return { ok: false, error: `${name} must be a whole number from 1 to ${MAX_SIDE}.` };
      sides.push(value);
    }
    return { ok: true, parsed: { m: sides[0], n: sides[1] } };
  },
  run,
  presets: [
    { label: "3 rows, 4 columns", values: { m: "3", n: "4" } },
    { label: "3 rows, 7 columns", values: { m: "3", n: "7" } },
    { label: "3 rows, 2 columns", values: { m: "3", n: "2" } },
    { label: "5 by 5", values: { m: "5", n: "5" } },
    { label: "One square", values: { m: "1", n: "1" } },
  ],
};

export default uniquePathsModule;
