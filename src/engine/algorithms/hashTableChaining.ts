import { StepBuilder } from "@/engine/builder";
import { count } from "@/engine/algorithms/rowInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  BucketsScene,
  CellState,
  CodeLineMap,
  ValidationResult,
} from "@/engine/types";

const MAX_CALLS = 8;
const MAX_CHAIN = 4;
const LARGEST = 999;
const SIZES = ["3", "4", "5", "6"];

interface Call {
  name: "add" | "find";
  key: number;
}

const PSEUDOCODE: string[] = [
  "function add(key)",
  "  i <- key mod number of buckets",
  "  for each k in buckets[i]",
  "    if k = key, stop: it is already there",
  "  put key at the end of buckets[i]",
  "function find(key)",
  "  i <- key mod number of buckets",
  "  for each k in buckets[i]",
  "    if k = key, return true",
  "  return false",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "class HashTable {",
    "  constructor(size) {",
    "    this.buckets = Array.from({ length: size }, () => []);",
    "  }",
    "  add(key) {",
    "    const i = key % this.buckets.length;",
    "    for (const k of this.buckets[i]) {",
    "      if (k === key) return;",
    "    }",
    "    this.buckets[i].push(key);",
    "  }",
    "  find(key) {",
    "    const i = key % this.buckets.length;",
    "    for (const k of this.buckets[i]) {",
    "      if (k === key) return true;",
    "    }",
    "    return false;",
    "  }",
    "}",
  ],
  ts: [
    "class HashTable {",
    "  private buckets: number[][];",
    "  constructor(size: number) {",
    "    this.buckets = Array.from({ length: size }, () => []);",
    "  }",
    "  add(key: number): void {",
    "    const i = key % this.buckets.length;",
    "    for (const k of this.buckets[i]!) {",
    "      if (k === key) return;",
    "    }",
    "    this.buckets[i]!.push(key);",
    "  }",
    "  find(key: number): boolean {",
    "    const i = key % this.buckets.length;",
    "    for (const k of this.buckets[i]!) {",
    "      if (k === key) return true;",
    "    }",
    "    return false;",
    "  }",
    "}",
  ],
  py: [
    "class HashTable:",
    "    def __init__(self, size):",
    "        self.buckets = [[] for _ in range(size)]",
    "    def add(self, key):",
    "        i = key % len(self.buckets)",
    "        for k in self.buckets[i]:",
    "            if k == key:",
    "                return",
    "        self.buckets[i].append(key)",
    "    def find(self, key):",
    "        i = key % len(self.buckets)",
    "        for k in self.buckets[i]:",
    "            if k == key:",
    "                return True",
    "        return False",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [5, 6, 7, 8, 10, 12, 13, 14, 15, 17],
  ts: [6, 7, 8, 9, 11, 13, 14, 15, 16, 18],
  py: [4, 5, 6, 7, 9, 10, 11, 12, 13, 15],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const calls = parsed["ops"] as Call[];
  const size = parsed["size"] as number;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const chains: Array<Array<{ id: string; key: number }>> = Array.from({ length: size }, () => []);
  const answers: Array<string | null> = calls.map(() => null);
  let stored = 0;
  let capacity = 1;
  {
    const seen = Array.from({ length: size }, () => new Set<number>());
    for (const c of calls) if (c.name === "add") seen[c.key % size]!.add(c.key);
    capacity = Math.max(1, ...seen.map((s) => s.size));
  }

  const frame = (
    stage: string,
    at: number | null,
    readout: string,
    here: { bucket: number; links: number; lit?: number; as?: CellState } | null = null,
  ): BucketsScene => {
    const track = calls.map((c, i) => ({
      text: `${c.name} ${c.key}`,
      sub: answers[i] ?? "",
      shown: answers[i] !== null,
      state: (i === at
        ? "active"
        : stage === "done" || (at !== null && i < at)
          ? "visited"
          : "idle") as CellState,
    }));
    const buckets = chains.map((_, k) => (k === here?.bucket ? "active" : "idle") as CellState);
    const drawn = chains.map((chain, k) =>
      chain.map((key, j) => ({
        id: key.id,
        text: String(key.key),
        state: (k === here?.bucket && j === here.lit ? here.as! : "visited") as CellState,
      })),
    );
    const states: Record<number, CellState> = {};
    [...track.map((t) => t.state), ...buckets, ...drawn.flat().map((k) => k.state)].forEach(
      (s, i) => (states[i] = s),
    );
    return {
      kind: "scene",
      scene: "buckets",
      stage,
      track,
      current: at,
      buckets,
      chains: drawn,
      capacity,
      walked: here ? { bucket: here.bucket, links: here.links } : null,
      readout: [readout],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null, `key mod ${size} = bucket`),
    codeLine: 1,
    narration: `The table has ${size} buckets, numbered 0 to ${size - 1}, and every key belongs to exactly one of them.`,
    detail:
      "The remainder after dividing by the number of buckets turns any key into a bucket number. To look a key up you do the same sum again, so you never search the other buckets. A real table keeps a value next to each key; here only the keys are drawn.",
    phase: "setup",
    isMilestone: true,
  });
  calls.forEach((c, i) => {
    const { key } = c;
    const adding = c.name === "add";
    const bucket = key % size;
    const chain = chains[bucket]!;
    const sum = `${key} mod ${size} = ${bucket}`;
    b.bump("calls");
    b.emit({
      frame: frame("hash", i, sum, { bucket, links: 0 }),
      codeLine: adding ? 2 : 7,
      narration: `${c.name} ${key}: ${key} divided by ${size} leaves ${bucket}, so ${
        adding ? "it belongs in" : "look only in"
      } bucket ${bucket}.`,
      phase: "hash",
      isMilestone: true,
    });
    for (let j = 0; j < chain.length; j += 1) {
      const k = chain[j]!.key;
      const same = k === key;
      const last = j === chain.length - 1;
      b.bump("keys compared");
      if (same) answers[i] = adding ? "" : "true";
      b.emit({
        frame: frame(same ? "match" : "compare", i, sum, {
          bucket,
          links: j + 1,
          lit: j,
          as: same ? "found" : "compare",
        }),
        codeLine: adding ? 4 : 9,
        narration: same
          ? adding
            ? `${key} is already in the chain, so nothing is added.`
            : `This key is ${key}, so return true.`
          : `The chain holds ${k} here, not ${key}${last ? ", and there is nothing after it." : ". Follow the arrow."}`,
        ...(j === 0 && adding && !same
          ? {
              detail: `Two keys in one bucket are a collision: ${k} also leaves ${bucket}. Nothing is lost, because the bucket keeps a chain.`,
            }
          : {}),
        phase: same ? "match" : "compare",
        isMilestone: same,
      });
      if (same) return;
    }
    if (adding) {
      const first = chain.length === 0;
      chain.push({ id: `k${i}`, key });
      stored += 1;
      b.emit({
        frame: frame("put", i, sum, {
          bucket,
          links: chain.length,
          lit: chain.length - 1,
          as: "active",
        }),
        codeLine: 5,
        narration: first
          ? `Bucket ${bucket} is empty, so ${key} starts its chain.`
          : `Hang ${key} on the end of the chain, after ${chain[chain.length - 2]!.key}.`,
        phase: "put",
        isMilestone: true,
      });
      return;
    }
    answers[i] = "false";
    b.emit({
      frame: frame("miss", i, sum, { bucket, links: chain.length }),
      codeLine: 10,
      narration:
        chain.length === 0
          ? `Bucket ${bucket} is empty, so ${key} is not in the table: return false.`
          : `The chain of bucket ${bucket} has ended, so ${key} is nowhere in the table: return false.`,
      phase: "miss",
      isMilestone: true,
    });
  });
  const longest = Math.max(...chains.map((c) => c.length));
  b.emit({
    frame: frame("done", null, `${count(stored, "key")} in ${size} buckets`),
    codeLine: 1,
    narration: `The longest chain has ${count(longest, "key")}, so that is the most any search here has to compare.`,
    detail:
      longest * size > 2 * Math.max(stored, 1) && longest > 1
        ? "Many keys landed in few buckets. A bad mix like this makes the table as slow as a list. More buckets, or a better hash, spread the keys out."
        : "Chains stay short while there are about as many buckets as keys. Real tables grow and place every key again when they fill up.",
    phase: "done",
    isMilestone: true,
  });
  const found = calls.flatMap((c, i) => (c.name === "find" ? [`${c.key} ${answers[i]}`] : []));
  return b.finish(
    "hash-table-chaining",
    `${size} buckets; ${calls.map((c) => `${c.name} ${c.key}`).join(", ")}`,
    `${count(stored, "key")} stored${found.length > 0 ? `; found: ${found.join(", ")}` : ""}`,
  );
}

