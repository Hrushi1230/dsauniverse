import { StepBuilder } from "@/engine/builder";
import { count, parseRow, showRow } from "@/engine/algorithms/rowInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  TileRowScene,
  ValidationResult,
} from "@/engine/types";

export const MAX_ITEMS = 10;

const PSEUDOCODE: string[] = [
  "function moveZeroes(nums)",
  "  write <- 0",
  "  for read from 0 to n - 1",
  "    if nums[read] is not 0",
  "      nums[write] <- nums[read]; write <- write + 1",
  "  fill nums from write to the end with 0",
  "  return nums",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function moveZeroes(nums) {",
    "  const n = nums.length;",
    "  let write = 0;",
    "  for (let read = 0; read < n; read++) {",
    "    if (nums[read] !== 0) {",
    "      nums[write] = nums[read];",
    "      write++;",
    "    }",
    "  }",
    "  nums.fill(0, write);",
    "  return nums;",
    "}",
  ],
  ts: [
    "function moveZeroes(nums: number[]): number[] {",
    "  const n = nums.length;",
    "  let write = 0;",
    "  for (let read = 0; read < n; read++) {",
    "    if (nums[read] !== 0) {",
    "      nums[write] = nums[read]!;",
    "      write++;",
    "    }",
    "  }",
    "  nums.fill(0, write);",
    "  return nums;",
    "}",
  ],
  py: [
    "def move_zeroes(nums):",
    "    write = 0",
    "    for read in range(len(nums)):",
    "        if nums[read] != 0:",
    "            nums[write] = nums[read]",
    "            write += 1",
    "    for i in range(write, len(nums)):",
    "        nums[i] = 0",
    "    return nums",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 3, 4, 5, 6, 10, 11],
  ts: [1, 3, 4, 5, 6, 10, 11],
  py: [1, 2, 3, 4, 5, 7, 9],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const input = parsed["nums"] as number[];
  const n = input.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const cells = input.map((v, i) => ({
    id: `v${i}`,
    value: v,
    from: undefined as number | undefined,
  }));

  /** `kept` slots are done; everything from there up to and including `read` is spare room */
  const frame = (
    stage: string,
    kept: number,
    read: number | null,
    write: number | null,
  ): TileRowScene => {
    const states: Record<number, CellState> = {};
    for (let i = 0; i < n; i += 1) {
      if (stage === "done") states[i] = "found";
      else if (stage === "fill") states[i] = i < kept ? "visited" : "active";
      else if (stage === "copy" && i === write) states[i] = "active";
      else if (i < kept) states[i] = "visited";
      else if (stage === "skip" && i === read) states[i] = "frontier";
      else states[i] = read !== null && i <= read ? "excluded" : "idle";
    }
    return {
      kind: "scene",
      scene: "tile-row",
      stage,
      size: n,
      tiles: cells.map((c, slot) => ({
        id: c.id,
        text: String(c.value),
        slot,
        state: states[slot]!,
        ...(c.from === undefined ? {} : { from: c.from }),
      })),
      lanes: ["read", "write"],
      pointers: [
        ...(read === null ? [] : [{ name: "read", index: read }]),
        ...(write === null || write >= n ? [] : [{ name: "write", index: write }]),
      ],
      zones: kept > 0 ? [{ from: 0, to: kept - 1, label: "kept" }] : [],
      readout: [
        `kept ${kept}`,
        `zeros ${stage === "setup" ? 0 : (read === null ? n : read + 1) - kept}`,
      ],
      states,
    };
  };

  b.emit({
    frame: frame("setup", 0, null, 0),
    codeLine: 2,
    narration: "write marks the next free slot; read will visit every value once.",
    detail:
      "write can never overtake read, so nothing that still has to be read is ever overwritten. That is why no second array is needed.",
    phase: "setup",
    isMilestone: true,
  });
  let write = 0;
  for (let read = 0; read < n; read += 1) {
    const value = cells[read]!.value;
    b.bump("values read");
    if (value === 0) {
      b.emit({
        frame: frame("skip", write, read, write),
        codeLine: 4,
        narration: `read finds a 0 at index ${read}, so it moves on and write stays at ${write}.`,
        phase: "skip",
      });
      continue;
    }
    if (read !== write) cells[write] = { id: `c${read}`, value, from: read };
    b.bump("values kept");
    b.emit({
      frame: frame("copy", write + 1, read, write),
      codeLine: 5,
      narration:
        read === write
          ? `${value} is not 0 and already sits at write, so it stays at index ${write}.`
          : `${value} is not 0: copy it from index ${read} to index ${write}.`,
      ...(read === write
        ? {}
        : {
            detail: `Index ${read} still shows the old ${value}, but it has been copied, so that slot is free.`,
          }),
      phase: "copy",
      isMilestone: true,
    });
    write += 1;
  }
  const zeros = n - write;
  if (zeros > 0) {
    for (let i = write; i < n; i += 1) cells[i] = { id: `z${i}`, value: 0, from: undefined };
    b.emit({
      frame: frame("fill", write, null, write),
      codeLine: 6,
      narration: `Everything worth keeping is in front, so write 0 into the last ${count(zeros, "slot")}.`,
      phase: "fill",
      isMilestone: true,
    });
  }
  const out = showRow(cells.map((c) => c.value));
  b.emit({
    frame: frame("done", write, null, null),
    codeLine: 7,
    narration:
      zeros === 0
        ? `There was no 0 to move: return ${out}.`
        : `The kept values are in their old order and the zeros are last: return ${out}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("move-zeroes", showRow(input), out);
}

export const moveZeroesModule: AlgorithmModule = {
  slug: "move-zeroes",
  inputs: [
    {
      name: "nums",
      label: "Numbers",
      kind: "numbers",
      default: "0, 1, 0, 3, 12",
      help: `1 to ${MAX_ITEMS} whole numbers from -99 to 99.`,
      max: MAX_ITEMS,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["nums"] ?? "", { max: MAX_ITEMS });
    return row.ok ? { ok: true, parsed: { nums: row.values } } : row;
  },
  run,
  presets: [
    { label: "Mixed", values: { nums: "0, 1, 0, 3, 12" } },
    { label: "Zeros in the middle", values: { nums: "4, 0, 5, 0, 0, 6" } },
    { label: "Nothing to move", values: { nums: "1, 2, 3" } },
    { label: "All zeros", values: { nums: "0, 0, 0" } },
  ],
};

export default moveZeroesModule;
