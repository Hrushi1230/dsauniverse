import { StepBuilder } from "@/engine/builder";
import { count, parseRow, showRow } from "@/engine/algorithms/rowInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  ThermoScene,
  ValidationResult,
} from "@/engine/types";

export const MAX_DAYS = 8;

const PSEUDOCODE: string[] = [
  "function dailyTemperatures(temps)",
  "  answer <- all 0; stack <- [] (waiting days)",
  "  for each day i",
  "    while stack is not empty and temps[i] > temps[top]",
  "      j <- pop(); answer[j] <- i - j",
  "    push i",
  "  return answer",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function dailyTemperatures(temps) {",
    "  const answer = temps.map(() => 0);",
    "  const stack = [];",
    "  temps.forEach((today, i) => {",
    "    while (stack.length > 0 &&",
    "      today > temps[stack.at(-1)]) {",
    "      const j = stack.pop();",
    "      answer[j] = i - j;",
    "    }",
    "    stack.push(i);",
    "  });",
    "  return answer;",
    "}",
  ],
  ts: [
    "function dailyTemperatures(temps: number[]) {",
    "  const answer = temps.map(() => 0);",
    "  const stack: number[] = [];",
    "  temps.forEach((today, i) => {",
    "    while (stack.length > 0 &&",
    "      today > temps[stack.at(-1)!]!) {",
    "      const j = stack.pop()!;",
    "      answer[j] = i - j;",
    "    }",
    "    stack.push(i);",
    "  });",
    "  return answer;",
    "}",
  ],
  py: [
    "def daily_temperatures(temps):",
    "    answer = [0] * len(temps)",
    "    stack = []",
    "    for i, today in enumerate(temps):",
    "        while stack and today > temps[stack[-1]]:",
    "            j = stack.pop()",
    "            answer[j] = i - j",
    "        stack.append(i)",
    "    return answer",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 3, 4, 5, 8, 10, 12],
  ts: [1, 3, 4, 5, 8, 10, 12],
  py: [1, 3, 4, 5, 7, 8, 9],
};

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const temps = parsed["temperatures"] as number[];
  const n = temps.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const waits: Array<number | null> = temps.map(() => null);
  const stack: number[] = [];
  /* most days waiting at once, to reserve their row */
  let most = 1;
  temps.forEach((_, i) => {
    const waiting = temps.slice(0, i + 1).filter((t, j) => {
      const later = temps.slice(j + 1, i + 1);
      return later.every((x) => x <= t);
    });
    most = Math.max(most, waiting.length);
  });

  const frame = (
    stage: string,
    today: number | null,
    readout: string[],
    freed: number | null = null,
  ): ThermoScene => {
    const states: Record<number, CellState> = {};
    for (let i = 0; i < n; i += 1) {
      if (i === freed) states[i] = "found";
      else if (i === today) states[i] = "active";
      else if (stack.includes(i)) states[i] = "frontier";
      else if (waits[i] !== null) states[i] = "visited";
      else states[i] = "idle";
    }
    return {
      kind: "scene",
      scene: "thermo",
      stage,
      temps,
      waits: [...waits],
      waiting: [...stack],
      capacity: most,
      measure:
        freed === null || today === null
          ? null
          : { from: freed, to: today, label: count(today - freed, "day") },
      readout,
      states,
    };
  };

  b.emit({
    frame: frame("setup", null, ["nobody waiting"]),
    codeLine: 2,
    narration: "Each day waits until a warmer day comes; the stack holds the days still waiting.",
    detail:
      "Looking ahead from every day would read the same days again and again. Here each day joins the stack once and leaves it at most once.",
    phase: "setup",
    isMilestone: true,
  });
  for (let i = 0; i < n; i += 1) {
    const now = temps[i]!;
    let freed = 0;
    while (stack.length > 0 && now > temps[stack[stack.length - 1]!]!) {
      const j = stack.pop()!;
      waits[j] = i - j;
      freed += 1;
      b.bump("days answered");
      b.emit({
        frame: frame("free", i, [`${now} > ${temps[j]}`], j),
        codeLine: 5,
        narration: `Day ${i} is warmer than day ${j}: ${now} beats ${temps[j]}, so day ${j} waited ${count(i - j, "day")}.`,
        phase: "free",
        isMilestone: true,
      });
    }
    const top = stack[stack.length - 1];
    stack.push(i);
    b.bump("days read");
    const why =
      top === undefined
        ? freed > 0
          ? "nobody is left waiting"
          : "nobody is waiting yet"
        : `${now} is not warmer than the ${temps[top]} of day ${top}`;
    b.emit({
      frame: frame("wait", i, [`waiting ${stack.length}`]),
      codeLine: 6,
      narration: `Day ${i}: ${why}, so day ${i} joins the stack.`,
      ...(top === undefined
        ? {}
        : {
            detail:
              "The temperatures on the stack never rise from bottom to top. If the top is not beaten, nobody below it is either, so checking the top is enough.",
          }),
      phase: "wait",
    });
  }
  const left = stack.length;
  for (const j of stack) waits[j] = 0;
  stack.length = 0;
  const out = showRow(waits);
  b.emit({
    frame: frame("done", null, [count(n - left, "day") + " answered"]),
    codeLine: 7,
    narration: `No warmer day came for the last ${left === 1 ? "one" : left} waiting, so ${
      left === 1 ? "it keeps" : "they keep"
    } 0: return ${out}.`,
    phase: "done",
    isMilestone: true,
  });
  return b.finish("daily-temperatures", showRow(temps), out);
}

export const dailyTemperaturesModule: AlgorithmModule = {
  slug: "daily-temperatures",
  inputs: [
    {
      name: "temperatures",
      label: "Temperatures",
      kind: "numbers",
      default: "73, 74, 75, 71, 69, 72, 76, 73",
      help: `1 to ${MAX_DAYS} whole numbers from 1 to 100.`,
      max: MAX_DAYS,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["temperatures"] ?? "", { max: MAX_DAYS, low: 1, high: 100 });
    return row.ok ? { ok: true, parsed: { temperatures: row.values } } : row;
  },
  run,
  cost: { time: "O(n)", space: "O(n)" },
  presets: [
    { label: "Eight days", values: { temperatures: "73, 74, 75, 71, 69, 72, 76, 73" } },
    { label: "Warmer every day", values: { temperatures: "30, 40, 50, 60" } },
    { label: "Cooler, then hot", values: { temperatures: "80, 70, 60, 50, 90" } },
    { label: "Never warmer", values: { temperatures: "60, 55, 55, 40" } },
  ],
};

export default dailyTemperaturesModule;
