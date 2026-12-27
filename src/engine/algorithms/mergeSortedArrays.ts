import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  ArrayFrame,
  CellState,
  CodeLineMap,
  ValidationResult,
} from "@/engine/types";

const MAX_EACH = 8;

const PSEUDOCODE: string[] = [
  "function merge(nums1, m, nums2, n)",
  "  p1 <- m - 1; p2 <- n - 1; write <- m + n - 1",
  "  while p2 >= 0",
  "    if p1 >= 0 and nums1[p1] > nums2[p2]",
  "      nums1[write] <- nums1[p1]; p1 <- p1 - 1",
  "    else",
  "      nums1[write] <- nums2[p2]; p2 <- p2 - 1",
  "    write <- write - 1",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function merge(nums1, m, nums2, n) {",
    "  let p1 = m - 1, p2 = n - 1, write = m + n - 1;",
    "  while (p2 >= 0) {",
    "    if (p1 >= 0 && nums1[p1] > nums2[p2]) {",
    "      nums1[write] = nums1[p1--];",
    "    } else {",
    "      nums1[write] = nums2[p2--];",
    "    }",
    "    write--;",
    "  }",
    "}",
  ],
  ts: [
    "function merge(nums1: number[], m: number, nums2: number[], n: number): void {",
    "  let p1 = m - 1, p2 = n - 1, write = m + n - 1;",
    "  while (p2 >= 0) {",
    "    if (p1 >= 0 && nums1[p1] > nums2[p2]) {",
    "      nums1[write] = nums1[p1--];",
    "    } else {",
    "      nums1[write] = nums2[p2--];",
    "    }",
    "    write--;",
    "  }",
    "}",
  ],
  py: [
    "def merge(nums1, m, nums2, n):",
    "    p1, p2, write = m - 1, n - 1, m + n - 1",
    "    while p2 >= 0:",
    "        if p1 >= 0 and nums1[p1] > nums2[p2]:",
    "            nums1[write] = nums1[p1]",
    "            p1 -= 1",
    "        else:",
    "            nums1[write] = nums2[p2]",
    "            p2 -= 1",
    "        write -= 1",
  ],
};

/** Pseudocode line (by index) to the listing line that does it. */
const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 7, 9],
  ts: [1, 2, 3, 4, 5, 6, 7, 9],
  py: [1, 2, 3, 4, 5, 7, 8, 10],
};

const plural = (n: number, w: string): string => `${n} ${w}${n === 1 ? "" : "s"}`;

interface Board {
  /** the real contents of nums1, spare slots included */
  nums1: number[];
  nums2: number[];
  m: number;
  p1: number;
  p2: number;
  write: number;
  /** the slot written on this step, if any */
  placed: number | null;
  /** highlight the two values being compared */
  comparing: boolean;
  /** the source of the value just written */
  from: "nums1" | "nums2" | null;
}