export const hashTableChainingModule: AlgorithmModule = {
  slug: "hash-table-chaining",
  inputs: [
    {
      name: "ops",
      label: `Calls: add or find with a key from 0 to ${LARGEST} (up to ${MAX_CALLS})`,
      kind: "text",
      default: "add 12, add 7, add 22, add 4, find 22, find 17",
    },
    { name: "size", label: "Buckets", kind: "select", default: "5", options: SIZES },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const text = (raw["ops"] ?? "").trim();
    if (text === "") return { ok: false, error: "Enter at least one call, such as add 12." };
    if (!SIZES.includes(raw["size"] ?? ""))
      return { ok: false, error: `Choose ${SIZES.join(", ")} buckets.` };
    const size = Number(raw["size"]);
    const parts = text.split(",").map((p) => p.trim());
    if (parts.length > MAX_CALLS)
      return { ok: false, error: `Use at most ${MAX_CALLS} calls so every one stays readable.` };
    const ops: Call[] = [];
    const buckets = Array.from({ length: size }, () => new Set<number>());
    for (const part of parts) {
      const m = /^(add|find)\s+(\d+)$/i.exec(part);
      if (!m)
        return {
          ok: false,
          error: `"${part}" is not a call. Use add or find with a whole number.`,
        };
      const key = Number(m[2]);
      if (key > LARGEST) return { ok: false, error: `Use keys from 0 to ${LARGEST}.` };
      const name = m[1]!.toLowerCase() as Call["name"];
      ops.push({ name, key });
      if (name === "add") buckets[key % size]!.add(key);
    }
    const full = buckets.findIndex((s) => s.size > MAX_CHAIN);
    if (full >= 0)
      return {
        ok: false,
        error: `Bucket ${full} would get more than ${MAX_CHAIN} keys. Spread the keys out or use more buckets.`,
      };
    return { ok: true, parsed: { ops, size } };
  },
  run,
  presets: [
    {
      label: "Two keys collide",
      values: { ops: "add 12, add 7, add 22, add 4, find 22, find 17", size: "5" },
    },
    {
      label: "Everything in one bucket",
      values: { ops: "add 4, add 8, add 12, add 16, find 16, find 20", size: "4" },
    },
    {
      label: "Well spread out",
      values: { ops: "add 10, add 21, add 32, add 43, add 54, add 65, find 43", size: "6" },
    },
    { label: "Same key twice", values: { ops: "add 9, add 14, add 9, find 9", size: "5" } },
    { label: "Search an empty table", values: { ops: "find 8", size: "3" } },
  ],
};

export default hashTableChainingModule;
