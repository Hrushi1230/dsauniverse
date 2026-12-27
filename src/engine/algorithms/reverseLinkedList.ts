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

/** 6 nodes plus a null at each end leave room for an arrow between nodes on a phone. */
export const MAX_NODES = 6;

const PSEUDOCODE: string[] = [
  "function reverseList(head)",
  "  prev <- null; curr <- head",
  "  while curr is not null",
  "    next <- curr.next",
  "    curr.next <- prev",
  "    prev <- curr; curr <- next",
  "  return prev",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function reverseList(head) {",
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
    "function reverseList(head: ListNode | null): ListNode | null {",
    "  let prev: ListNode | null = null, curr = head;",
    "  while (curr) {",
    "    const next = curr.next;",
    "    curr.next = prev;",
    "    prev = curr;",
    "    curr = next;",
    "  }",
    "  return prev;",
    "}",
  ],
  py: [
    "def reverse_list(head):",
    "    prev, curr = None, head",
    "    while curr:",
    "        next_node = curr.next",
    "        curr.next = prev",
    "        prev, curr = curr, next_node",
    "    return prev",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 9],
  ts: [1, 2, 3, 4, 5, 6, 9],
  py: [1, 2, 3, 4, 5, 6, 7],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const values = parsed["head"] as number[];
  const n = values.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  /** node i's `next`: -1 is the null before the list, n the null after it */
  const next = values.map((_, i) => i + 1);
  let prev = -1;
  let curr = 0;

  const id = (i: number): string => (i === -1 ? "null-left" : i === n ? "null-right" : `n${i}`);
  const name = (i: number): string => (i === -1 || i === n ? "null" : String(values[i]));

  const frame = (stage: string, saved: number | null): ChainScene => {
    const done = stage === "done";
    const states: Record<number, CellState> = {};
    for (let i = 0; i < n; i += 1) {
      if (done) states[i] = "found";
      else if (i === curr) states[i] = "active";
      else if (i === saved) states[i] = "frontier";
      else states[i] = i < curr ? "visited" : "idle";
    }
    const nullNode = (i: number) => ({
      id: id(i),
      text: "∅",
      kind: "null" as const,
      row: 0,
      col: i + 1,
      state: "idle" as const,
    });
    return {
      kind: "scene",
      scene: "chain",
      stage,
      cols: n + 2,
      rows: [{ lanes: ["prev", "curr", "next"] }],
      under: false,
      nodes: [
        nullNode(-1),
        ...values.map((v, i) => ({
          id: id(i),
          text: String(v),
          kind: "value" as const,
          row: 0,
          col: i + 1,
          state: states[i]!,
        })),
        nullNode(n),
      ],
      links: next.map((to, i) => ({
        from: id(i),
        to: id(to),
        tone: to === i - 1 ? "new" : "idle",
      })),
      pointers: [
        { name: "prev", node: id(prev) },
        ...(done ? [] : [{ name: "curr", node: id(curr) }]),
        ...(saved === null ? [] : [{ name: "next", node: id(saved) }]),
      ],
      ruler: null,
      readout: [`arrows turned ${next.filter((to, i) => to === i - 1).length} of ${n}`],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null),
    codeLine: 2,
    narration:
      n === 0
        ? "The list is empty, so prev and curr both start on null."
        : `curr starts on the first node, ${name(0)}, and prev starts on null (∅), because nothing comes before it.`,
    detail:
      "Nothing is moved and nothing is copied. Reversing a list only means turning every arrow around, one at a time.",
    phase: "setup",
    isMilestone: true,
  });

  while (curr < n) {
    const saved = next[curr]!;
    b.emit({
      frame: frame("save", saved),
      codeLine: 4,
      narration: `Save the node after ${name(curr)}: next is ${name(saved)}.`,
      detail:
        saved === n
          ? "This is the last node, so what follows is null."
          : "In a moment the arrow out of this node will point backwards. Without this saved pointer there would be no way left to reach the rest of the list.",
      phase: "save",
    });
    next[curr] = prev;
    b.bump("arrows turned");
    b.emit({
      frame: frame("turn", saved),
      codeLine: 5,
      narration: `Turn the arrow of ${name(curr)} around so it points back to ${name(prev)}.`,
      phase: "turn",
      isMilestone: true,
    });
    prev = curr;
    curr = saved;
    b.emit({
      frame: frame("advance", null),
      codeLine: 6,
      narration: `Step forward: prev moves to ${name(prev)} and curr moves to ${name(curr)}.`,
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
        : `curr is null, so every arrow is turned; prev is the new head and the list now reads ${out.join(", ")}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("reverse-linked-list", showList(values), `Reversed: ${showList(out)}`);
}

export const reverseLinkedListModule: AlgorithmModule = {
  slug: "reverse-linked-list",
  inputs: [
    {
      name: "head",
      label: "List",
      kind: "numbers",
      default: "1, 2, 3, 4, 5",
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
    { label: "Textbook (5 nodes)", values: { head: "1, 2, 3, 4, 5" } },
    { label: "Two nodes", values: { head: "1, 2" } },
    { label: "Six nodes", values: { head: "12, 7, 30, 7, 45, 18" } },
    { label: "One node", values: { head: "8" } },
    { label: "Empty list", values: { head: "" } },
  ],
};

export default reverseLinkedListModule;
