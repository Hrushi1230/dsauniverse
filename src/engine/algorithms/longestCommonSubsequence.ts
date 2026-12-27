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
  "function longestCommonSubsequence(text1, text2)",
  "  lcs <- table with one extra row and column, all 0",
  "  for each letter a of text1, i from 1",
  "    for each letter b of text2, j from 1",
  "      if a = b, lcs[i][j] <- lcs[i-1][j-1] + 1",
  "      else lcs[i][j] <- max(lcs[i-1][j], lcs[i][j-1])",
  "  return the last cell",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function longestCommonSubsequence(text1, text2) {",
    "  const m = text1.length, n = text2.length;",
    "  const lcs = Array.from({ length: m + 1 },",
    "    () => Array(n + 1).fill(0));",
    "  for (let i = 1; i <= m; i++) {",
    "    for (let j = 1; j <= n; j++) {",
    "      const up = lcs[i - 1][j];",
    "      const left = lcs[i][j - 1];",
    "      if (text1[i - 1] === text2[j - 1])",
    "        lcs[i][j] = lcs[i - 1][j - 1] + 1;",
    "      else lcs[i][j] = Math.max(up, left);",
    "    }",
    "  }",
    "  return lcs[m][n];",
    "}",
  ],
  ts: [
    "function longestCommonSubsequence(",
    "  text1: string, text2: string,",
    "): number {",
    "  const m = text1.length, n = text2.length;",
    "  const lcs = Array.from({ length: m + 1 },",
    "    () => Array<number>(n + 1).fill(0));",
    "  for (let i = 1; i <= m; i++) {",
    "    const above = lcs[i - 1]!, row = lcs[i]!;",
    "    for (let j = 1; j <= n; j++) {",
    "      if (text1[i - 1] === text2[j - 1])",
    "        row[j] = above[j - 1]! + 1;",
    "      else",
    "        row[j] = Math.max(above[j]!, row[j - 1]!);",
    "    }",
    "  }",
    "  return lcs[m]![n]!;",
    "}",
  ],
  py: [
    "def longest_common_subsequence(text1, text2):",
    "    m, n = len(text1), len(text2)",
    "    lcs = [[0] * (n + 1) for _ in range(m + 1)]",
    "    for i in range(1, m + 1):",
    "        for j in range(1, n + 1):",
    "            up, left = lcs[i-1][j], lcs[i][j-1]",
    "            if text1[i-1] == text2[j-1]:",
    "                lcs[i][j] = lcs[i-1][j-1] + 1",
    "            else:",
    "                lcs[i][j] = max(up, left)",
    "    return lcs[m][n]",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 3, 5, 6, 10, 11, 14],
  ts: [1, 5, 7, 9, 11, 13, 16],
  py: [1, 3, 4, 5, 8, 10, 11],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const down = parsed["text1"] as string;
  const across = parsed["text2"] as string;
  const rows = down.length + 1;
  const cols = across.length + 1;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const values: Array<number | null> = Array.from({ length: rows * cols }, (_, i) =>
    i < cols || i % cols === 0 ? 0 : null,
  );
  const at = (r: number, c: number): number => r * cols + c;
  const same = (r: number, c: number): boolean => r > 0 && c > 0 && down[r - 1] === across[c - 1];

  /** from the corner back to an edge, then turned round so it reads forwards */
  const route = (): Array<{ r: number; c: number }> => {
    let r = rows - 1;
    let c = cols - 1;
    const out = [{ r, c }];
    while (r > 0 && c > 0) {
      if (same(r, c)) {
        r -= 1;
        c -= 1;
      } else if (values[at(r - 1, c)]! >= values[at(r, c - 1)]!) r -= 1;
      else c -= 1;
      out.push({ r, c });
    }
    return out.reverse();
  };
  const isMatch = (trail: Array<{ r: number; c: number }>, i: number): boolean =>
    i > 0 &&
    same(trail[i]!.r, trail[i]!.c) &&
    trail[i - 1]!.r < trail[i]!.r &&
    trail[i - 1]!.c < trail[i]!.c;

  const frame = (
    stage: string,
    readout: string[],
    cell: { r: number; c: number } | null = null,
  ): DpGridScene => {
    const states: Record<number, CellState> = {};
    values.forEach((v, i) => (states[i] = v === null ? "idle" : "visited"));
    let sources: DpGridScene["sources"] = [];
    if (cell) {
      const { r, c } = cell;
      sources = same(r, c)
        ? [{ r: r - 1, c: c - 1, chosen: true }]
        : [
            { r: r - 1, c, chosen: values[at(r - 1, c)] === values[at(r, c)] },
            { r, c: c - 1, chosen: values[at(r, c - 1)] === values[at(r, c)] },
          ];
      for (const s of sources) states[at(s.r, s.c)] = "frontier";
      states[at(r, c)] = "active";
    }
    const trail = stage === "done" ? route() : [];
    trail.forEach((p, i) => {
      if (isMatch(trail, i) || i === trail.length - 1) states[at(p.r, p.c)] = "found";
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

  b.emit({
    frame: frame("setup", ["∅ = no letters yet"]),
    codeLine: 2,
    narration:
      "An empty text shares nothing with any other, so the first row and column are all 0.",
    detail:
      "Each cell answers a smaller question: how long is the best common subsequence of the letters down to this row and the letters up to this column?",
    phase: "setup",
    isMilestone: true,
  });
  for (let r = 1; r < rows; r += 1) {
    for (let c = 1; c < cols; c += 1) {
      const a = down[r - 1]!;
      const z = across[c - 1]!;
      const up = values[at(r - 1, c)]!;
      const left = values[at(r, c - 1)]!;
      const corner = values[at(r - 1, c - 1)]!;
      b.bump("cells filled");
      if (a === z) {
        values[at(r, c)] = corner + 1;
        b.bump("matches");
        b.emit({
          frame: frame("match", [`${a} = ${z}`, `${corner} + 1 = ${corner + 1}`], { r, c }),
          codeLine: 5,
          narration: `Row ${a} meets column ${z}: the letters match, so extend the diagonal, ${corner} + 1 = ${corner + 1}.`,
          detail:
            "The diagonal cell is the best answer without either of these two letters. Using them as a pair adds exactly one.",
          phase: "match",
          isMilestone: true,
        });
      } else {
        const keep = Math.max(up, left);
        values[at(r, c)] = keep;
        b.emit({
          frame: frame("differ", [`${a} ≠ ${z}`, `max(${up}, ${left}) = ${keep}`], { r, c }),
          codeLine: 6,
          narration:
            up === left
              ? `${a} and ${z} differ: above and left both hold ${up}, so carry ${up}.`
              : `${a} and ${z} differ: keep the larger neighbour, ${keep} from ${up > left ? "above" : "the left"}.`,
          phase: "differ",
        });
      }
    }
  }
  const answer = values[rows * cols - 1]!;
  const trail = route();
  const letters = trail.filter((_, i) => isMatch(trail, i)).map((p) => down[p.r - 1]!);
  b.emit({
    frame: frame("done", [`length ${answer}`, answer === 0 ? "nothing shared" : letters.join("")]),
    codeLine: 7,
    narration:
      answer === 0
        ? "The last cell holds 0: the two texts share no letters."
        : `The last cell holds ${answer}, and the diagonal arrows on the way there spell "${letters.join("")}".`,
    ...(answer === 0
      ? {}
      : {
          detail:
            "The question asks only for the length. The arrows are read back from the corner, and there can be other subsequences of the same length.",
        }),
    phase: "done",
    isMilestone: true,
  });
  return b.finish("longest-common-subsequence", `"${down}", "${across}"`, `LCS length = ${answer}`);
}

export const longestCommonSubsequenceModule: AlgorithmModule = {
  slug: "longest-common-subsequence",
  inputs: [
    { name: "text1", label: `Text 1 (1 to ${MAX_DOWN} letters)`, kind: "text", default: "abcde" },
    { name: "text2", label: `Text 2 (1 to ${MAX_ACROSS} letters)`, kind: "text", default: "ace" },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const down = (raw["text1"] ?? "").trim();
    const across = (raw["text2"] ?? "").trim();
    if (!/^[a-z]+$/.test(down) || !/^[a-z]+$/.test(across))
      return { ok: false, error: "Use lowercase letters a to z in both texts." };
    if (down.length > MAX_DOWN)
      return { ok: false, error: `Text 1 can have at most ${MAX_DOWN} letters.` };
    if (across.length > MAX_ACROSS)
      return { ok: false, error: `Text 2 can have at most ${MAX_ACROSS} letters.` };
    return { ok: true, parsed: { text1: down, text2: across } };
  },
  run,
  presets: [
    { label: "abcde and ace", values: { text1: "abcde", text2: "ace" } },
    { label: "Same text", values: { text1: "abc", text2: "abc" } },
    { label: "Nothing shared", values: { text1: "abc", text2: "def" } },
    { label: "Order matters", values: { text1: "stone", text2: "notes" } },
    { label: "One letter", values: { text1: "a", text2: "a" } },
  ],
};

export default longestCommonSubsequenceModule;
