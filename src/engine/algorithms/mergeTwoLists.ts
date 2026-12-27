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

/** 7 nodes in all plus the dummy leave room for the arrows of the merged row on a phone. */
export const MAX_TOTAL = 7;

const PSEUDOCODE: string[] = [
  "function mergeTwoLists(a, b)",
  "  dummy <- new node; tail <- dummy",
  "  while a is not null and b is not null",
  "    if a.val <= b.val",
  "      tail.next <- a; a <- a.next",
  "    else",
  "      tail.next <- b; b <- b.next",
  "    tail <- tail.next",
  "  tail.next <- whichever list is left",
  "  return dummy.next",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function mergeTwoLists(a, b) {",
    "  const dummy = { val: 0, next: null };",
    "  let tail = dummy;",
    "  while (a && b) {",
    "    if (a.val <= b.val) {",
    "      tail.next = a; a = a.next;",
    "    } else {",
    "      tail.next = b; b = b.next;",
    "    }",
    "    tail = tail.next;",
    "  }",
    "  tail.next = a || b;",
    "  return dummy.next;",
    "}",
  ],
  ts: [
    "function mergeTwoLists(a: ListNode | null, b: ListNode | null) {",
    "  const dummy: ListNode = { val: 0, next: null };",
    "  let tail = dummy;",
    "  while (a && b) {",
    "    if (a.val <= b.val) {",
    "      tail.next = a; a = a.next;",
    "    } else {",
    "      tail.next = b; b = b.next;",
    "    }",
    "    tail = tail.next!;",
    "  }",
    "  tail.next = a || b;",
    "  return dummy.next;",
    "}",
  ],
  py: [
    "def merge_two_lists(a, b):",
    "    dummy = tail = ListNode()",
    "    while a and b:",
    "        if a.val <= b.val:",
    "            tail.next, a = a, a.next",
    "        else:",
    "            tail.next, b = b, b.next",
    "        tail = tail.next",
    "    tail.next = a or b",
    "    return dummy.next",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 3, 4, 5, 6, 7, 8, 10, 12, 13],
  ts: [1, 3, 4, 5, 6, 7, 8, 10, 12, 13],
  py: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const lists = [parsed["list1"] as number[], parsed["list2"] as number[]] as const;
  const [n1, n2] = [lists[0].length, lists[1].length];
  const total = n1 + n2;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  /** nodes not taken yet start here in each list */
  const head = [0, 0];
  const merged: Array<{ list: number; at: number }> = [];
  const id = (list: number, at: number): string => `${list === 0 ? "a" : "b"}${at}`;
  const order = (list: number, at: number): number => (list === 0 ? at : n1 + at);
  const value = (m: { list: number; at: number }): number => lists[m.list]![m.at]!;

  const frame = (stage: string): ChainScene => {
    const done = stage === "done";
    const over = done || stage === "rest";
    const states: Record<number, CellState> = {};
    const nodes: ChainScene["nodes"] = [];
    const links: ChainScene["links"] = [];
    lists.forEach((values, list) => {
      values.forEach((v, at) => {
        const slot = merged.findIndex((m) => m.list === list && m.at === at);
        const state: CellState =
          slot !== -1
            ? done
              ? "found"
              : "visited"
            : stage === "compare" && at === head[list]
              ? "active"
              : "idle";
        states[order(list, at)] = state;
        nodes.push({
          id: id(list, at),
          text: String(v),
          kind: "value",
          row: slot === -1 ? list : 2,
          col: slot === -1 ? at : slot + 1,
          state,
        });
        if (slot === -1) {
          links.push({
            from: id(list, at),
            to: at + 1 < values.length ? id(list, at + 1) : `null-${list}`,
            tone: "idle",
          });
        }
      });
      nodes.push({
        id: `null-${list}`,
        text: "∅",
        kind: "null",
        row: list,
        col: values.length,
        state: "idle",
      });
    });
    nodes.push({ id: "dummy", text: "D", kind: "dummy", row: 2, col: 0, state: "idle" });
    merged.forEach((m, i) => {
      const before = merged[i - 1];
      links.push({
        from: before ? id(before.list, before.at) : "dummy",
        to: id(m.list, m.at),
        tone: "new",
      });
    });
    const last = merged[tailAt - 1];
    return {
      kind: "scene",
      scene: "chain",
      stage,
      cols: total + 1,
      rows: [
        { label: "list1", lanes: ["a"] },
        { label: "list2", lanes: ["b"] },
        { label: "merged", lanes: ["tail"] },
      ],
      under: false,
      nodes,
      links,
      pointers: [
        ...(over
          ? []
          : [
              { name: "a", node: head[0]! < n1 ? id(0, head[0]!) : "null-0" },
              { name: "b", node: head[1]! < n2 ? id(1, head[1]!) : "null-1" },
            ]),
        ...(done ? [] : [{ name: "tail", node: last ? id(last.list, last.at) : "dummy" }]),
      ],
      ruler: null,
      readout: [`merged ${merged.length} of ${total}`],
      states,
    };
  };
  /** how many merged nodes `tail` has walked past; it stays put when the rest is hooked on */
  let tailAt = 0;

  b.emit({
    frame: frame("setup"),
    codeLine: 2,
    narration: `${
      total === 0
        ? "Both lists are empty, so a and b are null"
        : n1 === 0
          ? `list1 is empty, so a is null; b stands on ${lists[1][0]}`
          : n2 === 0
            ? `list2 is empty, so b is null; a stands on ${lists[0][0]}`
            : "a and b stand on the first node of each list"
    }, and tail stands on a dummy node D that starts the merged list.`,
    detail:
      "Both lists are sorted, so the smallest node left is always one of the two heads. No node is copied: each one is unhooked from its list and hooked on after tail.",
    phase: "setup",
    isMilestone: true,
  });

  while (head[0]! < n1 && head[1]! < n2) {
    const va = lists[0][head[0]!]!;
    const vb = lists[1][head[1]!]!;
    const take = va <= vb ? 0 : 1;
    b.bump("comparisons");
    b.emit({
      frame: frame("compare"),
      codeLine: 4,
      narration:
        va === vb
          ? `Both heads are ${va}, so either could go next; we take the one from list1.`
          : `Compare the heads ${va} and ${vb}: ${Math.min(va, vb)} is smaller, so it goes next.`,
      phase: "compare",
    });
    merged.push({ list: take, at: head[take]! });
    head[take]! += 1;
    tailAt = merged.length;
    const left = lists[take]!.length - head[take]!;
    b.emit({
      frame: frame("take"),
      codeLine: take === 0 ? 5 : 7,
      narration: `Hook ${take === 0 ? va : vb} on after tail; ${take === 0 ? "a" : "b"} moves on to ${left > 0 ? lists[take]![head[take]!] : "null"} and tail moves to the new end.`,
      detail:
        merged.length === 1
          ? "The hooked node's own arrow still points into its old list until the next node is hooked on. That leftover arrow is not drawn, because it is about to be replaced."
          : undefined,
      phase: "take",
      isMilestone: true,
    });
  }

  const restList = head[0]! < n1 ? 0 : 1;
  const rest = lists[restList]!.slice(head[restList]!);
  if (rest.length > 0) {
    rest.forEach((_, i) => merged.push({ list: restList, at: head[restList]! + i }));
    head[restList] = lists[restList]!.length;
    b.emit({
      frame: frame("rest"),
      codeLine: 9,
      narration: `list${2 - restList} has no nodes left, so hook the rest of list${restList + 1} on in one go: ${rest.join(", ")}.`,
      detail:
        "These nodes are already sorted and already linked to each other. One single arrow, from tail to the first of them, brings them all along.",
      phase: "rest",
      isMilestone: true,
    });
  }

  const out = merged.map(value);
  b.emit({
    frame: frame("done"),
    codeLine: 10,
    narration:
      total === 0
        ? "Both lists are empty, so nothing follows the dummy: the answer is the empty list."
        : `Return what follows the dummy: ${out.join(", ")}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish(
    "merge-two-sorted-lists",
    `${showList([...lists[0]])} and ${showList([...lists[1]])}`,
    `Merged: ${showList(out)}`,
  );
}

export const mergeTwoListsModule: AlgorithmModule = {
  slug: "merge-two-sorted-lists",
  inputs: [
    {
      name: "list1",
      label: "First sorted list",
      kind: "numbers",
      default: "1, 2, 4",
      help: `Smallest first, whole numbers from -99 to 99. The two lists may hold ${MAX_TOTAL} nodes together.`,
      max: MAX_TOTAL,
    },
    {
      name: "list2",
      label: "Second sorted list",
      kind: "numbers",
      default: "1, 3, 4",
      help: "May be empty.",
      max: MAX_TOTAL,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const one = parseNodes(raw["list1"] ?? "", MAX_TOTAL, "first list");
    if (!one.ok) return one;
    const two = parseNodes(raw["list2"] ?? "", MAX_TOTAL, "second list");
    if (!two.ok) return two;
    for (const [label, v] of [
      ["first", one.values],
      ["second", two.values],
    ] as const) {
      const at = v.findIndex((x, i) => i > 0 && x < v[i - 1]!);
      if (at !== -1) {
        return {
          ok: false,
          error: `The ${label} list must be sorted, but ${v[at]} comes after ${v[at - 1]}.`,
        };
      }
    }
    const total = one.values.length + two.values.length;
    if (total > MAX_TOTAL) {
      return {
        ok: false,
        error: `That is ${total} nodes together. Use at most ${MAX_TOTAL} so every arrow stays readable.`,
      };
    }
    return { ok: true, parsed: { list1: one.values, list2: two.values } };
  },
  run,
  presets: [
    { label: "Textbook", values: { list1: "1, 2, 4", list2: "1, 3, 4" } },
    { label: "Long tail left over", values: { list1: "5", list2: "1, 2, 8, 9, 12" } },
    { label: "No interleaving", values: { list1: "1, 2, 3", list2: "10, 20, 30" } },
    { label: "One list empty", values: { list1: "", list2: "3, 7" } },
    { label: "Both empty", values: { list1: "", list2: "" } },
  ],
};

export default mergeTwoListsModule;
