import { describe, expect, it } from "vitest";
import { getModuleForProblem } from "@/engine/registry";
import type { RingScene } from "@/engine/types";
import { play, rng } from "./questionSweep";

describe("course schedule", () => {
  /** can each course be finished? asked by walking back through its needs, no counting */
  const possible = (n: number, pairs: number[][]): boolean[] => {
    const can = (c: number, path: number[]): boolean =>
      !path.includes(c) && pairs.every(([a, b]) => a !== c || can(b!, [...path, c]));
    return Array.from({ length: n }, (_, c) => can(c, []));
  };
  it("takes only courses whose needs are met, and all that ever can be", () => {
    const r = rng(61);
    const failures: string[] = [];
    let circles = 0;
    for (let k = 0; k < 900; k += 1) {
      const n = 1 + r(6);
      const set = new Map<string, number[]>();
      for (let e = r(10); e > 0 && n > 1; e -= 1) {
        let a = r(n);
        let b = (a + 1 + r(n - 1)) % n;
        // half of the runs have no circle at all
        if (k % 2 && a < b) [a, b] = [b, a];
        set.set(`${a}-${b}`, [a, b]);
      }
      const pairs = [...set.values()];
      const can = possible(n, pairs);
      const ok = can.every(Boolean);
      if (!ok) circles += 1;
      const { out } = play<RingScene>(
        "course-schedule",
        { n: String(n), pairs: [...set.keys()].join(", ") },
        `Can finish = ${ok}`,
        ({ f, prev, bad, nums, say }) => {
          const order = f.strip.items.map((i) => i.node);
          const before = prev ? prev.strip.items.map((i) => i.node) : [];
          const now = f.stage === "take" || f.stage === "unlock" ? order.at(-1)! : null;
          // arrows out of a course stop counting on its unlock step, not on its take step
          const done = f.stage === "take" ? order.slice(0, -1) : order;
          const open = (c: number): number =>
            pairs.filter(([a, b]) => a === c && !done.includes(b!)).length;
          order.forEach((c, i) => {
            if (pairs.some(([a, b]) => a === c && !order.slice(0, i).includes(b!)))
              bad(`course ${c} was taken before something it needs`);
          });
          f.nodes.forEach((v, i) => {
            const has = order.includes(v.id);
            const sub = has ? "taken" : open(v.id) ? `needs ${open(v.id)}` : "ready";
            if (v.id !== i || v.sub !== sub) bad(`course ${v.id} says ${v.sub}, not ${sub}`);
            const over = f.stage === "done" || f.stage === "stuck";
            const want = over
              ? has
                ? f.stage === "done"
                  ? "found"
                  : "visited"
                : "excluded"
              : v.id === now
                ? "active"
                : has
                  ? "visited"
                  : sub === "ready"
                    ? "frontier"
                    : "idle";
            if (v.state !== want || f.states[i] !== want) bad(`course ${v.id} colour`);
          });
          f.edges.forEach((e, i) => {
            if (e.from !== pairs[i]![1] || e.to !== pairs[i]![0]) bad("arrow direction");
            const hot = f.stage === "unlock" ? e.from === now : f.stage === "stuck" && !can[e.from];
            const want = hot ? "hot" : done.includes(e.from) ? "gone" : "idle";
            if (e.tone !== want) bad(`arrow ${e.from}-${e.to} is ${e.tone}`);
          });
          const ready = f.nodes.filter((v) => v.sub === "ready").map((v) => v.id);
          const shown = (f.readout[0]!.match(/\d+/g) ?? []).map(Number);
          if (
            [...shown].sort((a, z) => a - z).join() !==
            (now === null && f.stage !== "setup" ? "" : ready.join())
          )
            bad("ready list");
          if (f.stage === "setup" && ready.length > 0 && pairs.length > 0)
            if (nums.join() !== ready.join()) bad("sentence");
          if (f.stage === "take") {
            if (order.length !== before.length + 1) bad("more than one taken");
            if (prev!.nodes[now!]!.sub !== "ready") bad("was not ready");
            if (nums.join() !== [now, order.length, n].join()) bad("sentence");
          }
          if (f.stage === "unlock") {
            const next = pairs.filter((p) => p[1] === now).map((p) => p[0]!);
            const fresh = next.filter((c) => open(c) === 0);
            const some = fresh.length > 0 && fresh.length < next.length;
            if (nums.join() !== [...next, ...(some ? fresh : [])].join()) bad("sentence");
            if (say.includes("ready now") !== fresh.length > 0) bad("words");
          }
          if (f.stage === "stuck") {
            const left = can.flatMap((v, c) => (v ? [] : [c]));
            if (nums.join() !== [left.length, ...left].join()) bad("sentence");
          }
          if (f.stage === "done" && nums.join() !== String(n)) bad("sentence");
        },
      );
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
    expect(circles).toBeGreaterThan(100);
  });
});

describe("network delay time", () => {
  /** repeat every arrow n times: no choice of a nearest node anywhere */
  const spread = (n: number, k: number, times: number[][]): number[] => {
    const t = Array.from({ length: n + 1 }, (_, v) => (v === k ? 0 : Infinity));
    for (let i = 0; i < n; i += 1)
      for (const [u, v, w] of times) t[v!] = Math.min(t[v!]!, t[u!]! + w!);
    return t;
  };
  it("reaches nodes in the order of their true times", () => {
    const r = rng(62);
    const failures: string[] = [];
    let improved = 0;
    for (let q = 0; q < 900; q += 1) {
      const n = 1 + r(6);
      const k = 1 + r(n);
      const map = new Map<string, number[]>();
      for (let e = 2 + r(7); e > 0 && n > 1; e -= 1) {
        const u = r(n);
        const v = (u + 1 + r(n - 1)) % n;
        map.set(`${u}-${v}`, [u + 1, v + 1, r(q % 2 ? 10 : 100)]);
      }
      const times = [...map.values()];
      const truth = spread(n, k, times).slice(1);
      const answer = truth.includes(Infinity) ? -1 : Math.max(...truth);
      const tried = new Set<number>();
      const { out } = play<RingScene>(
        "network-delay-time",
        {
          n: String(n),
          k: String(k),
          times: times.map(([u, v, w]) => `${u}-${v}:${w}`).join(", "),
        },
        `Time = ${answer}`,
        ({ f, prev, bad, nums, say }) => {
          const order = f.strip.items.map((i) => i.node);
          const hot = f.edges.findIndex((e) => e.tone === "hot");
          if (f.edges.filter((e) => e.tone === "hot").length !== (f.stage === "send" ? 1 : 0))
            bad("lit arrows");
          if (hot >= 0) tried.add(hot);
          // the time on a node is the best over the arrows tried so far, from true times
          const best = (v: number): number =>
            Math.min(
              v === k ? 0 : Infinity,
              ...times.map(([a, b, w], i) =>
                b === v && tried.has(i) ? truth[a! - 1]! + w! : Infinity,
              ),
            );
          f.nodes.forEach((x, i) => {
            const t = best(x.id);
            if (x.sub !== (t === Infinity ? "at ∞" : `at ${t}`)) bad(`node ${x.id} says ${x.sub}`);
            if (order.includes(x.id) && t !== truth[i]) bad(`node ${x.id} was final too early`);
            if (f.states[i] !== x.state) bad("states");
            const over = f.stage === "done" || f.stage === "missing";
            const now = f.stage === "reach" || f.stage === "send" ? order.at(-1) : null;
            const want = over
              ? !order.includes(x.id)
                ? "excluded"
                : f.stage === "done" && x.id === order.at(-1)
                  ? "found"
                  : "visited"
              : x.id === now
                ? "active"
                : order.includes(x.id)
                  ? "visited"
                  : t < Infinity
                    ? "frontier"
                    : "idle";
            if (x.state !== want) bad(`node ${x.id} colour ${x.state}`);
            // one kept arrow leads to each node that has a time, and it explains that time
            const kept = f.edges.flatMap((e, j) =>
              e.to === x.id &&
              (e.tone === "kept" || (e.tone === "hot" && truth[e.from - 1]! + times[j]![2]! === t))
                ? [j]
                : [],
            );
            if (t < Infinity && x.id !== k && kept.length === 0) bad(`no arrow explains ${x.id}`);
            for (const j of kept)
              if (truth[times[j]![0]! - 1]! + times[j]![2]! !== t)
                bad(`wrong arrow kept at ${x.id}`);
          });
          f.edges.forEach((e, i) => {
            if (`${e.from},${e.to},${e.label}` !== times[i]!.join()) bad("arrow");
          });
          const clock = f.strip.items.map((i) => Number(i.sub));
          if (clock.some((t, i) => t !== truth[order[i]! - 1] || (i > 0 && t < clock[i - 1]!)))
            bad("strip");
          if (f.stage === "reach") {
            const u = order.at(-1)!;
            const rivals = prev!.nodes.filter((v) => v.state === "frontier").length;
            const want =
              u === k ? [u, 0] : rivals === 1 ? [u, truth[u - 1]] : [rivals, u, truth[u - 1]];
            if (order.length > 1 && nums.join() !== want.join()) bad("sentence");
          }
          if (f.stage === "send") {
            const [u, v, w] = times[hot]! as [number, number, number];
            if (u !== order.at(-1)) bad("sent from elsewhere");
            const old = Number(prev!.nodes[v - 1]!.sub.slice(3).replace("∞", "Infinity"));
            const t = truth[u - 1]! + w;
            if (t < old && old < Infinity) improved += 1;
            const want = [u, v, truth[u - 1], w, t, ...(old < Infinity ? [old] : [])];
            if (nums.join() !== want.join()) bad("sentence");
            const words =
              old === Infinity ? "first time" : t < old ? ", sooner than" : "no sooner than";
            if (!say.includes(words)) bad("words");
          }
          if (f.stage === "done" && n > 1)
            if (nums.join() !== [order.at(-1), n, answer].join()) bad("sentence");
          if (f.stage === "missing") {
            const lost = truth.flatMap((t, i) => (t === Infinity ? [i + 1] : []));
            if (nums.join() !== [...lost, -1].join()) bad("sentence");
          }
        },
      );
      failures.push(...out);
    }
    expect(failures.slice(0, 5)).toEqual([]);
    expect(improved).toBeGreaterThan(20);
  });
});

it("refuses graphs it cannot draw", () => {
  const course = getModuleForProblem("course-schedule")!;
  for (const [n, pairs] of [
    ["0", ""],
    ["7", ""],
    ["2", "0-2"],
    ["2", "1-1"],
    ["2", "1-0,1-0"],
    ["2", "1>0"],
  ])
    expect([pairs, course.validate({ n: n!, pairs: pairs! }).ok]).toEqual([pairs, false]);
  const net = getModuleForProblem("network-delay-time")!;
  for (const [n, k, times] of [
    ["7", "1", ""],
    ["2", "3", ""],
    ["2", "", ""],
    ["2", "1", "1-2"],
    ["2", "1", "0-1:3"],
    ["2", "1", "1-1:3"],
    ["2", "1", "1-2:100"],
    ["2", "1", "1-2:1,1-2:2"],
  ])
    expect([times, net.validate({ n: n!, k: k!, times: times! }).ok]).toEqual([times, false]);
});
