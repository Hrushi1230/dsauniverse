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

/** 6 nodes plus the dummy and the null leave room for the arrows on a phone. */
export const MAX_NODES = 6;

const PSEUDOCODE: string[] = [
  "function removeNthFromEnd(head, n)",
  "  dummy <- new node before head",
  "  slow <- dummy; fast <- dummy",
  "  repeat n times: fast <- fast.next",
  "  while fast.next is not null",
  "    slow <- slow.next; fast <- fast.next",
  "  slow.next <- slow.next.next",
  "  return dummy.next",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function removeNthFromEnd(head, n) {",
    "  const dummy = { val: 0, next: head };",
    "  let slow = dummy, fast = dummy;",
    "  for (let i = 0; i < n; i++) fast = fast.next;",
    "  while (fast.next) {",
    "    slow = slow.next;",
    "    fast = fast.next;",
    "  }",
    "  slow.next = slow.next.next;",
    "  return dummy.next;",
    "}",
  ],
  ts: [
    "function removeNthFromEnd(head: ListNode, n: number): ListNode | null {",
    "  const dummy: ListNode = { val: 0, next: head };",
    "  let slow = dummy, fast = dummy;",
    "  for (let i = 0; i < n; i++) fast = fast.next!;",
    "  while (fast.next) {",
    "    slow = slow.next!;",
    "    fast = fast.next;",
    "  }",
    "  slow.next = slow.next!.next;",
    "  return dummy.next;",
    "}",
  ],
  py: [
    "def remove_nth_from_end(head, n):",
    "    dummy = ListNode(0, head)",
    "    slow = fast = dummy",
    "    for _ in range(n):",
    "        fast = fast.next",
    "    while fast.next:",
    "        slow, fast = slow.next, fast.next",
    "    slow.next = slow.next.next",
    "    return dummy.next",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 9, 10],
  ts: [1, 2, 3, 4, 5, 6, 9, 10],
  py: [1, 2, 3, 5, 6, 7, 8, 9],
};

