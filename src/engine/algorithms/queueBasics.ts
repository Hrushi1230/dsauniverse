import { StepBuilder } from "@/engine/builder";
import { MAX_CALLS, parseCalls, showCall, type Call } from "@/engine/algorithms/callInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  QueueLoopScene,
  ValidationResult,
} from "@/engine/types";

/** Short on purpose: with four places a run of eight calls can go all the way round. */
export const CAPACITY = 4;

const PSEUDOCODE: string[] = [
  `items <- ${CAPACITY} places; head <- 0; tail <- 0`,
  "enqueue(x): items[tail] <- x",
  "            tail <- (tail + 1) mod capacity",
  "dequeue():  x <- items[head]",
  "            head <- (head + 1) mod capacity; return x",
  "front():    return items[head]",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "class Queue {",
    "  constructor(capacity) {",
    "    this.items = new Array(capacity);",
    "    this.head = this.tail = this.size = 0;",
    "  }",
    "  next(i) {",
    "    return (i + 1) % this.items.length;",
    "  }",
    "  enqueue(x) {",
    "    this.items[this.tail] = x;",
    "    this.tail = this.next(this.tail);",
    "    this.size++;",
    "  }",
    "  dequeue() {",
    "    const x = this.items[this.head];",
    "    this.head = this.next(this.head);",
    "    this.size--;",
    "    return x;",
    "  }",
    "  front() {",
    "    return this.items[this.head];",
    "  }",
    "}",
  ],
  ts: [
    "class Queue {",
    "  private items: number[];",
    "  private head = 0;",
    "  private tail = 0;",
    "  size = 0;",
    "  constructor(capacity: number) {",
    "    this.items = new Array<number>(capacity);",
    "  }",
    "  private next(i: number): number {",
    "    return (i + 1) % this.items.length;",
    "  }",
    "  enqueue(x: number): void {",
    "    this.items[this.tail] = x;",
    "    this.tail = this.next(this.tail);",
    "    this.size++;",
    "  }",
    "  dequeue(): number {",
    "    const x = this.items[this.head]!;",
    "    this.head = this.next(this.head);",
    "    this.size--;",
    "    return x;",
    "  }",
    "  front(): number {",
    "    return this.items[this.head]!;",
    "  }",
    "}",
  ],
  py: [
    "class Queue:",
    "    def __init__(self, capacity):",
    "        self.items = [None] * capacity",
    "        self.head = self.tail = self.size = 0",
    "    def next(self, i):",
    "        return (i + 1) % len(self.items)",
    "    def enqueue(self, x):",
    "        self.items[self.tail] = x",
    "        self.tail = self.next(self.tail)",
    "        self.size += 1",
    "    def dequeue(self):",
    "        x = self.items[self.head]",
    "        self.head = self.next(self.head)",
    "        self.size -= 1",
    "        return x",
    "    def front(self):",
    "        return self.items[self.head]",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [4, 10, 11, 15, 16, 21],
  ts: [7, 13, 14, 18, 19, 24],
  py: [4, 8, 9, 12, 13, 17],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const calls = parsed["ops"] as Call[];
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const line: Array<{ id: string; value: number; slot: number }> = [];
  const answers: Array<number | null> = calls.map(() => null);
  let head = 0;
  let tail = 0;

  const frame = (
    stage: string,
    at: number | null,
    lit: string | null = null,
    wrapped = false,
  ): QueueLoopScene => {
    const tiles = line.map((t) => ({
      id: t.id,
      text: String(t.value),
      slot: t.slot,
      state: (t.id !== lit ? "visited" : stage === "front" ? "found" : "active") as CellState,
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
    [...track, ...tiles].forEach((x, i) => (states[i] = x.state));
    return {
      kind: "scene",
      scene: "queue-loop",
      stage,
      track,
      current: at,
      capacity: CAPACITY,
      tiles,
      head,
      tail,
      wrapped,
      readout: [`${line.length} of ${CAPACITY} places used`],
      states,
    };
  };
  const step = (name: "head" | "tail", from: number, to: number): string =>
    to < from
      ? `${name} was on the last place, so it goes round: (${from} + 1) mod ${CAPACITY} = ${to}.`
      : `${name} moves on: (${from} + 1) mod ${CAPACITY} = ${to}.`;

  b.emit({
    frame: frame("setup", null),
    codeLine: 1,
    narration:
      "head marks who is served next, tail marks the next free place, and both start at 0.",
    detail:
      "The simple way, removing the first value and shifting all the others left, moves every waiting value on every call. Here nothing is ever shifted. Only the two markers move.",
    phase: "setup",
    isMilestone: true,
  });
  calls.forEach((c, i) => {
    b.bump("calls");
    if (c.name === "enqueue") {
      const id = `q${i}`;
      line.push({ id, value: c.value!, slot: tail });
      b.emit({
        frame: frame("enqueue", i, id),
        codeLine: 2,
        narration: `enqueue ${c.value}: write ${c.value} at tail, place ${tail}.`,
        phase: "enqueue",
        isMilestone: true,
      });
      const from = tail;
      tail = (tail + 1) % CAPACITY;
      b.emit({
        frame: frame("tail", i, id, tail < from),
        codeLine: 3,
        narration: step("tail", from, tail),
        ...(line.length === CAPACITY
          ? {
              detail:
                "The row is full now, and head and tail stand on the same place. They also do when it is empty, so the queue keeps its size as well.",
            }
          : tail < from
            ? {
                detail:
                  "The places at the start were freed by earlier dequeues and are used again.",
              }
            : {}),
        phase: "tail",
      });
      return;
    }
    const first = line[0]!;
    answers[i] = first.value;
    if (c.name === "front") {
      b.emit({
        frame: frame("front", i, first.id),
        codeLine: 6,
        narration: `front returns the value at head, ${first.value}, and leaves it in the line.`,
        phase: "front",
        isMilestone: true,
      });
      return;
    }
    line.shift();
    b.emit({
      frame: frame("dequeue", i),
      codeLine: 4,
      narration: `dequeue returns ${first.value}, the value at head, which has waited longest.`,
      phase: "dequeue",
      isMilestone: true,
    });
    const from = head;
    head = (head + 1) % CAPACITY;
    b.emit({
      frame: frame("head", i, null, head < from),
      codeLine: 5,
      narration: step("head", from, head),
      phase: "head",
    });
  });
  b.emit({
    frame: frame("done", null),
    codeLine: 1,
    narration: "Values left in the order they came, and no waiting value ever moved.",
    phase: "done",
    isMilestone: true,
  });
  const returned = answers.filter((a) => a !== null);
  return b.finish(
    "queue-basics",
    calls.map(showCall).join(", "),
    `Returned: ${returned.join(", ") || "nothing"}`,
  );
}

export const queueBasicsModule: AlgorithmModule = {
  slug: "queue-basics",
  inputs: [
    {
      name: "ops",
      label: `Calls: enqueue, dequeue, front (up to ${MAX_CALLS}, at most ${CAPACITY} values stored)`,
      kind: "text",
      default: "enqueue 5, enqueue 8, enqueue 2, dequeue, front",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseCalls(raw["ops"] ?? "", {
      grows: "enqueue",
      shrinks: "dequeue",
      needs: ["dequeue", "front"],
      others: [],
      depth: CAPACITY,
    });
    return list.ok ? { ok: true, parsed: { ops: list.calls } } : list;
  },
  run,
  presets: [
    {
      label: "First in, first out",
      values: { ops: "enqueue 5, enqueue 8, enqueue 2, dequeue, front" },
    },
    {
      label: "Going round the end",
      values: {
        ops: "enqueue 1, enqueue 2, enqueue 3, dequeue, dequeue, enqueue 4, enqueue 5, front",
      },
    },
    {
      label: "Completely full",
      values: { ops: "enqueue 6, enqueue 7, enqueue 8, enqueue 9, dequeue" },
    },
    { label: "Empty again", values: { ops: "enqueue 4, dequeue, enqueue 9, dequeue" } },
  ],
};

export default queueBasicsModule;
