import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  DpGridScene,
  ValidationResult,
} from "@/engine/types";

export const MAX_DOWN = 6;
export const MAX_ACROSS = 8;

const PSEUDOCODE: string[] = [
  "function minDistance(word1, word2)",
  "  dist <- table with one extra row and column",
  "  first column <- 0, 1, 2, ...; first row <- 0, 1, 2, ...",
  "  for each letter a of word1, i from 1",
  "    for each letter b of word2, j from 1",
  "      if a = b, dist[i][j] <- dist[i-1][j-1]",
  "      else dist[i][j] <- 1 + min(delete, insert, replace)",
  "  return the last cell",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function minDistance(word1, word2) {",
    "  const m = word1.length, n = word2.length;",
    "  const dist = Array.from({ length: m + 1 },",
    "    () => Array(n + 1).fill(0));",
    "  for (let i = 0; i <= m; i++) dist[i][0] = i;",
    "  for (let j = 0; j <= n; j++) dist[0][j] = j;",
    "  for (let i = 1; i <= m; i++) {",
    "    for (let j = 1; j <= n; j++) {",
    "      const replace = dist[i - 1][j - 1];",
    "      const remove = dist[i - 1][j];",
    "      const insert = dist[i][j - 1];",
    "      if (word1[i - 1] === word2[j - 1])",
    "        dist[i][j] = replace;",
    "      else dist[i][j] =",
    "        1 + Math.min(remove, insert, replace);",
    "    }",
    "  }",
    "  return dist[m][n];",
    "}",
  ],
  ts: [
    "function minDistance(",
    "  word1: string, word2: string,",
    "): number {",
    "  const m = word1.length, n = word2.length;",
    "  const dist = Array.from({ length: m + 1 },",
    "    () => Array<number>(n + 1).fill(0));",
    "  for (let i = 0; i <= m; i++) dist[i]![0] = i;",
    "  for (let j = 0; j <= n; j++) dist[0]![j] = j;",
    "  for (let i = 1; i <= m; i++) {",
    "    for (let j = 1; j <= n; j++) {",
    "      const replace = dist[i - 1]![j - 1]!;",
    "      const remove = dist[i - 1]![j]!;",
    "      const insert = dist[i]![j - 1]!;",
    "      if (word1[i - 1] === word2[j - 1])",
    "        dist[i]![j] = replace;",
    "      else dist[i]![j] =",
    "        1 + Math.min(remove, insert, replace);",
    "    }",
    "  }",
    "  return dist[m]![n]!;",
    "}",
  ],
  py: [
    "def min_distance(word1, word2):",
    "    m, n = len(word1), len(word2)",
    "    dist = [[0] * (n + 1) for _ in range(m + 1)]",
    "    for i in range(m + 1):",
    "        dist[i][0] = i",
    "    for j in range(n + 1):",
    "        dist[0][j] = j",
    "    for i in range(1, m + 1):",
    "        for j in range(1, n + 1):",
    "            replace = dist[i-1][j-1]",
    "            remove = dist[i-1][j]",
    "            insert = dist[i][j-1]",
    "            if word1[i-1] == word2[j-1]:",
    "                dist[i][j] = replace",
    "            else:",
    "                best = min(remove, insert, replace)",
    "                dist[i][j] = 1 + best",
    "    return dist[m][n]",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 3, 5, 7, 8, 13, 15, 18],
  ts: [1, 5, 7, 9, 10, 15, 17, 20],
  py: [1, 3, 4, 8, 9, 14, 17, 18],
};

