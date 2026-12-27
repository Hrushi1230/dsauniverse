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
  "push(x): put x on in",
  "pour(): if out is empty,",
  "          move every plate from in to out",
  "pop():   pour(); take the top off out",
  "peek():  pour(); return the top of out",
  "empty(): return true if in and out are both empty",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "class MyQueue {",
    "  constructor() {",
    "    this.in = [];",
    "    this.out = [];",
    "  }",
    "  push(x) {",
    "    this.in.push(x);",
    "  }",
    "  pour() {",
    "    if (this.out.length > 0) return;",
    "    while (this.in.length > 0)",
    "      this.out.push(this.in.pop());",
    "  }",
    "  pop() {",
    "    this.pour();",
    "    return this.out.pop();",
    "  }",
    "  peek() {",
    "    this.pour();",
    "    return this.out.at(-1);",
    "  }",
    "  empty() {",
    "    return this.in.length === 0 &&",
    "      this.out.length === 0;",
    "  }",
    "}",
  ],
  ts: [
    "class MyQueue {",
    "  private in: number[] = [];",
    "  private out: number[] = [];",
    "  push(x: number): void {",
    "    this.in.push(x);",
    "  }",
    "  private pour(): void {",
    "    if (this.out.length > 0) return;",
    "    while (this.in.length > 0)",
    "      this.out.push(this.in.pop()!);",
    "  }",
    "  pop(): number {",
    "    this.pour();",
    "    return this.out.pop()!;",
    "  }",
    "  peek(): number {",
    "    this.pour();",
    "    return this.out.at(-1)!;",
    "  }",
    "  empty(): boolean {",
    "    return this.in.length === 0 &&",
    "      this.out.length === 0;",
    "  }",
    "}",
  ],
  py: [
    "class MyQueue:",
    "    def __init__(self):",
    "        self.inbox = []",
    "        self.out = []",
    "    def push(self, x):",
    "        self.inbox.append(x)",
    "    def pour(self):",
    "        if not self.out:",
    "            while self.inbox:",
    "                self.out.append(self.inbox.pop())",
    "    def pop(self):",
    "        self.pour()",
    "        return self.out.pop()",
    "    def peek(self):",
    "        self.pour()",
    "        return self.out[-1]",
    "    def empty(self):",
    "        return not self.inbox and not self.out",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [7, 10, 12, 16, 20, 23],
  ts: [5, 8, 10, 14, 18, 21],
  py: [6, 8, 10, 13, 16, 18],
};

interface Plate {
  id: string;
  value: number;
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const calls = parsed["ops"] as Call[];
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const inbox: Plate[] = [];
  const out: Plate[] = [];
  /* replay on a plain queue to know every answer and how much is ever stored */
  const answers: Array<number | boolean | null> = [];
  let most = 1;
  {
    const q: number[] = [];
    for (const c of calls) {
      if (c.name === "push") q.push(c.value!);
      answers.push(c.name === "push" ? null : c.name === "empty" ? q.length === 0 : q[0]!);
      if (c.name === "pop") q.shift();
      most = Math.max(most, q.length);
    }
  }

