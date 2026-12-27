import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  StripScene,
  ValidationResult,
} from "@/engine/types";

/** 12 letters keep every cell and its number readable on a 290 px phone canvas. */
export const MAX_LETTERS = 12;

const PSEUDOCODE: string[] = [
  "function lengthOfLongestSubstring(s)",
  "  seen <- empty set; left <- 0; best <- 0",
  "  for right from 0 to length(s) - 1",
  "    while s[right] is in seen",
  "      remove s[left] from seen; left <- left + 1",
  "    add s[right] to seen",
  "    best <- max(best, right - left + 1)",
  "  return best",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function lengthOfLongestSubstring(s) {",
    "  const seen = new Set();",
    "  let left = 0, best = 0;",
    "  for (let right = 0; right < s.length; right++) {",
    "    while (seen.has(s[right])) {",
    "      seen.delete(s[left++]);",
    "    }",
    "    seen.add(s[right]);",
    "    best = Math.max(best, right - left + 1);",
    "  }",
    "  return best;",
    "}",
  ],
  ts: [
    "function lengthOfLongestSubstring(s: string): number {",
    "  const seen = new Set<string>();",
    "  let left = 0, best = 0;",
    "  for (let right = 0; right < s.length; right++) {",
    "    while (seen.has(s[right])) {",
    "      seen.delete(s[left++]);",
    "    }",
    "    seen.add(s[right]);",
    "    best = Math.max(best, right - left + 1);",
    "  }",
    "  return best;",
    "}",
  ],
  py: [
    "def length_of_longest_substring(s):",
    "    seen = set()",
    "    left = best = 0",
    "    for right in range(len(s)):",
    "        while s[right] in seen:",
    "            seen.remove(s[left])",
    "            left += 1",
    "        seen.add(s[right])",
    "        best = max(best, right - left + 1)",
    "    return best",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 4, 5, 6, 8, 9, 11],
  ts: [1, 2, 4, 5, 6, 8, 9, 11],
  py: [1, 2, 4, 5, 6, 8, 9, 10],
};

