import { describe, expect, it } from "vitest";
import { getModuleForProblem } from "@/engine/registry";
import type { AlgorithmRun, ChainScene } from "@/engine/types";

function runOn(slug: string, raw: Record<string, string>): AlgorithmRun {
  const mod = getModuleForProblem(slug)!;
  const v = mod.validate(raw);
  if (!v.ok) throw new Error(`${slug} ${JSON.stringify(raw)}: ${v.error}`);
  return mod.run(v.parsed);
}
const show = (v: number[]): string => `[${v.join(", ")}]`;

/** The list on screen, read by following the drawn arrows from a node. */
function follow(f: ChainScene, start: string, limit = 20): string[] {
  const out: string[] = [];
  let id: string | undefined = start;
  while (id !== undefined && out.length < limit) {
    const node = f.nodes.find((v) => v.id === id)!;
    if (node.kind === "null") break;
    if (node.kind === "value") out.push(node.text);
    id = f.links.find((l) => l.from === id)?.to;
  }
  return out;
}
const on = (f: ChainScene, name: string) => {
  const p = f.pointers.find((x) => x.name === name);
  return p ? f.nodes.find((v) => v.id === p.node)! : undefined;
};
const label = (v: { kind: string; text: string } | undefined): string =>
  v === undefined
    ? "nothing"
    : v.kind === "null"
      ? "null"
      : v.kind === "dummy"
        ? "the dummy"
        : v.text;

/** Rules every chain frame must obey, whatever the question. */
function basics(f: ChainScene): string[] {
  const out: string[] = [];
  const ids = f.nodes.map((v) => v.id);
  if (new Set(ids).size !== ids.length) out.push("duplicate node");
  const spots = f.nodes.map((v) => `${v.row}/${v.col}`);
  if (new Set(spots).size !== spots.length) out.push("two nodes in one place");
  if (new Set(f.links.map((l) => l.from)).size !== f.links.length) out.push("node with two arrows");
  for (const l of f.links)
    if (!ids.includes(l.from) || !ids.includes(l.to)) out.push(`arrow ${l.from}>${l.to} hangs`);
  for (const p of f.pointers) if (!ids.includes(p.node)) out.push(`${p.name} hangs`);
  for (const v of f.nodes) if (v.col >= f.cols || v.row >= f.rows.length) out.push("off the grid");
  return out;
}

/** Runs one input and collects rule breaks plus whatever `each` reports. */
function sweep(
  tag: string,
  run: AlgorithmRun,
  want: string,
  each: (f: ChainScene, text: string, bad: (what: string) => void, i: number) => void,
): string[] {
  const out: string[] = [];
  if (run.result !== want) out.push(`${tag}: ${run.result}, expected ${want}`);
  for (const st of run.steps) {
    const f = st.frame as ChainScene;
    const bad = (what: string): void =>
      void out.push(`${tag} step ${st.i + 1} (${f.stage}): ${what} | ${st.narration}`);
    basics(f).forEach(bad);
    if (st.phase !== f.stage) bad("phase is not the stage");
    each(f, st.narration, bad, st.i);
  }
  return out;
}
const range = (n: number, from = 1): number[] => Array.from({ length: n }, (_, i) => i + from);
const LISTS = [...range(7).map((n) => range(n)), [5, 5, 5], [3, -4, 3, 9], [-9, 0, 12, 7, -99, 99]];