  const frame = (
    stage: string,
    at: number | null,
    lit: string[] = [],
    told = false,
  ): TowersScene => {
    const plates = [inbox, out].flatMap((stack, tower) =>
      stack.map((p, level) => ({
        id: p.id,
        text: String(p.value),
        tower,
        level,
        state: (lit.includes(p.id)
          ? stage === "peek"
            ? "found"
            : "active"
          : tower === 0
            ? "frontier"
            : "visited") as CellState,
        from: "track" as const,
      })),
    );
    const track = calls.map((c, i) => ({
      text: showCall(c),
      sub: answers[i] === null ? "" : String(answers[i]),
      shown: at === null ? stage === "done" : i < at || (i === at && told),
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
    const top = out[out.length - 1];
    // halfway through a pour, the oldest plate is still at the bottom of `in`
    const first = stage === "pour" ? (inbox[0] ?? top) : (top ?? inbox[0]);
    return {
      kind: "scene",
      scene: "towers",
      stage,
      track,
      current: at,
      towers: [
        { label: "in", capacity: most },
        { label: "out", capacity: most },
      ],
      plates,
      readout: [`stored ${inbox.length + out.length}`, first ? `oldest ${first.value}` : "empty"],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null),
    codeLine: 1,
    narration: "New values go on the in stack; the oldest value must come off the out stack.",
    detail:
      "A stack gives back the newest value first, and a queue needs the oldest. Pouring one stack into another reverses the order, which is exactly what is missing.",
    phase: "setup",
    isMilestone: true,
  });
  calls.forEach((c, i) => {
    b.bump("calls");
    if (c.name === "push") {
      inbox.push({ id: `v${i}`, value: c.value! });
      b.bump("plates moved");
      b.emit({
        frame: frame("push", i, [`v${i}`]),
        codeLine: 1,
        narration: `push ${c.value}: put ${c.value} on top of in.`,
        phase: "push",
        isMilestone: true,
      });
      return;
    }
    if (c.name === "empty") {
      const left = inbox.length + out.length;
      b.emit({
        frame: frame("empty", i, [], true),
        codeLine: 6,
        narration:
          left === 0
            ? "Both stacks are empty, so empty returns true."
            : `There ${left === 1 ? "is" : "are"} still ${left} stored, so empty returns false.`,
        phase: "empty",
        isMilestone: true,
      });
      return;
    }
    if (out.length === 0) {
      b.emit({
        frame: frame("check", i),
        codeLine: 2,
        narration: `${c.name} needs the oldest value, but out is empty, so in has to be poured over.`,
        phase: "check",
      });
      while (inbox.length > 0) {
        const plate = inbox.pop()!;
        out.push(plate);
        b.bump("plates moved");
        b.emit({
          frame: frame("pour", i, [plate.id]),
          codeLine: 3,
          narration:
            inbox.length > 0
              ? `Move ${plate.value} from the top of in to out.`
              : `Move ${plate.value} over as well: it is the oldest and is now on top.`,
          phase: "pour",
        });
      }
    } else {
      b.emit({
        frame: frame("check", i),
        codeLine: 2,
        narration: `out still has plates, so ${c.name} can use its top right away, with no pouring.`,
        ...(inbox.length > 0
          ? {
              detail:
                "Pouring now would put newer values on top of older ones and break the order.",
            }
          : {}),
        phase: "check",
      });
    }
    if (c.name === "pop") {
      const gone = out.pop()!;
      b.bump("plates moved");
      b.emit({
        frame: frame("pop", i, [], true),
        codeLine: 4,
        narration: `pop takes ${gone.value} off out: the value that went in first comes out first.`,
        phase: "pop",
        isMilestone: true,
      });
    } else {
      const top = out[out.length - 1]!;
      b.emit({
        frame: frame("peek", i, [top.id], true),
        codeLine: 5,
        narration: `peek reads ${top.value} from the top of out and leaves it there.`,
        phase: "peek",
        isMilestone: true,
      });
    }
  });
  b.emit({
    frame: frame("done", null),
    codeLine: 6,
    narration:
      "Each plate is pushed, poured and popped at most once, so a call is constant time on average.",
    phase: "done",
    isMilestone: true,
  });
  return b.finish(
    "implement-queue-using-stacks",
    calls.map(showCall).join(", "),
    `[${answers.map(String).join(", ")}]`,
  );
}

export const queueUsingStacksModule: AlgorithmModule = {
  slug: "implement-queue-using-stacks",
  inputs: [
    {
      name: "ops",
      label: `Calls (up to ${MAX_CALLS}, at most ${MAX_DEPTH} values stored)`,
      kind: "text",
      default: "push 1, push 2, push 3, pop, push 4, pop, peek",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseCalls(raw["ops"] ?? "", {
      grows: "push",
      shrinks: "pop",
      needs: ["pop", "peek"],
      others: ["empty"],
    });
    return list.ok ? { ok: true, parsed: { ops: list.calls } } : list;
  },
  run,
  cost: { time: "O(1) average", space: "O(n)" },
  presets: [
    {
      label: "Push while out is in use",
      values: { ops: "push 1, push 2, push 3, pop, push 4, pop, peek" },
    },
    { label: "Short", values: { ops: "push 1, push 2, peek, pop, empty" } },
    { label: "Down to empty", values: { ops: "push 5, pop, empty, push 6, peek" } },
  ],
};

export default queueUsingStacksModule;