interface Cell {
  r: number;
  c: number;
}
const WAYS = [
  { name: "replace", dr: 1, dc: 1 },
  { name: "delete", dr: 1, dc: 0 },
  { name: "insert", dr: 0, dc: 1 },
] as const;

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const down = parsed["word1"] as string;
  const across = parsed["word2"] as string;
  const rows = down.length + 1;
  const cols = across.length + 1;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const values: Array<number | null> = Array<number | null>(rows * cols).fill(null);
  const at = (r: number, c: number): number => r * cols + c;
  const same = (r: number, c: number): boolean => r > 0 && c > 0 && down[r - 1] === across[c - 1];

  /** one cheapest route, read from the start: down deletes, right inserts, diagonal keeps or replaces */
  const route = (): Cell[] => {
    let r = rows - 1;
    let c = cols - 1;
    const out: Cell[] = [{ r, c }];
    while (r > 0 || c > 0) {
      const step = same(r, c)
        ? WAYS[0]
        : WAYS.find(
            (w) =>
              r >= w.dr && c >= w.dc && values[at(r - w.dr, c - w.dc)]! + 1 === values[at(r, c)],
          )!;
      r -= step.dr;
      c -= step.dc;
      out.push({ r, c });
    }
    return out.reverse();
  };
  /** what the move into step `i` of a route does, or null when it keeps a letter */
  const edit = (trail: Cell[], i: number): string | null => {
    const from = trail[i - 1];
    if (!from) return null;
    const { r, c } = trail[i]!;
    if (r > from.r && c > from.c)
      return same(r, c) ? null : `replace ${down[r - 1]} with ${across[c - 1]}`;
    return r > from.r ? `delete ${down[r - 1]}` : `insert ${across[c - 1]}`;
  };

  const frame = (stage: string, readout: string[], cell: Cell | null = null): DpGridScene => {
    const states: Record<number, CellState> = {};
    values.forEach((v, i) => (states[i] = v === null ? "idle" : "visited"));
    let sources: DpGridScene["sources"] = [];
    if (cell) {
      const { r, c } = cell;
      sources = same(r, c)
        ? [{ r: r - 1, c: c - 1, chosen: true }]
        : WAYS.map((w) => ({
            r: r - w.dr,
            c: c - w.dc,
            chosen: values[at(r - w.dr, c - w.dc)]! + 1 === values[at(r, c)],
          }));
      for (const s of sources) states[at(s.r, s.c)] = "frontier";
      states[at(r, c)] = "active";
    }
    const trail = stage === "done" ? route() : [];
    trail.forEach((p, i) => {
      if (edit(trail, i) || i === trail.length - 1) states[at(p.r, p.c)] = "found";
    });
    return {
      kind: "scene",
      scene: "dp-grid",
      stage,
      rowLabels: ["∅", ...down],
      colLabels: ["∅", ...across],
      digits: 1,
      values: [...values],
      current: cell,
      sources,
      trail,
      readout,
      states,
    };
  };

  const show = (word: string): string => (word === "" ? "the empty word" : `"${word}"`);
  b.emit({
    frame: frame("setup", ["∅ = no letters"]),
    codeLine: 2,
    narration: `Each cell will hold the fewest edits that turn the start of ${show(down)} into the start of ${show(across)}.`,
    detail:
      "Rows are letters of the first word, columns are letters of the second. The answer for the whole words ends up in the bottom-right corner.",
    phase: "setup",
    isMilestone: true,
  });
  for (let r = 0; r < rows; r += 1) values[at(r, 0)] = r;
  for (let c = 0; c < cols; c += 1) values[c] = c;
  b.emit({
    frame: frame("seed", ["edges 0, 1, 2, ..."]),
    codeLine: 3,
    narration:
      "Reaching the empty word takes one delete per letter, and starting from it takes one insert per letter.",
    phase: "seed",
    isMilestone: true,
  });
  for (let r = 1; r < rows; r += 1) {
    for (let c = 1; c < cols; c += 1) {
      const a = down[r - 1]!;
      const z = across[c - 1]!;
      b.bump("cells filled");
      if (a === z) {
        const corner = values[at(r - 1, c - 1)]!;
        values[at(r, c)] = corner;
        b.emit({
          frame: frame("match", [`${a} = ${z}`, `copy ${corner}`], { r, c }),
          codeLine: 6,
          narration: `Row ${a} meets column ${z}: the letter already fits, so copy ${corner} from the diagonal for free.`,
          phase: "match",
          isMilestone: true,
        });
        continue;
      }
      const costs = WAYS.map((w) => values[at(r - w.dr, c - w.dc)]!);
      const least = Math.min(...costs);
      values[at(r, c)] = least + 1;
      const best = WAYS.filter((_, i) => costs[i] === least).map((w) => w.name);
      b.emit({
        frame: frame("edit", [`${a} ≠ ${z}`, `1 + min(${costs.join(", ")}) = ${least + 1}`], {
          r,
          c,
        }),
        codeLine: 7,
        narration: `${a} and ${z} differ: the cheapest neighbour is ${least} (${best
          .join(", ")
          .replace(/, (\w+)$/, " or $1")}), plus 1 edit makes ${least + 1}.`,
        detail:
          "The diagonal means replace, the cell above means delete, and the cell on the left means insert.",
        phase: "edit",
      });
    }
  }
  const answer = values[rows * cols - 1]!;
  const trail = route();
  const edits = trail.flatMap((_, i) => edit(trail, i) ?? []);
  b.emit({
    frame: frame("done", [`distance ${answer}`]),
    codeLine: 8,
    narration:
      answer === 0
        ? "The last cell holds 0: the words are already equal."
        : `The last cell holds ${answer}: ${show(down)} becomes ${show(across)} in ${answer} ${answer === 1 ? "edit" : "edits"}.`,
    ...(answer === 0
      ? {}
      : {
          detail: `Following the arrows from the top-left corner: ${edits.join(", ")}. Other routes can cost the same.`,
        }),
    phase: "done",
    isMilestone: true,
  });
  return b.finish("edit-distance", `"${down}", "${across}"`, `Edit distance = ${answer}`);
}

export const editDistanceModule: AlgorithmModule = {
  slug: "edit-distance",
  inputs: [
    { name: "word1", label: `Word 1 (up to ${MAX_DOWN} letters)`, kind: "text", default: "horse" },
    { name: "word2", label: `Word 2 (up to ${MAX_ACROSS} letters)`, kind: "text", default: "ros" },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const down = (raw["word1"] ?? "").trim();
    const across = (raw["word2"] ?? "").trim();
    if (!/^[a-z]*$/.test(down) || !/^[a-z]*$/.test(across))
      return { ok: false, error: "Use lowercase letters a to z in both words." };
    if (down.length > MAX_DOWN)
      return { ok: false, error: `Word 1 can have at most ${MAX_DOWN} letters.` };
    if (across.length > MAX_ACROSS)
      return { ok: false, error: `Word 2 can have at most ${MAX_ACROSS} letters.` };
    return { ok: true, parsed: { word1: down, word2: across } };
  },
  run,
  presets: [
    { label: "horse to ros", values: { word1: "horse", word2: "ros" } },
    { label: "cat to cut", values: { word1: "cat", word2: "cut" } },
    { label: "sunday to saturday", values: { word1: "sunday", word2: "saturday" } },
    { label: "Already equal", values: { word1: "abc", word2: "abc" } },
    { label: "From nothing", values: { word1: "", word2: "abc" } },
  ],
};

export default editDistanceModule;
