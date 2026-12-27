import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  BinsScene,
  CellState,
  CodeLineMap,
  ValidationResult,
} from "@/engine/types";

export const MAX_WORDS = 6;
export const MAX_LETTERS = 5;

const PSEUDOCODE: string[] = [
  "function groupAnagrams(words)",
  "  groups <- empty map (key -> words)",
  "  for each word",
  "    key <- the letters of word in sorted order",
  "    if key is new, groups[key] <- []",
  "    add word to groups[key]",
  "  return the groups",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function groupAnagrams(words) {",
    "  const groups = new Map();",
    "  for (const word of words) {",
    '    const key = [...word].sort().join("");',
    "    if (!groups.has(key))",
    "      groups.set(key, []);",
    "    groups.get(key).push(word);",
    "  }",
    "  return [...groups.values()];",
    "}",
  ],
  ts: [
    "function groupAnagrams(words: string[]) {",
    "  const groups = new Map<string, string[]>();",
    "  for (const word of words) {",
    '    const key = [...word].sort().join("");',
    "    if (!groups.has(key))",
    "      groups.set(key, []);",
    "    groups.get(key)!.push(word);",
    "  }",
    "  return [...groups.values()];",
    "}",
  ],
  py: [
    "def group_anagrams(words):",
    "    groups = {}",
    "    for word in words:",
    '        key = "".join(sorted(word))',
    "        if key not in groups:",
    "            groups[key] = []",
    "        groups[key].append(word)",
    "    return list(groups.values())",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 6, 7, 9],
  ts: [1, 2, 3, 4, 6, 7, 9],
  py: [1, 2, 3, 4, 6, 7, 8],
};

const quoted = (w: string): string => `"${w}"`;

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const words = parsed["strs"] as string[];
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const keys = words.map((w) => [...w].sort().join(""));
  const sizes = new Map<string, number>();
  for (const k of keys) sizes.set(k, (sizes.get(k) ?? 0) + 1);
  const bins: BinsScene["bins"] = [];

  const frame = (
    stage: string,
    word: number | null,
    bench: BinsScene["bench"],
    readout: string,
    bin: number | null = null,
  ): BinsScene => {
    const states: Record<number, CellState> = {};
    words.forEach((_, i) => {
      const placed = bins.some((x) => x.words.includes(i));
      states[i] =
        stage === "done" || (placed && i !== word) ? "visited" : i === word ? "active" : "idle";
    });
    if (bench.length > 0) states[words.length] = "frontier";
    return {
      kind: "scene",
      scene: "bins",
      stage,
      words,
      bench,
      benchSlots: Math.max(1, ...words.map((w) => w.length)),
      sorted: stage === "sort" || stage === "drop",
      bins: bins.map((x) => ({ key: x.key, words: [...x.words] })),
      binCount: sizes.size,
      binDepth: Math.max(...sizes.values()),
      current: word === null ? null : { word, bin },
      readout: [readout],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null, [], "no bins yet"),
    codeLine: 2,
    narration:
      "Two words are anagrams when their sorted letters are the same, so the sorted letters name the bin.",
    detail:
      "Comparing every word with every other word is slow. A key that is equal for all anagrams turns the comparison into one look-up in a hash map.",
    phase: "setup",
    isMilestone: true,
  });
  words.forEach((word, i) => {
    const letters = [...word];
    const key = keys[i]!;
    const raw = letters.map((text, slot) => ({ id: `l${i}-${slot}`, text, slot }));
    if (word !== "") {
      b.emit({
        frame: frame("spread", i, raw, `word ${word}`),
        codeLine: 3,
        narration: `Take ${quoted(word)} and lay out its letters.`,
        phase: "spread",
      });
    }
    const order = [...raw].sort((a, z) =>
      a.text < z.text ? -1 : a.text > z.text ? 1 : a.slot - z.slot,
    );
    // still listed in reading order, so each letter keeps its element and slides
    const placed = raw.map((l) => ({ ...l, slot: order.indexOf(l) }));
    b.emit({
      frame: frame("sort", i, placed, `key ${key === "" ? '""' : key}`),
      codeLine: 4,
      narration:
        word === ""
          ? "The empty word has no letters, so its key is empty too."
          : key === word
            ? `The letters of ${quoted(word)} are already in order, so the key is ${quoted(key)}.`
            : `Sort the letters: ${quoted(word)} becomes the key ${quoted(key)}.`,
      phase: "sort",
      isMilestone: true,
    });
    let bin = bins.findIndex((x) => x.key === key);
    const fresh = bin < 0;
    if (fresh) {
      bin = bins.length;
      bins.push({ key, words: [] });
    }
    bins[bin]!.words.push(i);
    b.bump("words placed");
    if (fresh) b.bump("bins");
    const first = words[bins[bin]!.words[0]!]!;
    b.emit({
      frame: frame("drop", i, placed, `bins ${bins.length}`, bin),
      codeLine: fresh ? 5 : 6,
      narration: fresh
        ? `No bin is called ${quoted(key)} yet, so open one and drop ${quoted(word)} in.`
        : `The bin ${quoted(key)} exists, so ${quoted(word)} joins ${quoted(first)} there.`,
      phase: "drop",
      isMilestone: true,
    });
  });
  const groups = bins.map((x) => `[${x.words.map((i) => quoted(words[i]!)).join(", ")}]`);
  b.emit({
    frame: frame("done", null, [], `bins ${bins.length}`),
    codeLine: 7,
    narration: `Every word is in its bin: ${bins.length} ${bins.length === 1 ? "group" : "groups"} of anagrams.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("group-anagrams", words.map(quoted).join(", "), `[${groups.join(", ")}]`);
}

export const groupAnagramsModule: AlgorithmModule = {
  slug: "group-anagrams",
  inputs: [
    {
      name: "strs",
      label: `Words (up to ${MAX_WORDS}, at most ${MAX_LETTERS} letters each)`,
      kind: "text",
      default: "eat, tea, tan, ate, nat, bat",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const parts = (raw["strs"] ?? "").split(",").map((p) => p.trim());
    if (parts.length > MAX_WORDS)
      return { ok: false, error: `Use at most ${MAX_WORDS} words so every bin stays readable.` };
    if (parts.some((p) => p === ""))
      return { ok: false, error: 'Separate the words with commas. Write "" for an empty word.' };
    const words = parts.map((p) => p.replace(/^"(.*)"$/, "$1"));
    if (!words.every((w) => /^[a-z]*$/.test(w)))
      return { ok: false, error: "Use lowercase letters a to z." };
    if (words.some((w) => w.length > MAX_LETTERS))
      return { ok: false, error: `Use at most ${MAX_LETTERS} letters per word.` };
    return { ok: true, parsed: { strs: words } };
  },
  run,
  cost: { time: "O(n·k log k)", space: "O(n·k)" },
  presets: [
    { label: "Three groups", values: { strs: "eat, tea, tan, ate, nat, bat" } },
    { label: "Longer words", values: { strs: "stop, pots, tops, spot, opt" } },
    { label: "No anagrams", values: { strs: "cat, dog, sun" } },
    { label: "Empty word", values: { strs: '"", a, ""' } },
  ],
};

export default groupAnagramsModule;
