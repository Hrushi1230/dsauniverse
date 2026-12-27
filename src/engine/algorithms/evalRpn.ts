import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  TowersScene,
  ValidationResult,
} from "@/engine/types";

export const MAX_TOKENS = 9;
const BIGGEST = 9999;

const PSEUDOCODE: string[] = [
  "function evalRPN(tokens)",
  "  stack <- []",
  "  for each token",
  "    if token is a number, push it",
  "    else b <- pop(); a <- pop()",
  "      push the result of a token b",
  "  return the only value left",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function evalRPN(tokens) {",
    "  const stack = [];",
    "  const apply = {",
    '    "+": (a, b) => a + b,',
    '    "-": (a, b) => a - b,',
    '    "*": (a, b) => a * b,',
    '    "/": (a, b) => Math.trunc(a / b),',
    "  };",
    "  for (const token of tokens) {",
    "    if (!(token in apply)) {",
    "      stack.push(Number(token));",
    "      continue;",
    "    }",
    "    const b = stack.pop(), a = stack.pop();",
    "    stack.push(apply[token](a, b));",
    "  }",
    "  return stack[0];",
    "}",
  ],
  ts: [
    "type Op = (a: number, b: number) => number;",
    "const apply: Record<string, Op> = {",
    '  "+": (a, b) => a + b,',
    '  "-": (a, b) => a - b,',
    '  "*": (a, b) => a * b,',
    '  "/": (a, b) => Math.trunc(a / b),',
    "};",
    "function evalRPN(tokens: string[]): number {",
    "  const stack: number[] = [];",
    "  for (const token of tokens) {",
    "    const op = apply[token];",
    "    if (!op) {",
    "      stack.push(Number(token));",
    "      continue;",
    "    }",
    "    const b = stack.pop()!, a = stack.pop()!;",
    "    stack.push(op(a, b));",
    "  }",
    "  return stack[0]!;",
    "}",
  ],
  py: [
    "def eval_rpn(tokens):",
    "    apply = {",
    '        "+": lambda a, b: a + b,',
    '        "-": lambda a, b: a - b,',
    '        "*": lambda a, b: a * b,',
    '        "/": lambda a, b: int(a / b),',
    "    }",
    "    stack = []",
    "    for token in tokens:",
    "        if token not in apply:",
    "            stack.append(int(token))",
    "        else:",
    "            b, a = stack.pop(), stack.pop()",
    "            stack.append(apply[token](a, b))",
    "    return stack[0]",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 9, 11, 14, 15, 17],
  ts: [8, 9, 10, 13, 16, 17, 19],
  py: [1, 8, 9, 11, 13, 14, 15],
};

const APPLY: Record<string, (a: number, b: number) => number> = {
  "+": (a, b) => a + b,
  "-": (a, b) => a - b,
  "*": (a, b) => a * b,
  "/": (a, b) => Math.trunc(a / b),
};
const WORD: Record<string, string> = {
  "+": "plus",
  "-": "minus",
  "*": "times",
  "/": "divided by",
};

interface Plate {
  id: string;
  value: number;
  from: "track" | "bench";
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const tokens = parsed["tokens"] as string[];
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const stack: Plate[] = [];
  let depth = 0;
  let deepest = 1;
  for (const t of tokens) {
    depth += t in APPLY ? -1 : 1;
    deepest = Math.max(deepest, depth);
  }

