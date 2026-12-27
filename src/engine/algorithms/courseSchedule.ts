import { count } from "@/engine/algorithms/rowInput";
import { StepBuilder } from "@/engine/builder";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  RingScene,
  ValidationResult,
} from "@/engine/types";

const PSEUDOCODE: string[] = [
  "function canFinish(n, pairs)",
  "  needs[c] <- how many courses c waits for",
  "  ready <- every course with needs 0",
  "  for each course taken, in the order of ready",
  "    for each course c that waits for it",
  "      needs[c] <- needs[c] - 1",
  "      if needs[c] = 0, add c to ready",
  "  return true if all n courses were taken",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function canFinish(n, pairs) {",
    "  const needs = Array(n).fill(0);",
    "  const next = needs.map(() => []);",
    "  for (const [course, first] of pairs) {",
    "    needs[course]++;",
    "    next[first].push(course);",
    "  }",
    "  const ready = [];",
    "  for (let c = 0; c < n; c++)",
    "    if (needs[c] === 0) ready.push(c);",
    "  for (const taken of ready) {",
    "    for (const c of next[taken]) {",
    "      needs[c]--;",
    "      if (needs[c] === 0) ready.push(c);",
    "    }",
    "  }",
    "  return ready.length === n;",
    "}",
  ],
  ts: [
    "function canFinish(",
    "  n: number,",
    "  pairs: [number, number][],",
    "): boolean {",
    "  const needs: number[] = Array(n).fill(0);",
    "  const next: number[][] = needs.map(() => []);",
    "  for (const [course, first] of pairs) {",
    "    needs[course]! += 1;",
    "    next[first]!.push(course);",
    "  }",
    "  const ready: number[] = [];",
    "  for (let c = 0; c < n; c++)",
    "    if (needs[c] === 0) ready.push(c);",
    "  for (const taken of ready) {",
    "    for (const c of next[taken]!) {",
    "      needs[c]! -= 1;",
    "      if (needs[c] === 0) ready.push(c);",
    "    }",
    "  }",
    "  return ready.length === n;",
    "}",
  ],
  py: [
    "def can_finish(n, pairs):",
    "    needs = [0] * n",
    "    after = [[] for _ in range(n)]",
    "    for course, first in pairs:",
    "        needs[course] += 1",
    "        after[first].append(course)",
    "    ready = []",
    "    for c in range(n):",
    "        if needs[c] == 0:",
    "            ready.append(c)",
    "    for taken in ready:",
    "        for c in after[taken]:",
    "            needs[c] -= 1",
    "            if needs[c] == 0:",
    "                ready.append(c)",
    "    return len(ready) == n",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 5, 10, 11, 12, 13, 14, 17],
  ts: [4, 8, 13, 14, 15, 16, 17, 20],
  py: [1, 5, 10, 11, 12, 13, 15, 16],
};

export const MAX_COURSES = 6;
export const MAX_PAIRS = 9;
type Pair = [course: number, first: number];

