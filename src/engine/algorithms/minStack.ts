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
  "push(x): put x on values",
  "         put min(x, top of mins) on mins",
  "pop():   take the top off values and off mins",
  "top():   return the top of values",
  "getMin(): return the top of mins",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "class MinStack {",
    "  constructor() {",
    "    this.values = [];",
    "    this.mins = [];",
    "  }",
    "  push(x) {",
    "    this.values.push(x);",
    "    const min = this.mins.at(-1) ?? x;",
    "    this.mins.push(Math.min(x, min));",
    "  }",
    "  pop() {",
    "    this.values.pop();",
    "    this.mins.pop();",
    "  }",
    "  top() {",
    "    return this.values.at(-1);",
    "  }",
    "  getMin() {",
    "    return this.mins.at(-1);",
    "  }",
    "}",
  ],
  ts: [
    "class MinStack {",
    "  private values: number[] = [];",
    "  private mins: number[] = [];",
    "  push(x: number): void {",
    "    this.values.push(x);",
    "    const min = this.mins.at(-1) ?? x;",
    "    this.mins.push(Math.min(x, min));",
    "  }",
    "  pop(): void {",
    "    this.values.pop();",
    "    this.mins.pop();",
    "  }",
    "  top(): number {",
    "    return this.values.at(-1)!;",
    "  }",
    "  getMin(): number {",
    "    return this.mins.at(-1)!;",
    "  }",
    "}",
  ],
  py: [
    "class MinStack:",
    "    def __init__(self):",
    "        self.values = []",
    "        self.mins = []",
    "    def push(self, x):",
    "        self.values.append(x)",
    "        low = self.mins[-1] if self.mins else x",
    "        self.mins.append(min(x, low))",
    "    def pop(self):",
    "        self.values.pop()",
    "        self.mins.pop()",
    "    def top(self):",
    "        return self.values[-1]",
    "    def getMin(self):",
    "        return self.mins[-1]",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [7, 9, 12, 16, 19],
  ts: [5, 7, 10, 14, 17],
  py: [6, 8, 10, 13, 15],
};

interface Plate {
  id: string;
  value: number;
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const calls = parsed["ops"] as Call[];
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const values: Plate[] = [];
  const mins: Plate[] = [];
  /* replay once to know every answer and the tallest moment */
  const answers: Array<number | null> = [];
  let deepest = 1;
  {
    const s: number[] = [];
    for (const c of calls) {
      if (c.name === "push") s.push(c.value!);
      if (c.name === "pop") s.pop();
      answers.push(
        c.name === "top" ? s[s.length - 1]! : c.name === "getMin" ? Math.min(...s) : null,
      );
      deepest = Math.max(deepest, s.length);
    }
  }

  const frame = (stage: string, at: number | null, lit: string[] = []): TowersScene => {
    const plates = [values, mins].flatMap((stack, tower) =>
      stack.map((p, level) => ({
        id: p.id,
        text: String(p.value),
        tower,
        level,
        state: (lit.includes(p.id)
          ? stage === "read"
            ? "found"
            : "active"
          : tower === 0
            ? "visited"
            : "frontier") as CellState,
        from: "track" as const,
      })),
    );
    const track = calls.map((c, i) => ({
      text: showCall(c),
      sub: answers[i] === null ? "" : String(answers[i]),
      shown: at === null ? stage === "done" : i < at || (i === at && stage === "read"),
      state: (at === null
        ? stage === "done"
          ? "visited"
          : "idle"
        : i < at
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
      towers: [
        { label: "values", capacity: deepest },
        { label: "mins", capacity: deepest },
      ],
      plates,
      readout:
        mins.length === 0
          ? ["empty"]
          : [`top ${values[values.length - 1]!.value}`, `min ${mins[mins.length - 1]!.value}`],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null),
    codeLine: 1,
    narration:
      "Two stacks work side by side: one for the values, one for the smallest value so far.",
    detail:
      "Remembering only one minimum is not enough. When it is popped, the minimum before it has to come back, and the second stack has kept it.",
    phase: "setup",
    isMilestone: true,
  });
  calls.forEach((c, i) => {
    b.bump("calls");
    if (c.name === "push") {
      const x = c.value!;
      const before = mins[mins.length - 1]?.value;
      values.push({ id: `v${i}`, value: x });
      b.emit({
        frame: frame("push", i, [`v${i}`]),
        codeLine: 1,
        narration: `push ${x}: put ${x} on top of values.`,
        phase: "push",
      });
      const low = Math.min(x, before ?? x);
      mins.push({ id: `m${i}`, value: low });
      b.emit({
        frame: frame("mins", i, [`m${i}`]),
        codeLine: 2,
        narration:
          before === undefined
            ? `mins was empty, so ${x} is the smallest value so far.`
            : x < before
              ? `${x} is smaller than ${before}, so ${x} is the new minimum.`
              : x === before
                ? `${x} equals the minimum, so put ${before} on mins once more.`
                : `${x} is not smaller than ${before}, so put ${before} on mins again.`,
        phase: "mins",
        isMilestone: true,
      });
      return;
    }
    if (c.name === "pop") {
      const gone = values.pop()!;
      const old = mins.pop()!;
      const now = mins[mins.length - 1]?.value;
      b.emit({
        frame: frame("pop", i),
        codeLine: 3,
        narration:
          now === undefined
            ? `pop removes ${gone.value} and its minimum, and both stacks are empty again.`
            : `pop removes ${gone.value} and one plate from mins, so the minimum is ${
                now === old.value ? "still" : "back to"
              } ${now}.`,
        phase: "pop",
        isMilestone: true,
      });
      return;
    }
    const min = c.name === "getMin";
    const plate = (min ? mins : values)[values.length - 1]!;
    b.emit({
      frame: frame("read", i, [plate.id]),
      codeLine: min ? 5 : 4,
      narration: min
        ? `getMin reads the top of mins: ${plate.value}, without searching.`
        : `top reads the top of values: ${plate.value}.`,
      phase: "read",
      isMilestone: true,
    });
  });
  b.emit({
    frame: frame("done", null),
    codeLine: 5,
    narration: "Every call touched only the tops of the stacks, so each one took constant time.",
    phase: "done",
    isMilestone: true,
  });
  return b.finish(
    "min-stack",
    calls.map(showCall).join(", "),
    `[${answers.map(String).join(", ")}]`,
  );
}

export const minStackModule: AlgorithmModule = {
  slug: "min-stack",
  inputs: [
    {
      name: "ops",
      label: `Calls (up to ${MAX_CALLS}, at most ${MAX_DEPTH} values stored)`,
      kind: "text",
      default: "push -2, push 0, push -3, getMin, pop, top, getMin",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseCalls(raw["ops"] ?? "", {
      grows: "push",
      shrinks: "pop",
      needs: ["pop", "top", "getMin"],
      others: [],
    });
    return list.ok ? { ok: true, parsed: { ops: list.calls } } : list;
  },
  run,
  cost: { time: "O(1)", space: "O(n)" },
  presets: [
    {
      label: "The minimum comes back",
      values: { ops: "push -2, push 0, push -3, getMin, pop, top, getMin" },
    },
    {
      label: "Same minimum twice",
      values: { ops: "push 4, push 1, push 1, pop, getMin, pop, getMin" },
    },
    { label: "Growing values", values: { ops: "push 1, push 2, push 3, getMin, top" } },
  ],
};

export default minStackModule;
