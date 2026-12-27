import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  StripScene,
  ValidationResult,
} from "@/engine/types";

/** 12 brackets keep the strip and the stack beside its label readable on a 290 px canvas. */
export const MAX_BRACKETS = 12;

const PSEUDOCODE: string[] = [
  "function isValid(s)",
  "  stack <- empty",
  "  for each bracket c in s",
  "    if c is an opening bracket",
  "      push c onto the stack",
  "    else if the top of the stack is not the partner of c",
  "      return false",
  "    else pop the stack",
  "  return whether the stack is empty",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function isValid(s) {",
    '  const partner = { ")": "(", "]": "[", "}": "{" };',
    "  const stack = [];",
    "  for (const c of s) {",
    "    if (!partner[c]) {",
    "      stack.push(c);",
    "    } else if (stack.at(-1) !== partner[c]) {",
    "      return false;",
    "    } else {",
    "      stack.pop();",
    "    }",
    "  }",
    "  return stack.length === 0;",
    "}",
  ],
  ts: [
    "function isValid(s: string): boolean {",
    '  const partner: Record<string, string> = { ")": "(", "]": "[", "}": "{" };',
    "  const stack: string[] = [];",
    "  for (const c of s) {",
    "    if (!partner[c]) {",
    "      stack.push(c);",
    "    } else if (stack.at(-1) !== partner[c]) {",
    "      return false;",
    "    } else {",
    "      stack.pop();",
    "    }",
    "  }",
    "  return stack.length === 0;",
    "}",
  ],
  py: [
    "def is_valid(s):",
    '    partner = {")": "(", "]": "[", "}": "{"}',
    "    stack = []",
    "    for c in s:",
    "        if c not in partner:",
    "            stack.append(c)",
    "        elif not stack or stack[-1] != partner[c]:",
    "            return False",
    "        else:",
    "            stack.pop()",
    "    return not stack",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 3, 4, 5, 6, 7, 8, 10, 13],
  ts: [1, 3, 4, 5, 6, 7, 8, 10, 13],
  py: [1, 3, 4, 5, 6, 7, 8, 10, 11],
};

