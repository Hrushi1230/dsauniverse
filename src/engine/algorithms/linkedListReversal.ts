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

const MAX_NODES = 6;

const PSEUDOCODE: string[] = [
  "function reverse(head)",
  "  prev <- null; curr <- head",
  "  while curr is not null",
  "    next <- curr.next",
  "    curr.next <- prev",
  "    prev <- curr; curr <- next",
  "  return prev",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function reverse(head) {",
    "  let prev = null, curr = head;",
    "  while (curr) {",
    "    const next = curr.next;",
    "    curr.next = prev;",
    "    prev = curr;",
    "    curr = next;",
    "  }",
    "  return prev;",
    "}",
  ],
  ts: [
    "function reverse(head: ListNode | null) {",
    "  let prev: ListNode | null = null;",
    "  let curr = head;",
    "  while (curr) {",
    "    const next: ListNode | null = curr.next;",
    "    curr.next = prev;",
    "    prev = curr;",
    "    curr = next;",
    "  }",
    "  return prev;",
    "}",
  ],
  py: [
    "def reverse(head):",
    "    prev, curr = None, head",
    "    while curr:",
    "        nxt = curr.next",
    "        curr.next = prev",
    "        prev = curr",
    "        curr = nxt",
    "    return prev",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 9],
  ts: [1, 2, 4, 5, 6, 7, 10],
  py: [1, 2, 3, 4, 5, 6, 8],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const values = parsed["head"] as number[];
  const n = values.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  /** nodes 0 to turned - 1 hang in the reversed list */
  let turned = 0;
  let prev = -1;
  let curr = 0;

  const id = (i: number): string => (i === -1 ? "null-new" : i === n ? "null-old" : `n${i}`);
  const name = (i: number): string => (i === -1 || i === n ? "null" : String(values[i]));

  const frame = (stage: string, saved: number | null): ChainScene => {
    const done = stage === "done";
    const states: Record<number, CellState> = {};
    for (let i = 0; i < n; i += 1)
      states[i] = done
        ? "found"
        : i === curr
          ? "active"
          : i === saved
            ? "frontier"
            : i < turned
              ? "visited"
              : "idle";
    const none = (which: number, row: number) => ({
      id: id(which),
      text: "∅",
      kind: "null" as const,
      row,
      col: n,
      state: "idle" as const,
    });
    return {
      kind: "scene",
      scene: "chain",
      stage,
      cols: n + 1,
      rows: [
        { label: "to do", lanes: ["curr", "next"] },
        { label: "reversed", lanes: ["prev", "curr"] },
      ],
      under: false,
      nodes: [
        ...values.map((v, i) => ({
          id: id(i),
          text: String(v),
          kind: "value" as const,
          row: i < turned ? 1 : 0,
          col: i < turned ? n - 1 - i : i,
          state: states[i]!,
        })),
        none(n, 0),
        none(-1, 1),
      ],
      links: values.map((_, i) => ({
        from: id(i),
        to: id(i < turned ? i - 1 : i + 1),
        tone: stage === "turn" && i === turned - 1 ? ("new" as const) : ("idle" as const),
      })),
      pointers: [
        { name: "prev", node: id(prev) },
        ...(done ? [] : [{ name: "curr", node: id(curr) }]),
        ...(saved === null ? [] : [{ name: "next", node: id(saved) }]),
      ],
      ruler: null,
      readout: [`${turned} of ${n} turned`],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null),
    codeLine: 2,
    narration:
      n === 0
        ? "The list is empty, so prev and curr both start on null."
        : `curr starts on ${name(0)}, the first node. prev starts on null, because the reversed list is still empty.`,
    detail:
      "Read the two rows as two lists: what is left of the old one, and the new one that grows from the front.",
    phase: "setup",
    isMilestone: true,
  });
  while (curr < n) {
    const saved = curr + 1;
    b.emit({
      frame: frame("save", saved),
      codeLine: 4,
      narration: `Keep hold of the rest first: next is ${name(saved)}.`,
      detail:
        saved === n
          ? "This is the last node, so nothing is left after it."
          : "The arrow of curr is about to change. It is the only way to the rest of the list, so without next everything after curr would be lost.",
      phase: "save",
    });
    turned += 1;
    b.bump("arrows turned");
    b.emit({
      frame: frame("turn", saved),
      codeLine: 5,
      narration:
        prev === -1
          ? `Point ${name(curr)} at null: it leaves the old list and is the whole reversed list so far.`
          : `Point ${name(curr)} at ${name(prev)}: it leaves the old list and goes in front of the reversed one.`,
      detail:
        "In memory the node stays where it is. Only its arrow changed. It is drawn in the lower row because that is the list it now belongs to.",
      phase: "turn",
      isMilestone: true,
    });
    prev = curr;
    curr = saved;
    b.emit({
      frame: frame("advance", null),
      codeLine: 6,
      narration: `prev moves to ${name(prev)}, the new front, and curr moves on to ${name(curr)}.`,
      phase: "advance",
    });
  }
  const out = [...values].reverse();
  b.emit({
    frame: frame("done", null),
    codeLine: 7,
    narration:
      n === 0
        ? "curr is null straight away, so the answer is the empty list."
        : `curr is null, so nothing is left to do. prev is the new head, and the list reads ${out.join(", ")}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("linked-list-reversal", showList(values), `Reversed: ${showList(out)}`);
}

export const linkedListReversalModule: AlgorithmModule = {
  slug: "linked-list-reversal",
  inputs: [
    {
      name: "head",
      label: "List",
      kind: "numbers",
      default: "4, 7, 1, 9",
      help: `Up to ${MAX_NODES} whole numbers from -99 to 99. Leave empty for an empty list.`,
      max: MAX_NODES,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseNodes(raw["head"] ?? "", MAX_NODES);
    return list.ok ? { ok: true, parsed: { head: list.values } } : list;
  },
  run,
  presets: [
    { label: "Four nodes", values: { head: "4, 7, 1, 9" } },
    { label: "Six nodes", values: { head: "10, 20, 30, 40, 50, 60" } },
    { label: "Two nodes", values: { head: "3, 5" } },
    { label: "One node", values: { head: "8" } },
    { label: "Empty list", values: { head: "" } },
  ],
};

export default linkedListReversalModule;