describe("reverse linked list", () => {
  it("keeps every node reachable and turns one arrow at a time", () => {
    const failures: string[] = [];
    for (const v of [[], ...LISTS].filter((x) => x.length <= 6)) {
      const back = [...v].reverse();
      failures.push(
        ...sweep(
          show(v),
          runOn("reverse-linked-list", { head: v.join(",") }),
          `Reversed: ${show(back)}`,
          (f, text, bad) => {
            const prev = on(f, "prev");
            const curr = on(f, "curr");
            const next = on(f, "next");
            const done = follow(f, prev!.id).map(Number);
            // what hangs off prev is the reversed front; the rest starts at next or curr
            const rest = follow(f, (f.stage === "turn" ? next : curr)?.id ?? "null-right").map(
              Number,
            );
            const turned = f.stage === "turn" ? [Number(curr!.text)] : [];
            if (f.stage !== "done" && show([...done].reverse().concat(turned, rest)) !== show(v))
              bad(`nodes on screen: ${done} | ${turned} | ${rest}`);
            if (f.stage === "done" && show(done) !== show(back)) bad(`ends as ${done}`);
            if (f.stage === "turn") {
              const to = f.links.find((l) => l.from === curr!.id)!.to;
              if (to !== prev!.id) bad("arrow does not point to prev");
              if (!text.endsWith(`of ${curr!.text} around so it points back to ${label(prev)}.`))
                bad("sentence");
            }
            if (f.stage === "save" && !text.endsWith(`next is ${label(next)}.`)) bad("sentence");
            if (
              f.stage === "advance" &&
              !text.endsWith(`${label(prev)} and curr moves to ${label(curr)}.`)
            )
              bad("sentence");
            const n = f.links.filter((l) => l.tone === "new").length;
            if (f.readout[0] !== `arrows turned ${n} of ${v.length}`) bad("readout");
          },
        ),
      );
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("middle of the linked list", () => {
  it("lands on the (second) middle, with fast always twice as far", () => {
    const failures: string[] = [];
    for (const v of LISTS) {
      const want = v.slice(Math.floor(v.length / 2));
      failures.push(
        ...sweep(
          show(v),
          runOn("middle-of-linked-list", { head: v.join(",") }),
          `From the middle: ${show(want)}`,
          (f, text, bad, i) => {
            const slow = on(f, "slow")!;
            const fast = on(f, "fast")!;
            if (fast.col !== 2 * slow.col) bad("fast is not twice as far");
            if (f.readout.join() !== `slow moved ${slow.col},fast moved ${fast.col}`)
              bad("readout");
            if (f.stage === "move") {
              if (slow.col !== i) bad("slow did not move by one");
              if (!text.includes(`to ${label(slow)} while`) || !text.endsWith(`to ${label(fast)}.`))
                bad("sentence");
            }
            if (f.stage === "done") {
              if (show(follow(f, slow.id).map(Number)) !== show(want)) bad("wrong middle");
              if (slow.state !== "found") bad("middle not marked");
              if (/run off/.test(text) !== (fast.kind === "null")) bad("reason");
            }
          },
        ),
      );
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("linked list cycle", () => {
  it("answers and measures the gap correctly for every length up to 7 and every loop", () => {
    const failures: string[] = [];
    let runs = 0;
    for (let n = 0; n <= 7; n += 1) {
      for (let pos = -1; pos < n; pos += 1) {
        const v = range(n);
        const walk = (steps: number): number => {
          let at = 0;
          for (let k = 0; k < steps; k += 1)
            at = at === n - 1 && pos >= 0 ? pos : Math.min(at + 1, n);
          return at;
        };
        runs += 1;
        failures.push(
          ...sweep(
            `n=${n} pos=${pos}`,
            runOn("linked-list-cycle", { head: v.join(","), pos: String(pos) }),
            String(pos >= 0),
            (f, text, bad, i) => {
              const slow = on(f, "slow")!;
              const fast = on(f, "fast")!;
              const round = Number(f.readout[0]!.replace("rounds ", ""));
              if (f.stage !== "done" && round !== i) bad("rounds");
              if (slow.col !== walk(round) || fast.col !== walk(2 * round)) bad("wrong node");
              const caught = f.readout[1] === "fast caught slow";
              const gap = caught ? "0" : f.readout[1]?.match(/\d+/)?.[0];
              if (gap !== undefined) {
                let at = fast.col;
                for (let k = 0; k < Number(gap); k += 1) at = at === n - 1 ? pos : at + 1;
                if (at !== slow.col) bad("gap");
              }
              if (text.includes("same node") !== (f.stage === "move" && slow === fast)) bad("met");
              if (
                f.nodes.some((x) => x.state === "found") !==
                (round > 0 && slow === fast && slow.kind === "value")
              )
                bad("meeting colour");
              const tail = f.links.at(-1);
              if (pos >= 0 && tail!.to !== `n${pos}`) bad("loop arrow");
              if (f.stage === "done" && !text.endsWith(`${pos >= 0}.`)) bad("verdict");
            },
          ),
        );
      }
    }
    expect(failures.slice(0, 5)).toEqual([]);
    expect(runs).toBe(36);
  });
});

describe("remove nth node from the end", () => {
  it("keeps the gap at n and cuts out exactly the right node, for every size and n", () => {
    const failures: string[] = [];
    for (const v of LISTS.filter((x) => x.length <= 6)) {
      for (let k = 1; k <= v.length; k += 1) {
        const want = [...v];
        want.splice(v.length - k, 1);
        failures.push(
          ...sweep(
            `${show(v)} n=${k}`,
            runOn("remove-nth-node-from-end", { head: v.join(","), n: String(k) }),
            show(want),
            (f, text, bad) => {
              const slow = on(f, "slow");
              const fast = on(f, "fast");
              if (f.ruler) {
                const col = (id: string) => f.nodes.find((x) => x.id === id)!.col;
                const gap = col(f.ruler.to) - col(f.ruler.from);
                if (f.ruler.label !== `${gap} apart` || gap !== fast!.col - slow!.col) bad("ruler");
              }
              if (f.stage === "walk") {
                if (fast!.col - slow!.col !== k) bad("gap changed");
                if (!text.includes(`slow to ${label(slow)} and fast to ${label(fast)}:`))
                  bad("text");
              }
              if (f.stage === "cut" || f.stage === "done") {
                if (show(follow(f, "dummy").map(Number)) !== show(want)) bad("wrong list");
              } else if (show(follow(f, "dummy").map(Number)) !== show(v))
                bad("list changed early");
              if (f.stage === "cut") {
                const gone = f.nodes.filter((x) => x.state === "excluded");
                if (gone.length !== 1 || Number(gone[0]!.text) !== v[v.length - k])
                  bad("wrong node");
                if (!text.includes(`is ${gone[0]!.text}: point ${label(slow)} past it`))
                  bad("text");
              }
            },
          ),
        );
      }
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});

describe("merge two sorted lists", () => {
  it("always takes a smallest node and loses none, for every pair of lists of 1..3", () => {
    const sorted: number[][] = [];
    const walk = (v: number[]): void => {
      sorted.push(v);
      if (v.length < 4) for (let x = v.at(-1) ?? 1; x <= 3; x += 1) walk([...v, x]);
    };
    walk([]);
    const failures: string[] = [];
    let runs = 0;
    for (const a of sorted) {
      for (const c of sorted) {
        if (a.length + c.length > 7) continue;
        runs += 1;
        const want = [...a, ...c].sort((x, y) => x - y);
        failures.push(
          ...sweep(
            `${show(a)} + ${show(c)}`,
            runOn("merge-two-sorted-lists", { list1: a.join(","), list2: c.join(",") }),
            `Merged: ${show(want)}`,
            (f, text, bad) => {
              const merged = follow(f, "dummy").map(Number);
              const left = [0, 1].map((r) =>
                f.nodes.filter((x) => x.kind === "value" && x.row === r).map((x) => Number(x.text)),
              );
              if (show(merged) !== show(want.slice(0, merged.length))) bad(`merged ${merged}`);
              if (merged.length + left[0]!.length + left[1]!.length !== want.length)
                bad("lost one");
              if (f.readout[0] !== `merged ${merged.length} of ${want.length}`) bad("readout");
              (["a", "b"] as const).forEach((p, r) => {
                const node = on(f, p);
                if (node && show(follow(f, node.id).map(Number)) !== show(left[r]!))
                  bad(`${p} wrong`);
              });
              if (f.stage === "setup") {
                if (text.includes("a is null") !== (a.length === 0 && c.length > 0)) bad("a");
                if (text.includes("b is null") !== (c.length === 0 && a.length > 0)) bad("b");
                if (text.includes("each list") !== (a.length > 0 && c.length > 0)) bad("heads");
              }
              if (f.stage === "take" && on(f, "tail")!.text !== String(merged.at(-1))) bad("tail");
              if (f.stage === "compare") {
                const [x, y] = [left[0]![0]!, left[1]![0]!];
                if (
                  !text.includes(
                    x === y ? `are ${x},` : `heads ${x} and ${y}: ${Math.min(x, y)} is`,
                  )
                )
                  bad("sentence");
              }
              if (f.stage === "rest" && left.flat().length > 0) bad("rest not taken");
              if (f.stage === "done" && merged.length > 0 && !text.endsWith(`${want.join(", ")}.`))
                bad("sentence");
            },
          ),
        );
      }
    }
    expect(failures.slice(0, 5)).toEqual([]);
    expect(runs).toBeGreaterThan(900);
  }, 60_000);
});