  const frame = (
    stage: string,
    at: number | null,
    readout: string,
    pair: [Plate, Plate] | null = null,
    lit?: string,
  ): TowersScene => {
    const done = stage === "done";
    const plates = [
      ...stack.map((p, level) => ({ ...p, tower: 0, level })),
      ...(pair ?? []).map((p, level) => ({ ...p, tower: -1, level })),
    ].map((p) => ({
      id: p.id,
      text: String(p.value),
      tower: p.tower,
      level: p.level,
      state: (done
        ? "found"
        : p.tower < 0
          ? "frontier"
          : p.id === lit
            ? "active"
            : "visited") as CellState,
      from: p.from,
    }));
    const track = tokens.map((text, i) => ({
      text,
      state: (done || (at !== null && i < at)
        ? "visited"
        : i === at
          ? "active"
          : "idle") as CellState,
    }));
    const states: Record<number, CellState> = {};
    [...track, ...plates].forEach((x, i) => (states[i] = x.state));
    return {
      kind: "scene",
      scene: "towers",
      stage,
      track,
      current: at,
      towers: [{ label: "stack", capacity: deepest }],
      plates,
      bench: pair ? { op: tokens[at!]! } : null,
      readout: [readout],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null, "read left to right"),
    codeLine: 2,
    narration:
      "Read the tokens from left to right; numbers wait on the stack until an operator needs them.",
    detail:
      "In this notation the operator comes after its two values. That is why no brackets are needed: the two most recent values are always the right ones.",
    phase: "setup",
    isMilestone: true,
  });
  tokens.forEach((token, i) => {
    const op = APPLY[token];
    if (!op) {
      const value = Number(token);
      stack.push({ id: `n${i}`, value, from: "track" });
      b.bump("numbers pushed");
      b.emit({
        frame: frame("push", i, `push ${value}`, null, `n${i}`),
        codeLine: 4,
        narration: `${value} is a number, so push it onto the stack.`,
        phase: "push",
      });
      return;
    }
    const right = stack.pop()!;
    const left = stack.pop()!;
    b.bump("operators applied");
    b.emit({
      frame: frame("take", i, `${left.value} ${token} ${right.value}`, [left, right]),
      codeLine: 5,
      narration: `${token} takes two plates: ${right.value} comes off first and goes right, ${left.value} goes left.`,
      detail:
        "The order matters for minus and division. The plate that was on top is the second value, not the first.",
      phase: "take",
    });
    // `+ 0` turns a negative zero into a plain one
    const value = op(left.value, right.value) + 0;
    stack.push({ id: `r${i}`, value, from: "bench" });
    const cut = token === "/" && left.value % right.value !== 0;
    b.emit({
      frame: frame("put", i, `${left.value} ${token} ${right.value} = ${value}`, null, `r${i}`),
      codeLine: 6,
      narration: `${left.value} ${WORD[token]} ${right.value} is ${value}${
        cut ? " after dropping the fraction" : ""
      }, so push ${value} back.`,
      phase: "put",
      isMilestone: true,
    });
  });
  const answer = stack[0]!.value;
  b.emit({
    frame: frame("done", null, `answer ${answer}`),
    codeLine: 7,
    narration: `All tokens are used and one plate is left: the answer is ${answer}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("evaluate-reverse-polish-notation", tokens.join(" "), `Value = ${answer}`);
}

export const evalRpnModule: AlgorithmModule = {
  slug: "evaluate-reverse-polish-notation",
  inputs: [
    {
      name: "tokens",
      label: `Tokens (up to ${MAX_TOKENS}, with spaces between)`,
      kind: "text",
      default: "4 13 5 / +",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const tokens = (raw["tokens"] ?? "").split(/[\s,]+/).filter((t) => t !== "");
    if (tokens.length === 0) return { ok: false, error: "Enter at least one number." };
    if (tokens.length > MAX_TOKENS)
      return { ok: false, error: `Use at most ${MAX_TOKENS} tokens.` };
    const stack: number[] = [];
    for (const token of tokens) {
      const op = APPLY[token];
      if (!op) {
        if (!/^-?\d+$/.test(token) || Math.abs(Number(token)) > 200)
          return {
            ok: false,
            error: `"${token}" is neither + - * / nor a whole number from -200 to 200.`,
          };
        stack.push(Number(token));
        continue;
      }
      if (stack.length < 2)
        return { ok: false, error: `"${token}" has fewer than two values in front of it.` };
      const right = stack.pop()!;
      const left = stack.pop()!;
      if (token === "/" && right === 0) return { ok: false, error: "That divides by zero." };
      const value = op(left, right);
      if (Math.abs(value) > BIGGEST)
        return { ok: false, error: `A step goes past ${BIGGEST}, too wide for a plate.` };
      stack.push(value + 0);
    }
    if (stack.length !== 1)
      return { ok: false, error: `${stack.length} values would be left over. Add an operator.` };
    return {
      ok: true,
      parsed: { tokens: tokens.map((t) => (t in APPLY ? t : String(Number(t) + 0))) },
    };
  },
  run,
  cost: { time: "O(n)", space: "O(n)" },
  presets: [
    { label: "4 + 13 / 5", values: { tokens: "4 13 5 / +" } },
    { label: "(2 + 1) * 3", values: { tokens: "2 1 + 3 *" } },
    { label: "Order matters: 3 - 10", values: { tokens: "3 10 -" } },
    { label: "Stack of four", values: { tokens: "8 6 4 2 / - *" } },
  ],
};

export default evalRpnModule;
