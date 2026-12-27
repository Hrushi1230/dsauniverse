import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  DpGridScene,
  ValidationResult,
} from "@/engine/types";

const MAX_ROWS = 4;
const MAX_COLS = 5;

const PSEUDOCODE: string[] = [
  "function cheapestPath(cost)",
  "  best <- a table as large as cost",
  "  for each row r, for each column c",
  "    if r = 0 and c = 0, before <- 0",
  "    else before <- the smaller of best above and best left",
  "    best[r][c] <- cost[r][c] + before",
  "  return best in the last corner",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function cheapestPath(cost) {",
    "  const best = cost.map(() => []);",
    "  for (let r = 0; r < cost.length; r++)",
    "    for (let c = 0; c < cost[0].length; c++) {",
    "      let before = 0;",
    "      if (r > 0 || c > 0) {",
    "        const up = best[r - 1]?.[c] ?? Infinity;",
    "        const left = best[r][c - 1] ?? Infinity;",
    "        before = Math.min(up, left);",
    "      }",
    "      best[r][c] = cost[r][c] + before;",
    "    }",
    "  return best.at(-1).at(-1);",
    "}",
  ],
  ts: [
    "function cheapestPath(cost: number[][]): number {",
    "  const best: number[][] = cost.map(() => []);",
    "  for (let r = 0; r < cost.length; r++)",
    "    for (let c = 0; c < cost[0]!.length; c++) {",
    "      let before = 0;",
    "      if (r > 0 || c > 0) {",
    "        const up = best[r - 1]?.[c] ?? Infinity;",
    "        const left = best[r]![c - 1] ?? Infinity;",
    "        before = Math.min(up, left);",
    "      }",
    "      best[r]![c] = cost[r]![c]! + before;",
    "    }",
    "  return best.at(-1)!.at(-1)!;",
    "}",
  ],
  py: [
    "def cheapest_path(cost):",
    "    best = [[] for _ in cost]",
    "    for r in range(len(cost)):",
    "        for c in range(len(cost[0])):",
    "            before = 0",
    "            if r > 0 or c > 0:",
    '                up = best[r - 1][c] if r else float("inf")',
    '                left = best[r][c - 1] if c else float("inf")',
    "                before = min(up, left)",
    "            best[r].append(cost[r][c] + before)",
    "    return best[-1][-1]",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 5, 9, 11, 13],
  ts: [1, 2, 3, 5, 9, 11, 13],
  py: [1, 2, 3, 5, 9, 10, 11],
};

interface Cell {
  r: number;
  c: number;
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const cost = parsed["grid"] as number[][];
  const rows = cost.length;
  const cols = cost[0]!.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const best: Array<number | null> = Array<number | null>(rows * cols).fill(null);
  const at = (r: number, c: number): number => r * cols + c;
  const from: Array<Cell | null> = best.map(() => null);

  const frame = (
    stage: string,
    readout: string,
    cell: Cell | null = null,
    looked: Array<Cell & { chosen: boolean }> = [],
    trail: Cell[] = [],
  ): DpGridScene => {
    const states: Record<number, CellState> = {};
    best.forEach((v, i) => (states[i] = v === null ? "idle" : "visited"));
    for (const s of looked) states[at(s.r, s.c)] = "frontier";
    for (const s of trail) states[at(s.r, s.c)] = "found";
    if (cell) states[at(cell.r, cell.c)] = "active";
    return {
      kind: "scene",
      scene: "dp-grid",
      stage,
      rowLabels: cost.map((_, r) => String(r)),
      colLabels: cost[0]!.map((_, c) => String(c)),
      digits: 2,
      values: [...best],
      costs: cost.flat(),
      current: cell,
      sources: looked,
      trail,
      readout: [readout],
      states,
    };
  };