function frameFor(bd: Board): ArrayFrame {
  const states: Record<number, CellState> = {};
  for (let i = 0; i < bd.nums1.length; i += 1) {
    // unread nums1 | free to overwrite (empty or stale) | already in its final slot
    if (i <= bd.p1) states[i] = "idle";
    else if (i <= bd.write) states[i] = "excluded";
    else states[i] = "sorted";
  }
  if (bd.comparing && bd.p1 >= 0) states[bd.p1] = "compare";
  if (bd.from === "nums1" && bd.p1 >= 0) states[bd.p1] = "compare";
  if (bd.placed !== null) states[bd.placed] = "active";

  const pointers: ArrayFrame["pointers"] = [];
  if (bd.p1 >= 0) pointers.push({ name: "p1", index: bd.p1, color: "accent" });
  if (bd.write >= 0 && bd.p2 >= 0) {
    pointers.push({ name: "write", index: bd.write, color: "warning" });
  }

  const bufStates: Record<number, CellState> = {};
  for (let j = 0; j < bd.nums2.length; j += 1) {
    if (j > bd.p2) bufStates[j] = "visited";
    else if (j === bd.p2 && (bd.comparing || bd.from === "nums2")) bufStates[j] = "compare";
    else bufStates[j] = "idle";
  }

  return {
    kind: "array",
    values: [...bd.nums1],
    states,
    pointers,
    // names the top row; without it the student sees an unlabelled row above "nums2"
    ranges: [{ from: 0, to: bd.nums1.length - 1, label: "nums1", tone: "tint" }],
    reserveBuffer: true,
    buffer: {
      from: bd.m,
      slots: bd.nums2.length,
      values: [...bd.nums2],
      states: bufStates,
      label: bd.p2 >= 0 ? `nums2 · p2 = ${bd.p2}` : "nums2 · all used",
    },
  };
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const first = parsed["first"] as number[];
  const nums2 = parsed["second"] as number[];
  const m = first.length;
  const n = nums2.length;
  const nums1 = [...first, ...Array.from({ length: n }, () => 0)];
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const bd: Board = {
    nums1,
    nums2,
    m,
    p1: m - 1,
    p2: n - 1,
    write: m + n - 1,
    placed: null,
    comparing: false,
    from: null,
  };

  b.emit({
    frame: frameFor(bd),
    codeLine: 2,
    narration:
      n === 0
        ? "nums2 is empty, so nums1 is already the merged answer."
        : `nums1 holds ${plural(m, "real value")} followed by ${plural(n, "empty slot")}. We will fill it starting from the back, with three pointers: p1 and p2 at the last real values, and write at the last slot.`,
    detail:
      "Filling from the front would overwrite values in nums1 that we have not read yet. The back is empty space, so the biggest values go there first and nothing unread is ever overwritten.",
    phase: "setup",
    isMilestone: true,
  });

  while (bd.p2 >= 0) {
    const w = bd.write;
    const b2 = nums2[bd.p2]!;
    if (bd.p1 >= 0) {
      const a = nums1[bd.p1]!;
      bd.comparing = true;
      b.bump("comparisons");
      b.emit({
        frame: frameFor(bd),
        codeLine: 4,
        narration: `We compare the last unmerged values, ${a} in nums1 and ${b2} in nums2. The bigger one belongs in slot ${w}, the last free slot.`,
        phase: "compare",
      });
      bd.comparing = false;
      if (a > b2) {
        nums1[w] = a;
        bd.placed = w;
        bd.from = "nums1";
        b.bump("writes");
        b.emit({
          frame: frameFor(bd),
          codeLine: 5,
          narration: `${a} is bigger than ${b2}, so ${a} is copied from slot ${bd.p1} of nums1 into slot ${w}.`,
          phase: "place",
        });
        bd.p1 -= 1;
      } else {
        nums1[w] = b2;
        bd.placed = w;
        bd.from = "nums2";
        b.bump("writes");
        b.emit({
          frame: frameFor(bd),
          codeLine: 7,
          narration:
            a === b2
              ? `${b2} in nums2 is no smaller than ${a}, so ${b2} from nums2 goes into slot ${w}.`
              : `${b2} in nums2 is bigger than ${a}, so ${b2} from nums2 goes into slot ${w}.`,
          phase: "place",
        });
        bd.p2 -= 1;
      }
    } else {
      nums1[w] = b2;
      bd.placed = w;
      bd.from = "nums2";
      b.bump("writes");
      b.emit({
        frame: frameFor(bd),
        codeLine: 7,
        narration: `Everything in nums1 has been used, so the next value of nums2, ${b2}, goes into slot ${w}.`,
        phase: "place",
      });
      bd.p2 -= 1;
    }
    bd.write -= 1;
    bd.placed = null;
    bd.from = null;
  }

  if (n > 0)
    b.emit({
      frame: frameFor(bd),
      codeLine: 3,
      narration:
        bd.p1 >= 0
          ? `nums2 is used up. The ${plural(bd.p1 + 1, "value")} still at the front of nums1 ${bd.p1 === 0 ? "is" : "are"} already in the right place, so the merge is finished.`
          : "Both arrays are used up, so the merge is finished.",
      phase: "done",
      isMilestone: true,
    });

  return b.finish(
    "merge-sorted-arrays",
    `nums1 = [${first.join(", ")}] (m = ${m}), nums2 = [${nums2.join(", ")}] (n = ${n})`,
    `nums1 = [${nums1.join(", ")}]`,
  );
}

function parseSide(
  raw: string,
  name: string,
): { ok: true; values: number[] } | { ok: false; error: string } {
  const tokens = raw
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  if (tokens.length > MAX_EACH) {
    return {
      ok: false,
      error: `${name} has more than ${MAX_EACH} numbers; use fewer so every step stays readable.`,
    };
  }
  const values: number[] = [];
  for (const t of tokens) {
    const v = Number(t);
    if (!Number.isInteger(v))
      return { ok: false, error: `"${t}" in ${name} is not a whole number.` };
    values.push(v);
  }
  for (let i = 1; i < values.length; i += 1) {
    if (values[i]! < values[i - 1]!) {
      return {
        ok: false,
        error: `${name} must be sorted from smallest to largest, but ${values[i]} comes after ${values[i - 1]}.`,
      };
    }
  }
  return { ok: true, values };
}

export const mergeSortedArraysModule: AlgorithmModule = {
  slug: "merge-sorted-arrays",
  inputs: [
    {
      name: "first",
      label: "nums1 (the m real values, sorted)",
      kind: "text",
      default: "1, 2, 3",
    },
    { name: "second", label: "nums2 (sorted)", kind: "text", default: "2, 5, 6" },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const a = parseSide(raw["first"] ?? "", "nums1");
    if (!a.ok) return { ok: false, error: a.error };
    const c = parseSide(raw["second"] ?? "", "nums2");
    if (!c.ok) return { ok: false, error: c.error };
    if (a.values.length + c.values.length === 0) {
      return { ok: false, error: "Enter at least one number in nums1 or nums2." };
    }
    return { ok: true, parsed: { first: a.values, second: c.values } };
  },
  run,
  presets: [
    { label: "Textbook", values: { first: "1, 2, 3", second: "2, 5, 6" } },
    { label: "nums2 is all smaller", values: { first: "4, 5, 6", second: "1, 2, 3" } },
    { label: "nums1 is empty (m = 0)", values: { first: "", second: "1, 4" } },
    { label: "nums2 is empty (n = 0)", values: { first: "1, 3", second: "" } },
    { label: "Many equal values", values: { first: "2, 2, 2", second: "2, 2" } },
  ],
};

export default mergeSortedArraysModule;