const say = (c: string): string => (c === " " ? "the space" : `"${c}"`);
const start = (c: string): string => (c === " " ? "The space" : `"${c}"`);

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const s = parsed["s"] as string;
  const n = s.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  let left = 0;
  /** one past the last letter inside the window */
  let end = 0;
  let best: { from: number; to: number } | null = null;
  const bestLength = (): number => (best ? best.to - best.from + 1 : 0);

  const frame = (stage: string, right: number | null, repeat: number | null = null): StripScene => {
    const done = stage === "done";
    const states: Record<number, CellState> = {};
    for (let i = 0; i < n; i += 1) {
      if (done) states[i] = best && i >= best.from && i <= best.to ? "found" : "visited";
      else if (repeat !== null && (i === repeat || i === right)) states[i] = "compare";
      else if (i < left) states[i] = "visited";
      else if (i < end) states[i] = "active";
      else states[i] = i === right ? "frontier" : "idle";
    }
    const inside = Array.from({ length: end - left }, (_, k) => left + k);
    return {
      kind: "scene",
      scene: "strip",
      stage,
      noun: "Text",
      cells: [...s],
      indexBase: 0,
      lanes: n === 0 ? [] : ["left", "right"],
      pointers:
        done || n === 0
          ? []
          : [
              { name: "left", index: left },
              ...(right === null ? [] : [{ name: "right", index: right }]),
            ],
      lens: done || end === left ? null : { from: left, to: end - 1 },
      best,
      arcs: repeat !== null && right !== null ? [{ from: repeat, to: right, tone: "clash" }] : [],
      tray: {
        label: "seen",
        capacity: n,
        items: done
          ? []
          : inside.map((at) => ({
              at,
              text: s[at]!,
              state: at === repeat ? ("compare" as const) : ("active" as const),
            })),
      },
      readout: done
        ? [{ text: `best ${bestLength()}`, mark: "best" }]
        : [{ text: `window ${end - left}` }, { text: `best ${bestLength()}`, mark: "best" }],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null),
    codeLine: 2,
    narration:
      n === 0
        ? "The text is empty, so there is no letter to read."
        : "The window starts empty, and so does the set of letters it has seen.",
    detail:
      "The window will always hold letters with no repeats. The right end reads new letters; the left end gives letters up only when a repeat forces it to.",
    phase: "setup",
    isMilestone: true,
  });

  for (let right = 0; right < n; right += 1) {
    const c = s[right]!;
    let repeat = s.slice(left, right).indexOf(c);
    repeat = repeat === -1 ? -1 : repeat + left;
    b.bump("letters read");

    if (repeat !== -1) {
      b.emit({
        frame: frame("repeat", right, repeat),
        codeLine: 4,
        narration: `${start(c)} at index ${right} is already in the window at index ${repeat}, so it cannot be added yet.`,
        detail:
          "Every window that still holds the earlier copy would contain this letter twice. So the left end must move past that copy.",
        phase: "repeat",
        isMilestone: true,
      });
      while (left <= repeat) {
        const dropped = left;
        left += 1;
        b.bump("letters dropped");
        const cleared = dropped === repeat;
        b.emit({
          frame: frame("drop", right, cleared ? null : repeat),
          codeLine: 5,
          narration: cleared
            ? `Drop the earlier ${say(c)} at index ${dropped}: the repeat is gone and left is now ${left}.`
            : `Drop ${say(s[dropped]!)} at index ${dropped} from the left; the repeat is still inside the window.`,
          phase: "drop",
        });
      }
    }

    end = right + 1;
    const length = end - left;
    const old = bestLength();
    b.emit({
      frame: frame("grow", right),
      codeLine: 6,
      narration:
        length > old
          ? `${start(c)} is not in the window, so add it: the window now has ${length} different ${length === 1 ? "letter" : "letters"}.`
          : `${start(c)} is not in the window, so add it: length ${length} does not beat the best of ${old}.`,
      phase: "grow",
    });
    if (length > old) {
      best = { from: left, to: right };
      b.emit({
        frame: frame("record", right),
        codeLine: 7,
        narration:
          old === 0
            ? `Length ${length} is the first result, so it is the best so far.`
            : `Length ${length} beats the best of ${old}, so it becomes the new best.`,
        phase: "record",
        isMilestone: true,
      });
    }
  }

  const answer = best ? s.slice(best.from, best.to + 1) : "";
  b.emit({
    frame: frame("done", null),
    codeLine: 8,
    narration: best
      ? `Every letter has been read: the longest run with no repeat is "${answer}", length ${bestLength()}.`
      : "With no letters there is no run at all, so the answer is 0.",
    phase: "done",
    isMilestone: true,
  });

  return b.finish(
    "longest-substring-without-repeating-characters",
    `"${s}"`,
    `Longest length = ${bestLength()}`,
  );
}

export const longestSubstringModule: AlgorithmModule = {
  slug: "longest-substring-without-repeating-characters",
  inputs: [
    {
      name: "s",
      label: `Text (up to ${MAX_LETTERS} characters)`,
      kind: "text",
      default: "abcabcbb",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const s = raw["s"] ?? "";
    if (s.length > MAX_LETTERS) {
      return {
        ok: false,
        error: `That is ${s.length} characters. Use at most ${MAX_LETTERS} so every letter stays readable.`,
      };
    }
    if (!/^[ -~]*$/.test(s)) {
      return {
        ok: false,
        error: "Use only plain English letters, digits, symbols and spaces.",
      };
    }
    return { ok: true, parsed: { s } };
  },
  run,
  presets: [
    { label: "Textbook", values: { s: "abcabcbb" } },
    { label: "Repeat deep in the window", values: { s: "pwwkew" } },
    { label: "One letter only", values: { s: "bbbbb" } },
    { label: "All different", values: { s: "planet" } },
    { label: "Best window at the end", values: { s: "aabcbdefg" } },
    { label: "Empty text", values: { s: "" } },
  ],
};

export default longestSubstringModule;