  b.emit({
    frame: frame("setup", "small number = cost"),
    codeLine: 2,
    narration:
      "Walk from the top left to the bottom right, moving only right or down, and pay the small number in every cell. Which path is cheapest?",
    detail:
      "A large number will appear in each cell: the lowest total for reaching it. You can only arrive from above or from the left, so those two answers are all a cell needs.",
    phase: "setup",
    isMilestone: true,
  });
  for (let r = 0; r < rows; r += 1)
    for (let c = 0; c < cols; c += 1) {
      const own = cost[r]![c]!;
      b.bump("cells filled");
      if (r === 0 && c === 0) {
        best[0] = own;
        b.emit({
          frame: frame("seed", `best = ${own}`, { r, c }),
          codeLine: 4,
          narration: `The start costs ${own}, and there is nothing before it, so its total is ${own}.`,
          phase: "seed",
          isMilestone: true,
        });
        continue;
      }
      const up = r > 0 ? best[at(r - 1, c)]! : null;
      const left = c > 0 ? best[at(r, c - 1)]! : null;
      const above = left === null || (up !== null && up <= left);
      const before = above ? up! : left!;
      from[at(r, c)] = above ? { r: r - 1, c } : { r, c: c - 1 };
      best[at(r, c)] = own + before;
      const looked = [
        ...(up === null ? [] : [{ r: r - 1, c, chosen: above }]),
        ...(left === null ? [] : [{ r, c: c - 1, chosen: !above }]),
      ];
      const total = `${before} + ${own} = ${before + own}`;
      b.emit({
        frame: frame("fill", total, { r, c }, looked),
        codeLine: 6,
        narration:
          up === null
            ? `The top row can only be reached from the left: ${total}.`
            : left === null
              ? `The first column can only be reached from above: ${total}.`
              : up === left
                ? `Above and left both hold ${up}, so either will do: ${total}.`
                : `${before} ${above ? "above" : "on the left"} is cheaper than ${above ? left : up} ${
                    above ? "on the left" : "above"
                  }: ${total}.`,
        phase: "fill",
        isMilestone: c === cols - 1,
      });
    }
  const trail: Cell[] = [];
  for (let s: Cell | null = { r: rows - 1, c: cols - 1 }; s; s = from[at(s.r, s.c)]!)
    trail.unshift(s);
  const answer = best[best.length - 1]!;
  const paid = trail.map((s) => cost[s.r]![s.c]!);
  b.emit({
    frame: frame("done", `cheapest ${answer}`, null, [], trail),
    codeLine: 7,
    narration:
      trail.length === 1
        ? `The only cell is start and end at once, so the answer is ${answer}.`
        : `Follow the chosen arrows back from the corner to see the path: ${paid.join(" + ")} = ${answer}.`,
    detail:
      "Always stepping onto the cheaper next cell can lead into an expensive corner. The table cannot be fooled, because every cell already knows its best total.",
    phase: "done",
    isMilestone: true,
  });
  return b.finish(
    "dp-2d",
    cost.map((row) => row.join(" ")).join("; "),
    `Cheapest path = ${answer}`,
  );
}

export const dp2dModule: AlgorithmModule = {
  slug: "dp-2d",
  inputs: [
    {
      name: "grid",
      label: `Cost of each cell, 0 to 9: rows separated by ; (up to ${MAX_ROWS} by ${MAX_COLS})`,
      kind: "text",
      default: "1 3 1 2; 1 5 1 3; 4 2 1 1",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const rows = (raw["grid"] ?? "")
      .split(";")
      .map((row) => row.split(/[\s,]+/).filter((t) => t !== ""));
    if (rows.flat().length === 0)
      return { ok: false, error: "Enter at least one cell, such as 1 2; 3 4." };
    if (rows.some((row) => row.length !== rows[0]!.length))
      return { ok: false, error: "Every row needs the same number of cells." };
    if (rows.length > MAX_ROWS || rows[0]!.length > MAX_COLS)
      return { ok: false, error: `Use at most ${MAX_ROWS} rows and ${MAX_COLS} columns.` };
    const wrong = rows.flat().find((t) => !/^\d$/.test(t));
    if (wrong !== undefined)
      return { ok: false, error: `"${wrong}" is not a cost. Use whole numbers from 0 to 9.` };
    return { ok: true, parsed: { grid: rows.map((row) => row.map(Number)) } };
  },
  run,
  presets: [
    { label: "3 rows, 4 columns", values: { grid: "1 3 1 2; 1 5 1 3; 4 2 1 1" } },
    { label: "The greedy trap", values: { grid: "1 1 9; 5 1 9; 1 1 9; 1 1 1" } },
    { label: "Largest table", values: { grid: "2 1 4 3 1; 3 6 1 8 2; 1 2 2 1 5; 7 1 3 1 1" } },
    { label: "One row", values: { grid: "3 1 4 1" } },
    { label: "One cell", values: { grid: "6" } },
  ],
};

export default dp2dModule;
