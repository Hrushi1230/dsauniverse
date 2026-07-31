import { StepBuilder } from "@/engine/builder";
import type { AlgorithmModule, AlgorithmRun, ArrayFrame, CellState, ValidationResult } from "@/engine/types";

const MAX_ITEMS = 40;

const PSEUDOCODE: string[] = [
  "function binarySearch(a, target)",
  "  lo <- 0",
  "  hi <- length(a) - 1",
  "  while lo <= hi",
  "    mid <- floor((lo + hi) / 2)",
  "    if a[mid] = target",
  "      return mid",
  "    else if a[mid] < target",
  "      lo <- mid + 1",
  "    else",
  "      hi <- mid - 1",
  "  return -1",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function binarySearch(a, target) {",
    "  let lo = 0;",
    "  let hi = a.length - 1;",
    "  while (lo <= hi) {",
    "    const mid = Math.floor((lo + hi) / 2);",
    "    if (a[mid] === target) {",
    "      return mid;",
    "    } else if (a[mid] < target) {",
    "      lo = mid + 1;",
    "    } else {",
    "      hi = mid - 1;",
    "    }",
    "  }",
    "  return -1;",
    "}",
  ],
  ts: [
    "function binarySearch(a: number[], target: number): number {",
    "  let lo = 0;",
    "  let hi = a.length - 1;",
    "  while (lo <= hi) {",
    "    const mid = Math.floor((lo + hi) / 2);",
    "    if (a[mid] === target) {",
    "      return mid;",
    "    } else if (a[mid] < target) {",
    "      lo = mid + 1;",
    "    } else {",
    "      hi = mid - 1;",
    "    }",
    "  }",
    "  return -1;",
    "}",
  ],
  py: [
    "def binary_search(a, target):",
    "    lo = 0",
    "    hi = len(a) - 1",
    "    while lo <= hi:",
    "        mid = (lo + hi) // 2",
    "        if a[mid] == target:",
    "            return mid",
    "        elif a[mid] < target:",
    "            lo = mid + 1",
    "        else:",
    "            hi = mid - 1",
    "    return -1",
  ],
};

export function parseNumberList(raw: string): { ok: true; values: number[] } | { ok: false; error: string } {
  const text = raw.trim();
  if (text.length === 0) return { ok: false, error: "Enter at least one number, separated by commas." };
  const tokens = text
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  if (tokens.length === 0) return { ok: false, error: "Enter at least one number, separated by commas." };
  if (tokens.length > MAX_ITEMS) {
    return { ok: false, error: `That is ${tokens.length} numbers — please use ${MAX_ITEMS} or fewer so the animation stays readable.` };
  }
  const values: number[] = [];
  for (const token of tokens) {
    const value = Number(token);
    if (!Number.isFinite(value)) {
      return { ok: false, error: `"${token}" is not a number. Use plain numbers like 3, -7 or 12.5.` };
    }
    values.push(value);
  }
  return { ok: true, values };
}

