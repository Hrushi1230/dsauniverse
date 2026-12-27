import { StepBuilder } from "@/engine/builder";
import { count, parseRow } from "@/engine/algorithms/rowInput";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  DpRowScene,
  ValidationResult,
} from "@/engine/types";

export const MAX_AMOUNT = 12;
export const MAX_COINS = 4;
const NEVER = Infinity;

const PSEUDOCODE: string[] = [
  "function coinChange(coins, amount)",
  "  best[0] <- 0; every other best <- infinity",
  "  for a from 1 to amount",
  "    for each coin that fits into a",
  "      best[a] <- min(best[a], best[a - coin] + 1)",
  "  return best[amount], or -1 if it is infinity",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function coinChange(coins, amount) {",
    "  const best = [0];",
    "  for (let a = 1; a <= amount; a++) {",
    "    best[a] = Infinity;",
    "    for (const coin of coins) {",
    "      if (coin > a) continue;",
    "      const total = best[a - coin] + 1;",
    "      best[a] = Math.min(best[a], total);",
    "    }",
    "  }",
    "  const answer = best[amount];",
    "  return answer === Infinity ? -1 : answer;",
    "}",
  ],
  ts: [
    "function coinChange(",
    "  coins: number[],",
    "  amount: number,",
    "): number {",
    "  const best = [0];",
    "  for (let a = 1; a <= amount; a++) {",
    "    best[a] = Infinity;",
    "    for (const coin of coins) {",
    "      if (coin > a) continue;",
    "      const total = best[a - coin]! + 1;",
    "      best[a] = Math.min(best[a]!, total);",
    "    }",
    "  }",
    "  const answer = best[amount]!;",
    "  return answer === Infinity ? -1 : answer;",
    "}",
  ],
  py: [
    "def coin_change(coins, amount):",
    "    never = float('inf')",
    "    best = [0] + [never] * amount",
    "    for a in range(1, amount + 1):",
    "        for coin in coins:",
    "            if coin <= a:",
    "                total = best[a - coin] + 1",
    "                best[a] = min(best[a], total)",
    "    answer = best[amount]",
    "    return -1 if answer == never else answer",
  ],
};

const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 5, 8, 12],
  ts: [1, 5, 6, 8, 11, 15],
  py: [1, 3, 4, 5, 8, 10],
};