const listed = (v: number[]): string =>
  v.length < 2 ? v.join("") : `${v.slice(0, -1).join(", ")} and ${v[v.length - 1]}`;

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const n = parsed["n"] as number;
  const pairs = parsed["pairs"] as Pair[];
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const needs = Array.from({ length: n }, (_, c) => pairs.filter((p) => p[0] === c).length);
  const ready = needs.flatMap((v, c) => (v === 0 ? [c] : []));
  const taken: number[] = [];
  /** courses whose arrows no longer hold anything up */
  const freed = new Set<number>();

  const frame = (stage: string, now: number | null): RingScene => {
    const over = stage === "done" || stage === "stuck";
    const nodes = needs.map((v, id): RingScene["nodes"][number] => {
      const has = taken.includes(id);
      return {
        id,
        sub: has ? "taken" : v === 0 ? "ready" : `needs ${v}`,
        state: over
          ? has
            ? stage === "done"
              ? "found"
              : "visited"
            : "excluded"
          : id === now
            ? "active"
            : has
              ? "visited"
              : v === 0
                ? "frontier"
                : "idle",
      };
    });
    const waiting = ready.slice(taken.length);
    return {
      kind: "scene",
      scene: "ring",
      stage,
      nodes,
      subChars: 7,
      edges: pairs.map(([to, from]) => ({
        from,
        to,
        tone:
          stage === "unlock" && from === now
            ? "hot"
            : freed.has(from)
              ? "gone"
              : stage === "stuck"
                ? "hot"
                : "idle",
      })),
      strip: {
        labels: ["order"],
        items: taken.map((c) => ({ node: c, state: nodes[c]!.state })),
      },
      readout: [
        over
          ? `answer ${stage === "done"}`
          : `ready ${waiting.length > 0 ? waiting.join(", ") : "none"}`,
      ],
      states: Object.fromEntries(nodes.map((v, i) => [i, v.state])),
    };
  };

  b.emit({
    frame: frame("setup", null),
    codeLine: 3,
    narration:
      ready.length === 0
        ? "Every course waits for another one, so none can be taken first."
        : pairs.length === 0
          ? "No course waits for another, so all of them are ready."
          : `An arrow goes from a course to one that waits for it. Without an arrow coming in, ${ready.length === 1 ? "course" : "courses"} ${listed(ready)} can start.`,
    detail:
      "The order does not matter here, only whether every course gets its turn. If the courses wait for each other in a circle, none of that circle ever becomes ready.",
    phase: "setup",
    isMilestone: true,
  });
  for (let at = 0; at < ready.length; at += 1) {
    const c = ready[at]!;
    taken.push(c);
    b.bump("courses taken");
    b.emit({
      frame: frame("take", c),
      codeLine: 4,
      narration: `Take course ${c}: it waits for nothing${pairs.some((p) => p[0] === c) ? " any more" : ""}. That makes ${taken.length} of ${n}.`,
      phase: "take",
      isMilestone: true,
    });
    const next = pairs.filter((p) => p[1] === c).map((p) => p[0]);
    freed.add(c);
    if (next.length === 0) continue;
    const fresh: number[] = [];
    for (const v of next) {
      needs[v]! -= 1;
      b.bump("arrows removed");
      if (needs[v] === 0) fresh.push(v);
    }
    ready.push(...fresh);
    const plural = next.length > 1;
    b.emit({
      frame: frame("unlock", c),
      codeLine: fresh.length > 0 ? 7 : 6,
      narration: `${plural ? "Courses" : "Course"} ${listed(next)} ${plural ? "each wait" : "waits"} for one course less, ${
        fresh.length === 0
          ? `but ${plural ? "none of them is" : "it is not"} ready yet`
          : fresh.length === next.length
            ? `so ${plural ? "they are" : "it is"} ready now`
            : `so course${fresh.length > 1 ? "s" : ""} ${listed(fresh)} ${fresh.length > 1 ? "are" : "is"} ready now`
      }.`,
      phase: "unlock",
    });
  }
  const ok = taken.length === n;
  const left = needs.flatMap((v, c) => (v > 0 ? [c] : []));
  b.emit({
    frame: frame(ok ? "done" : "stuck", null),
    codeLine: 8,
    narration: ok
      ? `All ${count(n, "course")} got a turn, so return true.`
      : `Nothing is ready, yet ${count(left.length, "course")} ${left.length === 1 ? "is" : "are"} left (${left.join(", ")}). Return false.`,
    ...(ok
      ? {}
      : {
          detail:
            "Each course that is left waits for another one that is left. Following those arrows backwards must lead round in a circle.",
        }),
    phase: ok ? "done" : "stuck",
    isMilestone: true,
  });
  return b.finish(
    "course-schedule",
    `${count(n, "course")}, needs [${pairs.map((p) => p.join("-")).join(", ")}]`,
    `Can finish = ${ok}`,
  );
}

export const courseScheduleModule: AlgorithmModule = {
  slug: "course-schedule",
  inputs: [
    { name: "n", label: "Courses", kind: "number", default: 6, min: 1, max: MAX_COURSES },
    {
      name: "pairs",
      label: `Needs (up to ${MAX_PAIRS}; 1-0 means course 1 needs course 0)`,
      kind: "text",
      default: "1-0, 2-0, 3-1, 3-2, 4-3, 5-2",
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const text = (raw["n"] ?? "").trim();
    const n = Number(text);
    if (text === "" || !Number.isInteger(n) || n < 1 || n > MAX_COURSES)
      return { ok: false, error: `Use a whole number of courses from 1 to ${MAX_COURSES}.` };
    const list = (raw["pairs"] ?? "").trim();
    const parts = list === "" ? [] : list.split(",").map((p) => p.trim());
    if (parts.length > MAX_PAIRS)
      return { ok: false, error: `Use at most ${MAX_PAIRS} pairs so the arrows stay readable.` };
    const pairs: Pair[] = [];
    for (const part of parts) {
      const m = /^(\d+)\s*-\s*(\d+)$/.exec(part);
      if (!m) return { ok: false, error: `"${part}" is not a pair. Write it like 1-0.` };
      const [course, first] = [Number(m[1]), Number(m[2])];
      if (course >= n || first >= n)
        return { ok: false, error: `"${part}" uses a course that is not between 0 and ${n - 1}.` };
      if (course === first)
        return { ok: false, error: `Course ${course} cannot be drawn waiting for itself.` };
      if (pairs.some((p) => p[0] === course && p[1] === first))
        return { ok: false, error: `"${part}" is listed twice.` };
      pairs.push([course, first]);
    }
    return { ok: true, parsed: { n, pairs } };
  },
  run,
  cost: { time: "O(n + pairs)", space: "O(n + pairs)" },
  presets: [
    { label: "Can finish", values: { n: "6", pairs: "1-0, 2-0, 3-1, 3-2, 4-3, 5-2" } },
    { label: "Circle in the middle", values: { n: "5", pairs: "1-0, 2-1, 3-2, 1-3, 4-3" } },
    { label: "Two wait for each other", values: { n: "2", pairs: "1-0, 0-1" } },
    { label: "No needs", values: { n: "4", pairs: "" } },
    { label: "One long chain", values: { n: "5", pairs: "0-1, 1-2, 2-3, 3-4" } },
  ],
};

export default courseScheduleModule;
