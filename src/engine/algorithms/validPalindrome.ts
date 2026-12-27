import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  StripScene,
  ValidationResult,
} from "@/engine/types";

/** 16 characters keep every cell and its number readable on a 290 px phone canvas. */
export const MAX_CHARS = 16;

const PSEUDOCODE: string[] = [
  "function isPalindrome(s)",
  "  l <- 0; r <- length(s) - 1",
  "  while l < r",
  "    if s[l] is not a letter or digit: l <- l + 1",
  "    else if s[r] is not a letter or digit: r <- r - 1",
  "    else if lower(s[l]) != lower(s[r])",
  "      return false",
  "    else l <- l + 1; r <- r - 1",
  "  return true",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function isPalindrome(s) {",
    "  const ok = (c) => /[a-z0-9]/i.test(c);",
    "  const low = (c) => c.toLowerCase();",
    "  let l = 0, r = s.length - 1;",
    "  while (l < r) {",
    "    if (!ok(s[l])) l++;",
    "    else if (!ok(s[r])) r--;",
    "    else if (low(s[l]) !== low(s[r])) {",
    "      return false;",
    "    } else { l++; r--; }",
    "  }",
    "  return true;",
    "}",
  ],
  ts: [
    "function isPalindrome(s: string): boolean {",
    "  const ok = (c: string) => /[a-z0-9]/i.test(c);",
    "  const low = (c: string) => c.toLowerCase();",
    "  let l = 0, r = s.length - 1;",
    "  while (l < r) {",
    "    if (!ok(s[l])) l++;",
    "    else if (!ok(s[r])) r--;",
    "    else if (low(s[l]) !== low(s[r])) {",
    "      return false;",
    "    } else { l++; r--; }",
    "  }",
    "  return true;",
    "}",
  ],
  py: [
    "def is_palindrome(s):",
    "    l, r = 0, len(s) - 1",
    "    while l < r:",
    "        if not s[l].isalnum():",
    "            l += 1",
    "        elif not s[r].isalnum():",
    "            r -= 1",
    "        elif s[l].lower() != s[r].lower():",
    "            return False",
    "        else:",
    "            l, r = l + 1, r - 1",
    "    return True",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 4, 5, 6, 7, 8, 9, 10, 12],
  ts: [1, 4, 5, 6, 7, 8, 9, 10, 12],
  py: [1, 2, 3, 5, 7, 8, 9, 11, 12],
};