const written = (v: number): string => (v === NEVER ? "∞" : String(v));

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const coins = parsed["coins"] as number[];
  const amount = parsed["amount"] as number;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  const best: Array<number | null> = Array.from({ length: amount + 1 }, (_, a) => (a ? null : 0));
  /** the last coin of the best pile for each amount */
  const last: Array<number | null> = best.map(() => null);
  /** the coins of the best pile, in the order they were added */
  const pileOf = (a: number): number[] =>
    last[a] === null ? [] : [...pileOf(a - last[a]!), last[a]!];
  let fits = 1;
  for (let a = 1; a <= amount; a += 1) fits = Math.max(fits, coins.filter((c) => c <= a).length);

  const frame = (
    stage: string,
    a: number | null,
    readout: string,
    pile: number[] = [],
  ): DpRowScene => {
    const pick = a === null ? null : last[a]!;
    const sources = a === null ? [] : coins.filter((c) => c <= a).map((c) => a - c);
    /* stops of the finished pile: amount, amount minus a coin, ..., 0 */
    const stops = [amount];
    for (const c of pile) stops.push(stops[stops.length - 1]! - c);
    const states: Record<number, CellState> = {};
    best.forEach((v, x) => {
      if (x === a) states[x] = "active";
      else if (sources.includes(x)) states[x] = "frontier";
      else if (stage === "done" && best[amount] !== NEVER && stops.includes(x)) states[x] = "found";
      else states[x] = v === null ? "idle" : v === NEVER ? "excluded" : "visited";
    });
    return {
      kind: "scene",
      scene: "dp-row",
      stage,
      theme: "coins",
      labels: best.map((_, x) => String(x)),
      inputs: [],
      rowLabel: "coins",
      values: best.map((v) => (v === null ? null : written(v))),
      cards: coins.map((c, k) => {
        const base = { id: String(k), text: String(c), round: true };
        if (stage === "done") {
          const used = pile.filter((x) => x === c).length;
          return { ...base, sub: used ? `x ${used}` : "", state: used ? "found" : "excluded" };
        }
        if (a === null) return { ...base, sub: "", state: "idle" };
        if (c > a) return { ...base, sub: "too big", state: "excluded" };
        const from = best[a - c]!;
        if (from === NEVER) return { ...base, sub: "no way", state: "excluded" };
        return { ...base, sub: `${from}+1=${from + 1}`, state: c === pick ? "active" : "frontier" };
      }),
      links:
        a === null
          ? stops.slice(1).map((x, k) => ({ from: x, to: stops[k]!, strong: true }))
          : coins.filter((c) => c <= a).map((c) => ({ from: a - c, to: a, strong: c === pick })),
      piles: best.map((_, x) => pileOf(x)),
      pileRoom: 0,
      linkRoom: fits,
      readout: [readout],
      states,
    };
  };

  b.emit({
    frame: frame("setup", null, `amount ${amount}`),
    codeLine: 2,
    narration:
      "Amount 0 needs 0 coins; every larger amount is built from a smaller one plus one coin.",
    detail:
      "Always grabbing the largest coin can fail: with coins 1, 3, 4 and amount 6 it gives 4 + 1 + 1, but 3 + 3 is shorter. Working out every smaller amount first avoids that trap.",
    phase: "setup",
    isMilestone: true,
  });
  for (let a = 1; a <= amount; a += 1) {
    const usable = coins.filter((c) => c <= a);
    let low = NEVER;
    for (const c of usable) {
      b.bump("coins tried");
      const total = best[a - c]! + 1;
      if (total < low) {
        low = total;
        last[a] = c;
      }
    }
    best[a] = low;
    b.bump("amounts solved");
    const c = last[a]!;
    b.emit({
      frame: frame("fill", a, `best[${a}] = ${written(low)}`),
      codeLine: 5,
      narration:
        usable.length === 0
          ? `Every coin is larger than ${a}, so amount ${a} cannot be paid.`
          : low === NEVER
            ? `Each coin that fits leaves an amount that cannot be paid, so ${a} cannot be paid either.`
            : `Amount ${a}: coin ${c} leaves ${a - c}, which needs ${count(low - 1, "coin")}, so ${a} needs ${low}.`,
      ...(usable.length > 1 && low !== NEVER
        ? {
            detail: `All ${usable.length} coins that fit were compared, and no other one gives fewer than ${count(low, "coin")}.`,
          }
        : {}),
      phase: "fill",
      isMilestone: a === amount,
    });
  }
  const answer = best[amount] === NEVER ? -1 : best[amount]!;
  const pile: number[] = [];
  if (answer > 0) for (let a = amount; a > 0; a -= last[a]!) pile.push(last[a]!);
  b.emit({
    frame: frame("done", null, `answer ${answer}`, pile),
    codeLine: 6,
    narration:
      answer < 0
        ? `Amount ${amount} is still marked as impossible, so return -1.`
        : answer === 0
          ? "Nothing has to be paid, so the answer is 0 coins."
          : answer === 1
            ? `One coin of ${pile[0]} pays the whole amount, so the answer is 1.`
            : `Follow the arrows back to 0: ${pile.join(" + ")} = ${amount}, which is ${answer} coins.`,
    phase: "done",
    isMilestone: true,
  });
  const run = b.finish(
    "coin-change",
    `coins [${coins.join(", ")}], amount ${amount}`,
    `Coins = ${answer}`,
  );
  // only known once every amount is solved, and the same on every step
  const pileRoom = Math.max(...best.map((_, a) => pileOf(a).length));
  for (const s of run.steps) (s.frame as DpRowScene).pileRoom = pileRoom;
  return run;
}

export const coinChangeModule: AlgorithmModule = {
  slug: "coin-change",
  inputs: [
    /* text, not numbers: random coins up to 98 would hardly ever fit the amount */
    {
      name: "coins",
      label: `Coins (1 to ${MAX_COINS} different values)`,
      kind: "text",
      default: "1, 2, 5",
    },
    { name: "amount", label: "Amount", kind: "number", default: 11, min: 0, max: MAX_AMOUNT },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const row = parseRow(raw["coins"] ?? "", { max: MAX_COINS, low: 1, high: 99 });
    if (!row.ok) return row;
    if (new Set(row.values).size !== row.values.length)
      return { ok: false, error: "Each coin value should appear only once." };
    const text = (raw["amount"] ?? "").trim();
    const amount = Number(text);
    if (text === "" || !Number.isInteger(amount) || amount < 0 || amount > MAX_AMOUNT)
      return { ok: false, error: `The amount must be a whole number from 0 to ${MAX_AMOUNT}.` };
    return { ok: true, parsed: { coins: row.values, amount: amount + 0 } };
  },
  run,
  cost: { time: "O(amount · coins)", space: "O(amount)" },
  presets: [
    { label: "Coins 1, 2, 5", values: { coins: "1, 2, 5", amount: "11" } },
    { label: "Largest first fails", values: { coins: "1, 3, 4", amount: "6" } },
    { label: "Impossible", values: { coins: "2", amount: "3" } },
    { label: "Gaps in the row", values: { coins: "3, 5", amount: "11" } },
    { label: "Nothing to pay", values: { coins: "1", amount: "0" } },
  ],
};

export default coinChangeModule;
