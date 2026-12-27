import { StepBuilder } from "@/engine/builder";
import {
  MAX_CALLS,
  MAX_DEPTH,
  parseCalls,
  showCall,
  type Call,
} from "@/engine/algorithms/callInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  TowersScene,
  ValidationResult,
} from "@/engine/types";

const PSEUDOCODE: string[] = [
  "stack <- empty list; the top is its end",
  "push(x): add x at the end",
  "pop():   remove the end and return it",
  "peek():  return the end, leave it there",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "class Stack {",
    "  items = [];",
    "  push(x) {",
    "    this.items.push(x);",
    "  }",
    "  pop() {",
    "    return this.items.pop();",
    "  }",
    "  peek() {",
    "    return this.items.at(-1);",
    "  }",
    "}",
  ],
  ts: [
    "class Stack {",
    "  private items: number[] = [];",
    "  push(x: number): void {",
    "    this.items.push(x);",
    "  }",
    "  pop(): number | undefined {",
    "    return this.items.pop();",
    "  }",
    "  peek(): number | undefined {",
    "    return this.items.at(-1);",
    "  }",
    "}",
  ],
  py: [
    "class Stack:",
    "    def __init__(self):",
    "        self.items = []",
    "    def push(self, x):",
    "        self.items.append(x)",
    "    def pop(self):",
    "        return self.items.pop()",
    "    def peek(self):",
    "        return self.items[-1]",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [2, 4, 7, 10],
  ts: [2, 4, 7, 10],
  py: [3, 5, 7, 9],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const calls = parsed["ops"] as Call[];
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const stack: Array<{ id: string; value: number }> = [];
  const answers: Array<number | null> = calls.map(() => null);
  let tallest = 1;
  calls.reduce((size, c) => {
    const now = size + (c.name === "push" ? 1 : c.name === "pop" ? -1 : 0);
    tallest = Math.max(tallest, now);
    return now;
  }, 0);

  const frame = (stage: string, at: number | null): TowersScene => {
    const plates = stack.map((p, level) => ({
      id: p.id,
      text: String(p.value),
      tower: 0,
      level,
      state: (level === stack.length - 1 && stage === "push"
        ? "active"
        : level === stack.length - 1 && stage === "peek"
          ? "found"
          : "visited") as CellState,
      from: "track" as const,
    }));
    const track = calls.map((c, i) => ({
      text: showCall(c),
      sub: answers[i] === null ? "" : String(answers[i]),
      shown: answers[i] !== null,
      state: (i === at
        ? "active"
        : stage === "done" || (at !== null && i < at)
          ? "visited"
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
      towers: [{ label: "stack", capacity: tallest }],
      plates,
      mark: "top",
      readout: [stack.length === 0 ? "empty" : `size ${stack.length}`],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null),
    codeLine: 1,
    narration: "The stack starts empty, and values will only ever enter and leave at the top.",
    detail:
      "Picture a pile of plates. You put a plate on top and you take the top plate off. The one at the bottom has to wait for everything above it.",
    phase: "setup",
    isMilestone: true,
  });
  calls.forEach((c, i) => {
    b.bump("calls");
    if (c.name === "push") {
      const under = stack[stack.length - 1];
      stack.push({ id: `p${i}`, value: c.value! });
      b.emit({
        frame: frame("push", i),
        codeLine: 2,
        narration: under
          ? `push ${c.value}: ${c.value} lands on top of ${under.value} and is the new top.`
          : `push ${c.value}: the stack was empty, so ${c.value} is both the bottom and the top.`,
        phase: "push",
        isMilestone: true,
      });
      return;
    }
    if (c.name === "peek") {
      const top = stack[stack.length - 1]!;
      answers[i] = top.value;
      b.emit({
        frame: frame("peek", i),
        codeLine: 4,
        narration: `peek returns the top, ${top.value}, and leaves it where it is.`,
        phase: "peek",
        isMilestone: true,
      });
      return;
    }
    const gone = stack.pop()!;
    answers[i] = gone.value;
    const now = stack[stack.length - 1];
    b.emit({
      frame: frame("pop", i),
      codeLine: 3,
      narration: now
        ? `pop takes ${gone.value} off and returns it, so ${now.value} is the top again.`
        : `pop takes ${gone.value} off and returns it, and the stack is empty.`,
      detail:
        "The last value in is the first one out. Nothing below the top had to move, so the cost does not depend on how tall the stack is.",
      phase: "pop",
      isMilestone: true,
    });
  });
  b.emit({
    frame: frame("done", null),
    codeLine: 1,
    narration: "Every call touched only the top, so each one took the same short time.",
    phase: "done",
    isMilestone: true,
  });
  const returned = answers.filter((a) => a !== null);
  return b.finish(
    "stack-basics",
    calls.map(showCall).join(", "),
    `Returned: ${returned.join(", ") || "nothing"}`,
  );
}

export const stackBasicsModule: AlgorithmModule = {
  slug: "stack-basics",
  inputs: [
    {
      name: "ops",
      label: `Calls: push, pop, peek (up to ${MAX_CALLS}, at most ${MAX_DEPTH} values stored)`,
      kind: "text",
      default: "push 3, push 8, push 5, peek, pop, pop, push 1",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseCalls(raw["ops"] ?? "", {
      grows: "push",
      shrinks: "pop",
      needs: ["pop", "peek"],
      others: [],
    });
    return list.ok ? { ok: true, parsed: { ops: list.calls } } : list;
  },
  run,
  presets: [
    {
      label: "Push, peek and pop",
      values: { ops: "push 3, push 8, push 5, peek, pop, pop, push 1" },
    },
    {
      label: "Out in reverse order",
      values: { ops: "push 1, push 2, push 3, push 4, pop, pop, pop, pop" },
    },
    {
      label: "Tallest stack",
      values: { ops: "push 10, push 20, push 30, push 40, push 50, peek" },
    },
    { label: "Empty and start again", values: { ops: "push 7, pop, push 9, peek" } },
  ],
};

export default stackBasicsModule;
