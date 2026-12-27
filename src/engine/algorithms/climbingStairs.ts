import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  StairsScene,
  ValidationResult,
} from "@/engine/types";

export const MAX_STEPS = 10;

const PSEUDOCODE: string[] = [
  "function climbStairs(n)",
  "  ways[0] <- 1; ways[1] <- 1",
  "  for i from 2 to n",
  "    ways[i] <- ways[i - 1] + ways[i - 2]",
  "  return ways[n]",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function climbStairs(n) {",
    "  const ways = [1, 1];",
    "  for (let i = 2; i <= n; i++) {",
    "    ways[i] = ways[i - 1] + ways[i - 2];",
    "  }",
    "  return ways[n];",
    "}",
  ],
  ts: [
    "function climbStairs(n: number): number {",
    "  const ways = [1, 1];",
    "  for (let i = 2; i <= n; i++) {",
    "    ways[i] = ways[i - 1]! + ways[i - 2]!;",
    "  }",
    "  return ways[n]!;",
    "}",
  ],
  py: [
    "def climb_stairs(n):",
    "    ways = [1, 1]",
    "    for i in range(2, n + 1):",
    "        ways.append(ways[i-1] + ways[i-2])",
    "    return ways[n]",
  ],
};

const CODE_MAP: CodeLineMap = { js: [1, 2, 3, 4, 6], ts: [1, 2, 3, 4, 6], py: [1, 2, 3, 4, 5] };

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const n = parsed["n"] as number;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const ways: Array<number | null> = Array.from({ length: n + 1 }, (_, i) => (i < 2 ? 1 : null));

  const frame = (stage: string, current: number | null, readout: string): StairsScene => {
    const hops = current === null ? [] : [current - 1, current - 2];
    const states: Record<number, CellState> = {};
    ways.forEach((v, i) => {
      if (i === current) states[i] = "active";
      else if (hops.includes(i)) states[i] = "frontier";
      else if (stage === "done" && i === n) states[i] = "found";
      else states[i] = v === null ? "idle" : "visited";
    });
    return {
      kind: "scene",
      scene: "stairs",
      stage,
      ways: [...ways],
      current,
      hops,
      readout: [readout],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null, `${n} ${n === 1 ? "step" : "steps"}`),
    codeLine: 2,
    narration: "There is 1 way to stand on the ground (do nothing) and 1 way to reach step 1.",
    detail:
      "Each stair will show in how many different ways you can arrive on it. Counting from the ground up means every number we need is already there.",
    phase: "setup",
    isMilestone: true,
  });
  for (let i = 2; i <= n; i += 1) {
    const near = ways[i - 1]!;
    const far = ways[i - 2]!;
    ways[i] = near + far;
    b.bump("steps counted");
    b.emit({
      frame: frame("fill", i, `${near} + ${far} = ${near + far}`),
      codeLine: 4,
      narration: `The last hop onto step ${i} starts at step ${i - 1} or step ${i - 2}: ${near} + ${far} = ${near + far} ways.`,
      ...(i === 2
        ? {
            detail:
              "No route is counted twice, because a route has only one last hop. No route is missed either, because a hop is always 1 or 2 stairs.",
          }
        : {}),
      phase: "fill",
      isMilestone: i === 2 || i === n,
    });
  }
  const answer = ways[n]!;
  b.emit({
    frame: frame("done", null, `answer ${answer}`),
    codeLine: 5,
    narration: `The top is step ${n}, and it can be reached in ${answer} ${answer === 1 ? "way" : "ways"}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("climbing-stairs", `n = ${n}`, `Ways = ${answer}`);
}

export const climbingStairsModule: AlgorithmModule = {
  slug: "climbing-stairs",
  inputs: [{ name: "n", label: "Steps (n)", kind: "number", default: 6, min: 1, max: MAX_STEPS }],
  validate(raw: Record<string, string>): ValidationResult {
    const text = (raw["n"] ?? "").trim();
    const n = Number(text);
    if (text === "" || !Number.isInteger(n) || n < 1 || n > MAX_STEPS)
      return { ok: false, error: `n must be a whole number from 1 to ${MAX_STEPS}.` };
    return { ok: true, parsed: { n } };
  },
  run,
  cost: { time: "O(n)", space: "O(n)" },
  presets: [
    { label: "6 steps", values: { n: "6" } },
    { label: "3 steps", values: { n: "3" } },
    { label: "10 steps", values: { n: "10" } },
    { label: "1 step", values: { n: "1" } },
  ],
};

export default climbingStairsModule;
