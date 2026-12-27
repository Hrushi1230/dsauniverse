import { describe, expect, it } from "vitest";
import { getModuleForProblem } from "@/engine/registry";
import type { ThermoScene, TowersScene } from "@/engine/types";
import { lists, play, rng, row } from "./questionSweep";

const tower = (f: TowersScene, k: number): number[] =>
  f.plates
    .filter((p) => p.tower === k)
    .sort((a, z) => a.level - z.level)
    .map((p) => Number(p.text));
const level = (f: TowersScene): boolean =>
  [0, 1].every((k) => {
    const have = f.plates.filter((p) => p.tower === k).map((p) => p.level);
    return have.sort().every((x, i) => x === i) && have.length <= (f.towers[k]?.capacity ?? 0);
  });

type Call = [string, number?];
/** Random legal calls: never more than five values, never a read while empty. */
function programs(seed: number, runs: number, reads: string[], free: string[]): Call[][] {
  const r = rng(seed);
  return Array.from({ length: runs }, (_, k) => {
    const span = k % 2 ? 3 : 99;
    let stored = 0;
    return Array.from({ length: 1 + r(8) }, (): Call => {
      const pick = r(6);
      if (free.length > 0 && pick === 5) return [free[0]!];
      if (stored > 0 && (pick < 3 || stored === 5)) {
        const name = reads[r(reads.length)]!;
        if (name === "pop") stored -= 1;
        return [name];
      }
      stored += 1;
      return ["push", r(2 * span + 1) - span];
    }).filter(Boolean);
  });
}
const text = (ops: Call[]): string => ops.map((o) => o.join(" ")).join(", ");
/** The answers shown in the track are exactly those of the calls already made. */
function trackProblems(f: TowersScene, answers: string[], told: boolean): string | null {
  for (const [i, t] of f.track.entries()) {
    if (t.sub !== answers[i]) return `answer ${i}`;
    const past = f.stage === "done" || (f.current !== null && i < f.current);
    if (t.shown !== (past || (i === f.current && told))) return `answer ${i} shown too early`;
    if (t.state !== (past ? "visited" : i === f.current ? "active" : "idle")) return `call ${i}`;
  }
  return null;
}