const isAlnum = (c: string): boolean => /[a-z0-9]/i.test(c);
const name = (c: string): string => (c === " " ? "a space" : `"${c}"`);

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const s = parsed["s"] as string;
  const n = s.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  let l = 0;
  let r = n - 1;
  const pairs: Array<{ from: number; to: number }> = [];
  const skipped = new Set<number>();

  const frame = (stage: string): StripScene => {
    const done = stage === "done";
    const states: Record<number, CellState> = {};
    for (let i = 0; i < n; i += 1) {
      const paired = pairs.some((p) => p.from === i || p.to === i);
      if (stage === "differ" && (i === l || i === r)) states[i] = "compare";
      else if (skipped.has(i)) states[i] = "excluded";
      else if (paired) states[i] = done ? "found" : "visited";
      else if (!done && (i === l || i === r)) states[i] = "active";
      else states[i] = "idle";
    }
    const looking = stage === "match" || stage === "differ";
    const count = pairs.length;
    return {
      kind: "scene",
      scene: "strip",
      stage,
      noun: "Text",
      cells: [...s],
      indexBase: 0,
      lanes: ["l", "r"],
      pointers: done
        ? []
        : [
            { name: "l", index: l },
            { name: "r", index: r },
          ],
      lens: null,
      arcs: [
        ...pairs.map((p) => ({ ...p, tone: "match" as const })),
        ...(stage === "match" ? [{ from: l, to: r, tone: "live" as const }] : []),
        ...(stage === "differ" ? [{ from: l, to: r, tone: "clash" as const }] : []),
      ],
      tray: null,
      readout: [
        { text: `matched pairs ${count}` },
        ...(looking
          ? [
              {
                text: `${s[l]!.toLowerCase()} ${stage === "match" ? "=" : "≠"} ${s[r]!.toLowerCase()}`,
              },
            ]
          : []),
      ],
      states,
    };
  };

  b.emit({
    frame: frame("setup"),
    codeLine: 2,
    narration:
      n === 1
        ? "The text has one character, so l and r already stand on the same place."
        : "Put l on the first character and r on the last; they will walk toward each other.",
    detail:
      "A palindrome reads the same from both ends, so its first letter must equal its last, its second must equal its second last, and so on. Spaces, punctuation and capital letters do not count.",
    phase: "setup",
    isMilestone: true,
  });

  let same = true;
  while (l < r) {
    const a = s[l]!;
    const z = s[r]!;
    if (!isAlnum(a) || !isAlnum(z)) {
      const leftSide = !isAlnum(a);
      const at = leftSide ? l : r;
      skipped.add(at);
      if (leftSide) l += 1;
      else r -= 1;
      b.bump("characters skipped");
      b.emit({
        frame: frame("skip"),
        codeLine: leftSide ? 4 : 5,
        narration: `Index ${at} holds ${name(s[at]!)}, not a letter or digit, so skip it and move ${leftSide ? "l" : "r"} to index ${leftSide ? l : r}.`,
        phase: "skip",
      });
      continue;
    }
    b.bump("pairs compared");
    if (a.toLowerCase() !== z.toLowerCase()) {
      same = false;
      b.emit({
        frame: frame("differ"),
        codeLine: 6,
        narration: `"${a}" at index ${l} and "${z}" at index ${r} are different, so the two ends do not mirror each other.`,
        detail: "One broken pair is enough. The characters in between no longer matter.",
        phase: "differ",
        isMilestone: true,
      });
      break;
    }
    b.emit({
      frame: frame("match"),
      codeLine: 6,
      narration:
        a === z
          ? `"${a}" at index ${l} and "${z}" at index ${r} are the same.`
          : `"${a}" at index ${l} and "${z}" at index ${r} are the same letter once capitals are ignored.`,
      phase: "match",
    });
    pairs.push({ from: l, to: r });
    l += 1;
    r -= 1;
    b.emit({
      frame: frame("inward"),
      codeLine: 8,
      narration:
        l < r
          ? `Keep that pair and step both pointers inward, to index ${l} and index ${r}.`
          : l === r
            ? `Keep that pair and step inward: l and r meet at index ${l}, so nothing is left to compare.`
            : "Keep that pair and step inward: l and r have passed each other, so every pair is checked.",
      phase: "inward",
    });
  }

  const count = pairs.length;
  b.emit({
    // a failed run keeps its broken pair on screen; that pair is the whole answer
    frame: same ? frame("done") : { ...frame("differ"), stage: "done" },
    codeLine: same ? 9 : 7,
    narration: same
      ? count === 0
        ? "No two letters or digits were left to disagree, so the answer is true."
        : `${count === 1 ? "The only pair" : `All ${count} pairs`} matched, so the text is a palindrome: true.`
      : `Return false: "${s[l]}" is not "${s[r]}", so the text is not a palindrome.`,
    phase: "done",
    isMilestone: true,
  });

  return b.finish("valid-palindrome", `"${s}"`, same ? "true" : "false");
}

export const validPalindromeModule: AlgorithmModule = {
  slug: "valid-palindrome",
  inputs: [
    {
      name: "s",
      label: `Text (1 to ${MAX_CHARS} characters)`,
      kind: "text",
      default: "Step on no pets",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const s = raw["s"] ?? "";
    if (s.length === 0) return { ok: false, error: "Enter at least one character." };
    if (s.length > MAX_CHARS) {
      return {
        ok: false,
        error: `That is ${s.length} characters. Use at most ${MAX_CHARS} so every letter stays readable.`,
      };
    }
    if (!/^[ -~]*$/.test(s)) {
      return { ok: false, error: "Use only plain English letters, digits, symbols and spaces." };
    }
    return { ok: true, parsed: { s } };
  },
  run,
  presets: [
    { label: "A real palindrome", values: { s: "Step on no pets" } },
    { label: "Not a palindrome", values: { s: "race a car" } },
    { label: "Lots to skip", values: { s: "No 'x' in Nixon" } },
    { label: "Digit against letter", values: { s: "0P" } },
    { label: "Symbol in the middle", values: { s: "ab_a" } },
    { label: "Only punctuation", values: { s: ".," } },
  ],
};

export default validPalindromeModule;