const PARTNER: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const s = parsed["s"] as string;
  const n = s.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  /** indices of open brackets still waiting, bottom first */
  const stack: number[] = [];
  const pairs: Array<{ from: number; to: number }> = [];

  const frame = (
    stage: string,
    now: number | null,
    link: StripScene["arcs"][number] | null = null,
    wrong: number[] = [],
  ): StripScene => {
    const states: Record<number, CellState> = {};
    for (let i = 0; i < n; i += 1) {
      if (wrong.includes(i)) states[i] = "compare";
      else if (i === now) states[i] = "active";
      else if (stack.includes(i)) states[i] = "frontier";
      else if (pairs.some((p) => p.from === i || p.to === i)) states[i] = "visited";
      else states[i] = "idle";
    }
    return {
      kind: "scene",
      scene: "strip",
      stage,
      noun: "Brackets",
      cells: [...s],
      indexBase: 0,
      lanes: ["now"],
      pointers: now === null ? [] : [{ name: "now", index: now }],
      lens: null,
      arcs: [...pairs.map((p) => ({ ...p, tone: "match" as const })), ...(link ? [link] : [])],
      tray: {
        label: "stack",
        capacity: n,
        items: stack.map((at) => ({
          at,
          text: s[at]!,
          state: wrong.includes(at) ? ("compare" as const) : ("frontier" as const),
        })),
      },
      readout: [{ text: `open ${stack.length}` }, { text: `closed pairs ${pairs.length}` }],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null),
    codeLine: 2,
    narration: "The stack starts empty; it will hold every open bracket that still needs closing.",
    detail:
      "The bracket opened last must be closed first. A stack gives back the last thing you put in, so its top is always the bracket that must close next.",
    phase: "setup",
    isMilestone: true,
  });

  const fail = (narration: string, now: number | null, wrong: number[], codeLine: number): void => {
    const top = wrong.length === 2 && now !== null ? wrong[0]! : null;
    b.emit({
      frame: frame(
        "done",
        now,
        top === null ? null : { from: top, to: now!, tone: "clash" },
        wrong,
      ),
      codeLine,
      narration,
      phase: "done",
      isMilestone: true,
    });
  };

  for (let i = 0; i < n; i += 1) {
    const c = s[i]!;
    b.bump("brackets read");
    const need = PARTNER[c];
    if (need === undefined) {
      stack.push(i);
      b.bump("pushes");
      b.emit({
        frame: frame("push", i),
        codeLine: 5,
        narration: `"${c}" at index ${i} opens, so push it: it is now the top of the stack.`,
        phase: "push",
      });
      continue;
    }

    const top = stack[stack.length - 1];
    if (top === undefined) {
      fail(
        `"${c}" at index ${i} closes, but the stack is empty, so nothing is open for it: return false.`,
        i,
        [i],
        7,
      );
      return b.finish("valid-parentheses", `"${s}"`, "false");
    }
    b.emit({
      frame: frame("check", i, { from: top, to: i, tone: "live" }),
      codeLine: 6,
      narration: `"${c}" at index ${i} can only close "${need}", and the top of the stack is "${s[top]}" from index ${top}.`,
      phase: "check",
    });
    if (s[top] !== need) {
      fail(
        `"${s[top]}" must be closed before anything outside it, and "${c}" is the wrong shape: return false.`,
        i,
        [top, i],
        7,
      );
      return b.finish("valid-parentheses", `"${s}"`, "false");
    }
    stack.pop();
    pairs.push({ from: top, to: i });
    b.bump("pops");
    b.emit({
      frame: frame("pop", i),
      codeLine: 8,
      narration: `They are partners, so pop "${s[top]}": index ${top} and index ${i} are a closed pair.`,
      phase: "pop",
      isMilestone: true,
    });
  }

  const ok = stack.length === 0;
  if (ok) {
    b.emit({
      frame: frame("done", null),
      codeLine: 9,
      narration: "Every bracket has been read and the stack is empty, so everything closed: true.",
      phase: "done",
      isMilestone: true,
    });
  } else {
    fail(
      stack.length === 1
        ? `Every bracket has been read, but "${s[stack[0]!]}" from index ${stack[0]} is still open: return false.`
        : `Every bracket has been read, but ${stack.length} are still open on the stack: return false.`,
      null,
      [...stack],
      9,
    );
  }
  return b.finish("valid-parentheses", `"${s}"`, ok ? "true" : "false");
}

export const validParenthesesModule: AlgorithmModule = {
  slug: "valid-parentheses",
  inputs: [
    {
      name: "s",
      label: `Brackets (1 to ${MAX_BRACKETS})`,
      kind: "text",
      default: "{[()]}()",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const s = (raw["s"] ?? "").trim();
    if (s.length === 0) return { ok: false, error: "Enter at least one bracket." };
    const bad = [...s].find((c) => !"()[]{}".includes(c));
    if (bad !== undefined) {
      return { ok: false, error: `Use only the brackets ( ) [ ] { }, not "${bad}".` };
    }
    if (s.length > MAX_BRACKETS) {
      return {
        ok: false,
        error: `That is ${s.length} brackets. Use at most ${MAX_BRACKETS} so each stays readable.`,
      };
    }
    return { ok: true, parsed: { s } };
  },
  run,
  cost: { time: "O(n)", space: "O(n)" },
  presets: [
    { label: "Nested, then side by side", values: { s: "{[()]}()" } },
    { label: "Wrong order", values: { s: "([)]" } },
    { label: "Side by side", values: { s: "()[]{}" } },
    { label: "Closes too early", values: { s: "())(" } },
    { label: "Never closed", values: { s: "{[]" } },
    { label: "Deep nesting", values: { s: "((([[{}]])))" } },
  ],
};

export default validParenthesesModule;