describe("min stack", () => {
  it("mins always holds the smallest value at each height", () => {
    const failures: string[] = [];
    for (const ops of programs(11, 400, ["pop", "top", "getMin"], [])) {
      const history: number[][] = [];
      const model: number[] = [];
      const answers = ops.map(([name, x]) => {
        if (name === "push") model.push(x!);
        if (name === "pop") model.pop();
        history.push([...model]);
        if (name === "top") return String(model[model.length - 1]);
        if (name === "getMin") return String([...model].sort((a, z) => a - z)[0]);
        return "";
      });
      const want = `[${answers.map((a) => a || "null").join(", ")}]`;
      const { out } = play<TowersScene>("min-stack", { ops: text(ops) }, want, (s) => {
        const { f, bad, say, nums } = s;
        if (!level(f)) bad("plates float or overflow");
        const wrong = trackProblems(f, answers, f.stage === "read");
        if (wrong) bad(wrong);
        if (f.current === null) return;
        const [name, x] = ops[f.current]!;
        const now = history[f.current]!;
        const before = history[f.current - 1] ?? [];
        const lows = now.map((_, i) => Math.min(...now.slice(0, i + 1)));
        if (tower(f, 0).join() !== now.join()) bad("values");
        if (tower(f, 1).join() !== (f.stage === "push" ? lows.slice(0, -1) : lows).join())
          bad("mins");
        const lit = f.plates.filter((p) => p.state === "active" || p.state === "found");
        const low = lows[lows.length - 1];
        const old = before.length > 0 ? Math.min(...before) : undefined;
        if (f.stage === "push") {
          if (nums.join() !== [x, x].join() || lit[0]?.text !== String(x)) bad("push");
        } else if (f.stage === "mins") {
          if (lit.length !== 1 || lit[0]!.tower !== 1 || lit[0]!.text !== String(low)) bad("lit");
          const expected =
            old === undefined
              ? [x]
              : x! < old
                ? [x, old, x]
                : [x, old].concat(x === old ? [] : [old]);
          const seen = x === old ? [nums[0], old] : nums;
          if (seen.join() !== expected.join()) bad("sentence");
          if (x === old && !say.includes("equals")) bad("sentence for equal values");
        } else if (f.stage === "pop") {
          if (nums[0] !== before[before.length - 1]) bad("popped value");
          if (now.length > 0 && nums[1] !== low) bad("minimum after pop");
          if (now.length > 0 && say.includes("still") !== (low === old)) bad("still / back to");
          if (now.length === 0 && !say.includes("both stacks are empty")) bad("empty");
        } else if (f.stage === "read") {
          if (nums.join() !== answers[f.current]) bad("answer");
          if (lit.length !== 1 || lit[0]!.tower !== (name === "getMin" ? 1 : 0)) bad("lit");
        }
        const readout = f.stage === "push" ? null : now.length === 0 ? "empty" : `min ${low}`;
        if (readout && f.readout[f.readout.length - 1] !== readout) bad("readout");
      });
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("queue from two stacks", () => {
  it("behaves like a real queue and pours only when it must", () => {
    const failures: string[] = [];
    for (const ops of programs(12, 500, ["pop", "peek"], ["empty"])) {
      const queue: number[] = [];
      const after: number[][] = [];
      const answers = ops.map(([name, x]) => {
        const reply = { push: "", empty: String(queue.length === 0) }[name] ?? String(queue[0]);
        if (name === "push") queue.push(x!);
        if (name === "pop") queue.shift();
        after.push([...queue]);
        return reply;
      });
      const want = `[${answers.map((a) => a || "null").join(", ")}]`;
      const { out } = play<TowersScene>(
        "implement-queue-using-stacks",
        { ops: text(ops) },
        want,
        ({ f, prev, bad, say, nums }) => {
          if (!level(f)) bad("plates float or overflow");
          const told = ["pop", "peek", "empty"].includes(f.stage);
          const wrong = trackProblems(f, answers, told);
          if (wrong) bad(wrong);
          if (f.current === null) return;
          const [name, x] = ops[f.current]!;
          // out read from the top, then in read from the bottom, is the queue
          const order = [...tower(f, 1).reverse(), ...tower(f, 0)];
          const true_ =
            f.stage === "check" || f.stage === "pour"
              ? (after[f.current - 1] ?? [])
              : after[f.current]!;
          if (f.stage !== "pour" && order.join() !== true_.join()) bad(`order ${order}`);
          if (f.readout[0] !== `stored ${true_.length}`) bad("stored");
          const oldest = true_.length > 0 ? `oldest ${true_[0]}` : "empty";
          if (f.readout[1] !== oldest) bad("oldest");
          if (f.stage === "check") {
            const pours = tower(f, 1).length === 0;
            if (say.includes("out is empty") !== pours) bad("reason to pour");
          }
          if (f.stage === "pour") {
            const plate = prev!.plates.filter((p) => p.tower === 0).at(-1)!;
            const now = f.plates.find((p) => p.id === plate.id)!;
            if (now.tower !== 1 || now.state !== "active" || nums[0] !== Number(plate.text))
              bad("poured plate");
            if (tower(f, 0).length !== tower(prev!, 0).length - 1) bad("poured more than one");
            if (say.includes("oldest") !== (tower(f, 0).length === 0)) bad("sentence");
          }
          if (f.stage === "push" && (nums.join() !== [x, x].join() || tower(f, 0).at(-1) !== x))
            bad("push");
          if ((f.stage === "pop" || f.stage === "peek") && nums[0] !== Number(answers[f.current]))
            bad("answer");
          if ((f.stage === "pop" || f.stage === "peek") && prev!.stage === "pour")
            if (tower(prev!, 0).length > 0) bad("poured only half");
          if (f.stage === "empty") {
            if (!say.includes(answers[f.current]!)) bad("answer");
            if (true_.length > 0 && nums[0] !== true_.length) bad("count");
          }
          if (told && f.stage !== name) bad("wrong call");
        },
      );
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });

  it("moves each plate at most three times", () => {
    const mod = getModuleForProblem("implement-queue-using-stacks")!;
    for (const ops of programs(13, 200, ["pop", "peek"], ["empty"])) {
      const v = mod.validate({ ops: text(ops) });
      if (!v.ok) throw new Error(v.error);
      const steps = mod.run(v.parsed).steps;
      const pushes = ops.filter((o) => o[0] === "push").length;
      expect(steps[steps.length - 1]!.counters["plates moved"] ?? 0).toBeLessThanOrEqual(
        3 * pushes,
      );
    }
  });
});

type Tree = number | { op: string; a: Tree; z: Tree };
describe("reverse polish notation", () => {
  // build expression trees, so the answer comes from the tree and not from a stack
  const value = (t: Tree): number => {
    if (typeof t === "number") return t;
    const [a, z] = [value(t.a), value(t.z)];
    if (t.op === "+") return a + z;
    if (t.op === "-") return a - z;
    if (t.op === "*") return a * z;
    const q = Math.floor(Math.abs(a) / Math.abs(z));
    return a < 0 !== z < 0 && q !== 0 ? -q : q;
  };
  const write = (t: Tree): string[] =>
    typeof t === "number" ? [String(t)] : [...write(t.a), ...write(t.z), t.op];
  const steps = (t: Tree): Array<[number, string, number, number]> =>
    typeof t === "number"
      ? []
      : [...steps(t.a), ...steps(t.z), [value(t.a), t.op, value(t.z), value(t)]];
  it("applies every operator to the right two values in the right order", () => {
    const r = rng(14);
    const grow = (leaves: number, span: number): Tree => {
      if (leaves === 1) return r(2 * span + 1) - span;
      const left = 1 + r(leaves - 1);
      return { op: "+-*/"[r(4)]!, a: grow(left, span), z: grow(leaves - left, span) };
    };
    const failures: string[] = [];
    let played = 0;
    for (let k = 0; k < 900; k += 1) {
      const t = grow(1 + r(5), k % 2 ? 9 : 200);
      const all = steps(t);
      if (all.some(([, op, z, v]) => (op === "/" && z === 0) || !(Math.abs(v) <= 9999))) continue;
      played += 1;
      const done: typeof all = [];
      const { out } = play<TowersScene>(
        "evaluate-reverse-polish-notation",
        { tokens: write(t).join(" ") },
        `Value = ${value(t)}`,
        ({ f, bad, say, nums }) => {
          if (!level(f)) bad("plates float or overflow");
          if (f.plates.some((p) => p.text === "-0" || p.text === "NaN")) bad("plate text");
          const next = all[done.length];
          if (f.stage === "take") {
            const [a, op, z] = next!;
            const bench = f.plates.filter((p) => p.tower === -1).sort((x, y) => x.level - y.level);
            if (bench.map((p) => p.text).join() !== [a, z].join()) bad("bench order");
            if (f.bench?.op !== op || f.readout[0] !== `${a} ${op} ${z}`) bad("operator");
            if (nums.join() !== [z, a].join()) bad("sentence");
          } else if (f.bench) bad("bench still in use");
          if (f.stage === "put") {
            const [a, op, z, v] = next!;
            done.push(next!);
            if (f.readout[0] !== `${a} ${op} ${z} = ${v}`) bad("readout");
            if (nums.join() !== [a, z, v, v].join()) bad("sentence");
            const exact = op !== "/" || a % z === 0;
            if (say.includes("fraction") === exact) bad("fraction");
            const top = f.plates.filter((p) => p.tower === 0).sort((x, y) => y.level - x.level)[0]!;
            if (top.text !== String(v) || top.state !== "active") bad("result plate");
          }
          f.track.forEach((x, i) => {
            const past = f.stage === "done" || (f.current !== null && i < f.current);
            if (x.state !== (past ? "visited" : i === f.current ? "active" : "idle")) bad("track");
          });
        },
      );
      if (done.length !== all.length) out.push(`${write(t)}: ${done.length} operators`);
      failures.push(...out);
    }
    expect(played).toBeGreaterThan(500);
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("daily temperatures", () => {
  it("answers each day when its first warmer day comes", () => {
    const failures: string[] = [];
    const inputs = [...lists(15, 400, [1, 8], [60, 66]), ...lists(16, 150, [1, 8], [1, 100])];
    for (const t of inputs) {
      const first = t.map((x, i) => t.findIndex((y, j) => j > i && y > x));
      const want = first.map((j, i) => (j < 0 ? 0 : j - i));
      let today = -1;
      const { out } = play<ThermoScene>(
        "daily-temperatures",
        { temperatures: t.join() },
        row(want),
        ({ f, prev, bad, say, nums }) => {
          if (f.temps.join() !== t.join()) bad("temperatures");
          if (f.stage === "done") {
            if (f.waits.join() !== want.join() || f.waiting.length > 0) bad("answers");
            const left = first.filter((j) => j < 0).length;
            if (
              f.readout[0] !==
              `${t.length - left} ${t.length - left === 1 ? "day" : "days"} answered`
            )
              bad("readout");
            if (left > 1 && nums[0] !== left) bad("count");
            return;
          }
          if (f.stage === "setup") return;
          const active = Object.keys(f.states).filter((k) => f.states[Number(k)] === "active");
          const day = Number(active[0]);
          if (active.length !== 1 || (day !== today && day !== today + 1)) bad("today");
          today = day;
          // whoever has met a warmer day by now is answered; days freed later today still wait
          const last = f.stage === "free" ? f.measure!.from : null;
          for (let i = 0; i <= day; i += 1) {
            const met = first[i]! >= 0 && first[i]! <= day;
            const pending = last !== null && first[i] === day && i < last;
            const answered = met && !pending;
            if (f.waits[i] !== (answered ? want[i]! : null)) bad(`answer of day ${i}`);
            const waits = !answered && !(i === day && f.stage === "free");
            if (f.waiting.includes(i) !== waits) bad(`day ${i} on the stack`);
            const colour =
              i === day ? "active" : i === last ? "found" : answered ? "visited" : "frontier";
            if (f.states[i] !== colour) bad(`day ${i} colour`);
          }
          if (f.waiting.some((d, k) => k > 0 && t[d]! > t[f.waiting[k - 1]!]!)) bad("stack rises");
          if (f.stage === "free") {
            const gap = day - last!;
            if (f.measure!.to !== day) bad("measure");
            if (f.measure!.label !== `${gap} ${gap === 1 ? "day" : "days"}`) bad("measure label");
            if (nums.join() !== [day, last, t[day], t[last!], last, gap].join()) bad("sentence");
            if (prev!.waiting.at(-1) !== last) bad("did not take the top");
          } else {
            const top = f.waiting.at(-2);
            const say2 = top === undefined ? [day, day] : [day, t[day], t[top], top, day];
            if (nums.join() !== say2.join()) bad("sentence");
            if (top === undefined && say.includes("left waiting") !== (prev!.stage === "free"))
              bad("reason");
          }
        },
      );
      if (today !== t.length - 1) out.push(`${row(t)}: stopped at ${today}`);
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("stack inputs", () => {
  it.each([
    [
      "min-stack",
      "ops",
      [
        "",
        "pop",
        "push",
        "push 1.5",
        "push 100",
        "top 3, push 1",
        "peek",
        "push 1, pop, top",
        "push 1,".repeat(6) + "top",
        "getMin",
      ],
    ],
    [
      "implement-queue-using-stacks",
      "ops",
      ["", "pop", "push 1, pop, peek", "empty 1", "top", Array(9).fill("empty").join()],
    ],
    [
      "evaluate-reverse-polish-notation",
      "tokens",
      ["", "+", "1 +", "1 2", "1 0 /", "201", "200 200 * 200 *", "1 1 1 1 1 1 1 1 1 1", "1 x +"],
    ],
    ["daily-temperatures", "temperatures", ["", "0", "101", "1,2,3,4,5,6,7,8,9"]],
  ])("%s refuses what it cannot draw", (slug, name, raws) => {
    for (const raw of raws)
      expect([raw, getModuleForProblem(slug)!.validate({ [name]: raw }).ok]).toEqual([raw, false]);
  });
});
