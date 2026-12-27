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
  "function hasCycle(head)",
  "  slow <- head; fast <- head",
  "  while fast is not null and fast.next is not null",
  "    slow <- slow.next; fast <- fast.next.next",
  "    if slow and fast are the same node",
  "      return true",
  "  return false",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function hasCycle(head) {",
    "  let slow = head, fast = head;",
    "  while (fast && fast.next) {",
    "    slow = slow.next;",
    "    fast = fast.next.next;",
    "    if (slow === fast) {",
    "      return true;",
    "    }",
    "  }",
    "  return false;",
    "}",
  ],
  ts: [
    "function hasCycle(head: ListNode | null): boolean {",
    "  let slow = head, fast = head;",
    "  while (fast && fast.next) {",
    "    slow = slow!.next;",
    "    fast = fast.next.next;",
    "    if (slow === fast) {",
    "      return true;",
    "    }",
    "  }",
    "  return false;",
    "}",
  ],
  py: [
    "def has_cycle(head):",
    "    slow = fast = head",
    "    while fast and fast.next:",
    "        slow, fast = slow.next, fast.next.next",
    "        if slow is fast:",
    "            return True",
    "    return False",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 6, 7, 10],
  ts: [1, 2, 3, 4, 6, 7, 10],
  py: [1, 2, 3, 4, 5, 6, 7],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const values = parsed["head"] as number[];
  const pos = parsed["pos"] as number;
  const n = values.length;
  const cyclic = pos >= 0;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  /** index n stands for null */
  const after = (i: number): number => (i === n - 1 && cyclic ? pos : i + 1);
  const id = (i: number): string => (i === n ? "null" : `n${i}`);
  const name = (i: number): string => (i === n ? "null" : String(values[i]));
  let slow = 0;
  let fast = 0;
  let rounds = 0;

  /** steps fast still has to gain on slow; null until both are inside the loop */
  const behind = (): number | null => {
    if (!cyclic || slow < pos || fast < pos) return null;
    const size = n - pos;
    return (slow - fast + size) % size;
  };

  const frame = (stage: string): ChainScene => {
    const met = rounds > 0 && slow === fast && slow < n;
    const states: Record<number, CellState> = {};
    for (let i = 0; i < n; i += 1) {
      if (met && i === slow) states[i] = "found";
      else if (i === slow) states[i] = "frontier";
      else if (i === fast) states[i] = "active";
      else states[i] = "idle";
    }
    const gap = behind();
    return {
      kind: "scene",
      scene: "chain",
      stage,
      cols: n + (cyclic ? 0 : 1),
      rows: [{ lanes: ["fast", "slow"] }],
      under: cyclic,
      nodes: [
        ...values.map((v, i) => ({
          id: id(i),
          text: String(v),
          kind: "value" as const,
          row: 0,
          col: i,
          state: states[i]!,
        })),
        ...(cyclic
          ? []
          : [
              {
                id: "null",
                text: "∅",
                kind: "null" as const,
                row: 0,
                col: n,
                state: "idle" as const,
              },
            ]),
      ],
      links: values.map((_, i) => ({
        from: id(i),
        to: id(after(i)),
        tone: cyclic && i === n - 1 ? "new" : "idle",
      })),
      pointers: [
        { name: "slow", node: id(slow) },
        { name: "fast", node: id(fast) },
      ],
      ruler: null,
      readout: [
        `rounds ${rounds}`,
        ...(rounds > 0 && gap !== null
          ? [gap === 0 ? "fast caught slow" : `fast is ${gap} behind slow`]
          : []),
      ],
      states,
    };
  };

  b.emit({
    frame: frame("setup"),
    codeLine: 2,
    narration:
      n === 0
        ? "The list is empty, so slow and fast both start on null."
        : `slow and fast both start on the first node, ${name(0)}.`,
    detail:
      "If the list ends, fast simply reaches the end. If it loops, fast can never leave the loop, and it closes in on slow by one node every round, so it cannot jump over it.",
    phase: "setup",
    isMilestone: true,
  });

  let met = false;
  while (fast < n && after(fast) < n) {
    const gapBefore = behind();
    slow = after(slow);
    fast = after(after(fast));
    rounds += 1;
    b.bump("rounds");
    met = slow === fast;
    const gap = behind();
    b.emit({
      frame: frame("move"),
      codeLine: 4,
      narration: `slow takes one step to ${name(slow)} while fast takes two steps to ${name(fast)}${met ? ": they are on the same node" : ""}.`,
      detail:
        gapBefore !== null && gapBefore > 0 && gap !== null
          ? `Going around the loop, fast was ${gapBefore} behind slow and is now ${gap} behind. It gains exactly one node per round.`
          : undefined,
      phase: "move",
      isMilestone: met,
    });
    if (met) break;
  }

  b.emit({
    frame: frame("done"),
    codeLine: met ? 6 : 7,
    narration: met
      ? `fast could only come back around to slow through a loop, so the list has a cycle: true.`
      : n === 0
        ? "fast is null straight away, so there is no cycle: false."
        : `${fast === n ? "fast has run off the end of the list" : "fast is on the last node, and nothing follows it"}, so there is no cycle: false.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish(
    "linked-list-cycle",
    `${showList(values)}, ${cyclic ? `tail joins index ${pos}` : "no loop"}`,
    met ? "true" : "false",
  );
}

export const linkedListCycleModule: AlgorithmModule = {
  slug: "linked-list-cycle",
  inputs: [
    {
      name: "head",
      label: "List",
      kind: "numbers",
      default: "3, 2, 0, -4",
      help: `Up to ${MAX_NODES} whole numbers from -99 to 99. Leave empty for an empty list.`,
      max: MAX_NODES,
    },
    {
      name: "pos",
      label: "Last node points to index (-1 for no loop)",
      kind: "number",
      default: 1,
      min: -1,
      max: MAX_NODES - 1,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseNodes(raw["head"] ?? "", MAX_NODES);
    if (!list.ok) return list;
    const text = (raw["pos"] ?? "").trim();
    const pos = Number(text);
    if (text === "" || !Number.isInteger(pos) || pos < -1) {
      return { ok: false, error: "Enter -1 for no loop, or the index the last node points to." };
    }
    if (pos >= list.values.length) {
      return {
        ok: false,
        error: `There is no node at index ${pos}. Use -1 for no loop${list.values.length > 0 ? `, or 0 to ${list.values.length - 1}` : ""}.`,
      };
    }
    return { ok: true, parsed: { head: list.values, pos } };
  },
  run,
  presets: [
    { label: "Textbook loop", values: { head: "3, 2, 0, -4", pos: "1" } },
    { label: "No loop", values: { head: "1, 2, 3, 4, 5", pos: "-1" } },
    { label: "Long run-up, then a loop", values: { head: "5, 8, 13, 21, 34, 55, 89", pos: "3" } },
    { label: "Whole list is the loop", values: { head: "1, 2", pos: "0" } },
    { label: "Last node points to itself", values: { head: "7, 9, 4", pos: "2" } },
  ],
};

export default linkedListCycleModule;