function frameFor(
  values: number[],
  lo: number,
  hi: number,
  mid: number | null,
  extra?: { found?: number },
): ArrayFrame {
  const states: Record<number, CellState> = {};
  for (let i = 0; i < values.length; i += 1) {
    states[i] = i < lo || i > hi ? "excluded" : "idle";
  }
  if (mid !== null && mid >= 0 && mid < values.length) states[mid] = "compare";
  if (extra?.found !== undefined) states[extra.found] = "found";

  const pointers: ArrayFrame["pointers"] = [];
  if (lo <= hi) {
    pointers.push({ name: "lo", index: lo });
    pointers.push({ name: "hi", index: hi });
    if (mid !== null) pointers.push({ name: "mid", index: mid, color: "accent" });
  }

  return {
    kind: "array",
    values: [...values],
    states,
    pointers,
    ranges: lo <= hi ? [{ from: lo, to: hi, label: "search window", tone: "tint" }] : [],
  };
}

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const original = parsed["values"] as number[];
  const target = parsed["target"] as number;
  const values = [...original].sort((a, b) => a - b);
  const wasSorted = original.every((v, i) => v === values[i]);

  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG);
  let lo = 0;
  let hi = values.length - 1;
  let foundIndex = -1;

  b.emit({
    frame: frameFor(values, lo, hi, null),
    codeLine: 3,
    narration: `We start by looking at the whole sorted list and hunting for ${target}.`,
    detail: wasSorted
      ? "Binary search only works on sorted data, and this list already is."
      : "The list was sorted first, because binary search only works on sorted data.",
    phase: "setup",
    isMilestone: true,
  });

  while (lo <= hi) {
    b.bump("iterations");
    const mid = Math.floor((lo + hi) / 2);
    const midValue = values[mid]!;

    b.emit({
      frame: frameFor(values, lo, hi, mid),
      codeLine: 5,
      narration: `We jump straight to the middle of what is left, which holds ${midValue}.`,
      phase: "probe",
      isMilestone: true,
    });

    b.bump("comparisons");
    if (midValue === target) {
      foundIndex = mid;
      b.emit({
        frame: frameFor(values, mid, mid, mid, { found: mid }),
        codeLine: 7,
        narration: `The middle value is exactly ${target}, so the search is over.`,
        phase: "found",
        isMilestone: true,
      });
      break;
    }

    if (midValue < target) {
      b.emit({
        frame: frameFor(values, mid + 1, hi, mid),
        codeLine: 9,
        narration: `Middle value ${midValue} is smaller than ${target}, so everything to the left can be thrown away.`,
        phase: "narrow-right",
      });
      lo = mid + 1;
    } else {
      b.emit({
        frame: frameFor(values, lo, mid - 1, mid),
        codeLine: 11,
        narration: `Middle value ${midValue} is bigger than ${target}, so everything to the right can be thrown away.`,
        phase: "narrow-left",
      });
      hi = mid - 1;
    }
  }

  if (foundIndex === -1) {
    b.emit({
      frame: frameFor(values, lo, hi, null),
      codeLine: 12,
      narration: `The window has shrunk to nothing, which means ${target} is simply not in this list.`,
      phase: "done",
      isMilestone: true,
    });
  }

  const inputSummary = wasSorted
    ? `[${values.join(", ")}] (already sorted), target ${target}`
    : `[${original.join(", ")}] auto-sorted to [${values.join(", ")}], target ${target}`;

  const result =
    foundIndex === -1 ? `${target} not found` : `Found ${target} at index ${foundIndex}`;

  return b.finish("binary-search", inputSummary, result);
}

export const binarySearchModule: AlgorithmModule = {
  slug: "binary-search",
  inputs: [
    {
      name: "values",
      label: "Sorted numbers",
      kind: "numbers",
      default: "2, 5, 8, 12, 16, 23, 38, 56, 72, 91",
      help: "Up to 40 numbers. Unsorted input is sorted for you.",
      max: MAX_ITEMS,
    },
    { name: "target", label: "Target", kind: "number", default: 23, min: -9999, max: 9999 },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const list = parseNumberList(raw["values"] ?? "");
    if (!list.ok) return { ok: false, error: list.error };
    const targetRaw = (raw["target"] ?? "").trim();
    if (targetRaw.length === 0) return { ok: false, error: "Enter the number you want to search for." };
    const target = Number(targetRaw);
    if (!Number.isFinite(target)) {
      return { ok: false, error: `"${targetRaw}" is not a valid target number.` };
    }
    return { ok: true, parsed: { values: list.values, target } };
  },
  run,
  presets: [
    { label: "Found in the middle", values: { values: "2, 5, 8, 12, 16, 23, 38, 56, 72, 91", target: "23" } },
    { label: "Unsorted input", values: { values: "38, 5, 91, 12, 56, 2, 72, 16, 8, 23", target: "72" } },
    { label: "Worst case: missing & last", values: { values: "1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16", target: "17" } },
  ],
};

export default binarySearchModule;