/** "last node", "2nd node from the end", ... */
const nthNode = (k: number): string =>
  k === 1 ? "last node" : `${k}${k === 2 ? "nd" : k === 3 ? "rd" : "th"} node from the end`;

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const values = parsed["head"] as number[];
  const k = parsed["n"] as number;
  const size = values.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  /** positions: 0 is the dummy, 1..size the nodes, size + 1 the null */
  let slow = 0;
  let fast = 0;
  const id = (p: number): string => (p === 0 ? "dummy" : p > size ? "null" : `n${p - 1}`);
  const name = (p: number): string =>
    p === 0 ? "the dummy" : p > size ? "null" : String(values[p - 1]);

  const frame = (stage: string): ChainScene => {
    const cut = stage === "cut";
    const done = stage === "done";
    const target = slow + 1;
    const states: Record<number, CellState> = {};
    for (let p = 1; p <= size; p += 1) {
      if (done) {
        // the removed node is gone from the drawing, so it gets no colour either
        if (p !== target) states[p - 1] = "found";
      } else if (cut && p === target) states[p - 1] = "excluded";
      else if (p === fast) states[p - 1] = "active";
      else if (p === slow) states[p - 1] = "frontier";
      else states[p - 1] = "idle";
    }
    const kept = Array.from({ length: size }, (_, i) => i + 1).filter((p) => !done || p !== target);
    const chain = [0, ...kept, size + 1];
    const links: ChainScene["links"] = chain.slice(0, -1).map((p, i) => ({
      from: id(p),
      to: id(chain[i + 1]!),
      tone: done && p === slow ? "new" : "idle",
    }));
    if (cut) {
      // slow's arrow now runs under the removed node, whose own arrow still points on
      links[slow] = { from: id(slow), to: id(target + 1), tone: "new" };
      links[target] = { from: id(target), to: id(target + 1), tone: "cut" };
    }
    return {
      kind: "scene",
      scene: "chain",
      stage,
      cols: size + 2,
      rows: [{ lanes: ["fast", "slow"] }],
      under: true,
      nodes: chain.map((p, i) => ({
        id: id(p),
        text: p === 0 ? "D" : p > size ? "∅" : String(values[p - 1]),
        kind: p === 0 ? "dummy" : p > size ? "null" : "value",
        row: 0,
        col: i,
        state: states[p - 1] ?? "idle",
      })),
      links,
      pointers: done
        ? []
        : [
            { name: "slow", node: id(slow) },
            { name: "fast", node: id(fast) },
          ],
      ruler:
        !cut && !done && fast > slow
          ? { from: id(slow), to: id(fast), label: `${fast - slow} apart` }
          : null,
      readout: [`n = ${k}`],
      states,
    };
  };

  b.emit({
    frame: frame("setup"),
    codeLine: 3,
    narration: `Put a dummy node D in front of the list and start slow and fast on it; we must remove the ${nthNode(k)}.`,
    detail:
      "Removing a node means changing the arrow of the node before it. The first node has none before it, so the dummy stands in and no special case is needed.",
    phase: "setup",
    isMilestone: true,
  });
  for (let i = 1; i <= k; i += 1) {
    fast += 1;
    b.bump("moves of fast");
    b.emit({
      frame: frame("lead"),
      codeLine: 4,
      narration: `Move only fast, to ${name(fast)}: it is now ${i} of ${k} ahead of slow.`,
      detail:
        i === k
          ? "This gap stays fixed from here on. When fast stands on the last node, slow will stand just before the node to remove."
          : undefined,
      phase: "lead",
      isMilestone: i === k,
    });
  }
  while (fast < size) {
    slow += 1;
    fast += 1;
    b.bump("moves of fast");
    b.emit({
      frame: frame("walk"),
      codeLine: 6,
      narration: `Move both one step, slow to ${name(slow)} and fast to ${name(fast)}: still ${k} apart.`,
      phase: "walk",
    });
  }
  const target = slow + 1;
  b.emit({
    frame: frame("cut"),
    codeLine: 7,
    narration: `fast is on the last node, so the ${nthNode(k)} is ${name(target)}: point ${name(slow)} past it, to ${name(target + 1)}.`,
    phase: "cut",
    isMilestone: true,
  });
  const out = values.filter((_, i) => i !== target - 1);
  b.emit({
    frame: frame("done"),
    codeLine: 8,
    narration:
      out.length === 0
        ? "Nothing is left after the dummy, so the answer is the empty list."
        : `Return what follows the dummy: ${out.join(", ")}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("remove-nth-node-from-end", `${showList(values)}, n = ${k}`, showList(out));
}

export const removeNthFromEndModule: AlgorithmModule = {
  slug: "remove-nth-node-from-end",
  inputs: [
    {
      name: "head",
      label: "List",
      kind: "numbers",
      default: "1, 2, 3, 4, 5",
      help: `1 to ${MAX_NODES} whole numbers from -99 to 99.`,
      max: MAX_NODES,
    },
    {
      name: "n",
      label: "n, counted from the end",
      kind: "number",
      default: 2,
      min: 1,
      max: MAX_NODES,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseNodes(raw["head"] ?? "", MAX_NODES);
    if (!list.ok) return list;
    const size = list.values.length;
    if (size === 0) return { ok: false, error: "The list needs at least one node." };
    const text = (raw["n"] ?? "").trim();
    const n = Number(text);
    if (text === "" || !Number.isInteger(n) || n < 1 || n > size) {
      return { ok: false, error: `n must be a whole number from 1 to ${size}, the list's length.` };
    }
    return { ok: true, parsed: { head: list.values, n } };
  },
  run,
  presets: [
    { label: "Textbook", values: { head: "1, 2, 3, 4, 5", n: "2" } },
    { label: "Remove the first node", values: { head: "10, 20, 30", n: "3" } },
    { label: "Remove the last node", values: { head: "4, 8, 15, 16", n: "1" } },
    { label: "Six nodes", values: { head: "9, 41, 6, 77, 23, 50", n: "4" } },
    { label: "Only one node", values: { head: "1", n: "1" } },
  ],
};

export default removeNthFromEndModule;
