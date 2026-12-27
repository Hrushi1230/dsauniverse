import { StepBuilder } from "@/engine/builder";
import { parseNodes, showList } from "@/engine/algorithms/listInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  ChainScene,
  CodeLineMap,
  ValidationResult,
} from "@/engine/types";

export const MAX_NODES = 7;

const PSEUDOCODE: string[] = [
  "function middleNode(head)",
  "  slow <- head; fast <- head",
  "  while fast is not null and fast.next is not null",
  "    slow <- slow.next; fast <- fast.next.next",
  "  return slow",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function middleNode(head) {",
    "  let slow = head, fast = head;",
    "  while (fast && fast.next) {",
    "    slow = slow.next;",
    "    fast = fast.next.next;",
    "  }",
    "  return slow;",
    "}",
  ],
  ts: [
    "function middleNode(head: ListNode | null): ListNode | null {",
    "  let slow = head, fast = head;",
    "  while (fast && fast.next) {",
    "    slow = slow!.next;",
    "    fast = fast.next.next;",
    "  }",
    "  return slow;",
    "}",
  ],
  py: [
    "def middle_node(head):",
    "    slow = fast = head",
    "    while fast and fast.next:",
    "        slow, fast = slow.next, fast.next.next",
    "    return slow",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 7],
  ts: [1, 2, 3, 4, 7],
  py: [1, 2, 3, 4, 5],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const values = parsed["head"] as number[];
  const n = values.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  let slow = 0;
  let fast = 0;
  const id = (i: number): string => (i === n ? "null" : `n${i}`);
  const name = (i: number): string => (i === n ? "null" : String(values[i]));

  const frame = (stage: string): ChainScene => {
    const done = stage === "done";
    const states: Record<number, CellState> = {};
    for (let i = 0; i < n; i += 1) {
      if (i === slow) states[i] = done ? "found" : "frontier";
      else if (i === fast && !done) states[i] = "active";
      else states[i] = "idle";
    }
    return {
      kind: "scene",
      scene: "chain",
      stage,
      cols: n + 1,
      rows: [{ lanes: ["fast", "slow"] }],
      under: false,
      nodes: [
        ...values.map((v, i) => ({
          id: id(i),
          text: String(v),
          kind: "value" as const,
          row: 0,
          col: i,
          state: states[i]!,
        })),
        { id: "null", text: "∅", kind: "null", row: 0, col: n, state: "idle" },
      ],
      links: values.map((_, i) => ({
        from: id(i),
        to: id(i + 1),
        tone: done && i >= slow ? "new" : "idle",
      })),
      pointers: [
        { name: "slow", node: id(slow) },
        { name: "fast", node: id(fast) },
      ],
      ruler: null,
      readout: [`slow moved ${slow}`, `fast moved ${fast}`],
      states,
    };
  };

  b.emit({
    frame: frame("setup"),
    codeLine: 2,
    narration: `slow and fast both start on the first node, ${name(0)}.`,
    detail:
      "A linked list does not know its own length. But if fast always covers twice the distance of slow, then slow has done exactly half the trip when fast runs out of list.",
    phase: "setup",
    isMilestone: true,
  });
  while (fast < n && fast + 1 < n) {
    slow += 1;
    fast += 2;
    b.bump("rounds");
    b.emit({
      frame: frame("move"),
      codeLine: 4,
      narration: `slow takes one step to ${name(slow)} while fast takes two steps to ${name(fast)}.`,
      phase: "move",
      isMilestone: true,
    });
  }
  const rest = values.slice(slow);
  b.emit({
    frame: frame("done"),
    codeLine: 5,
    narration: `${
      fast === n
        ? "fast has run off the end"
        : n === 1
          ? "fast has no next node"
          : "fast is on the last node"
    }, so slow is on the middle: return node ${name(slow)}.`,
    detail:
      n % 2 === 0
        ? "With an even number of nodes there are two in the middle. slow lands on the second one, which is what the question asks for."
        : "With an odd number of nodes there is exactly one in the middle, with the same number of nodes on each side.",
    phase: "done",
    isMilestone: true,
  });
  return b.finish("middle-of-linked-list", showList(values), `From the middle: ${showList(rest)}`);
}

export const middleOfLinkedListModule: AlgorithmModule = {
  slug: "middle-of-linked-list",
  inputs: [
    {
      name: "head",
      label: "List",
      kind: "numbers",
      default: "1, 2, 3, 4, 5",
      help: `1 to ${MAX_NODES} whole numbers from -99 to 99.`,
      max: MAX_NODES,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseNodes(raw["head"] ?? "", MAX_NODES);
    if (!list.ok) return list;
    if (list.values.length === 0) return { ok: false, error: "The list needs at least one node." };
    return { ok: true, parsed: { head: list.values } };
  },
  run,
  presets: [
    { label: "Odd length (5)", values: { head: "1, 2, 3, 4, 5" } },
    { label: "Even length (6)", values: { head: "1, 2, 3, 4, 5, 6" } },
    { label: "Seven nodes", values: { head: "14, 3, 27, 8, 51, 6, 90" } },
    { label: "Two nodes", values: { head: "4, 9" } },
    { label: "One node", values: { head: "5" } },
  ],
};

export default middleOfLinkedListModule;
