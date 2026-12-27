import { StepBuilder } from "@/engine/builder";
import { parseNumberList } from "@/engine/algorithms/binarySearch";
import type {
  AlgorithmModule,
  AlgorithmRun,
  CellState,
  CodeLineMap,
  PriceChartScene,
  ValidationResult,
} from "@/engine/types";

/** 12 days keep every column wide enough for a two-digit price on a 290 px phone canvas. */
export const MAX_DAYS = 12;
export const MAX_PRICE = 99;

const PSEUDOCODE: string[] = [
  "function maxProfit(prices)",
  "  low <- prices[0]; best <- 0",
  "  for each later price",
  "    if price < low",
  "      low <- price",
  "    else",
  "      profit <- price - low",
  "      best <- max(best, profit)",
  "  return best",
];

const CODE_BY_LANG: Record<"js" | "ts" | "py", string[]> = {
  js: [
    "function maxProfit(prices) {",
    "  let low = prices[0], best = 0;",
    "  for (const price of prices.slice(1)) {",
    "    if (price < low) {",
    "      low = price;",
    "    } else {",
    "      const profit = price - low;",
    "      best = Math.max(best, profit);",
    "    }",
    "  }",
    "  return best;",
    "}",
  ],
  ts: [
    "function maxProfit(prices: number[]): number {",
    "  let low = prices[0], best = 0;",
    "  for (const price of prices.slice(1)) {",
    "    if (price < low) {",
    "      low = price;",
    "    } else {",
    "      const profit = price - low;",
    "      best = Math.max(best, profit);",
    "    }",
    "  }",
    "  return best;",
    "}",
  ],
  py: [
    "def max_profit(prices):",
    "    low, best = prices[0], 0",
    "    for price in prices[1:]:",
    "        if price < low:",
    "            low = price",
    "        else:",
    "            profit = price - low",
    "            best = max(best, profit)",
    "    return best",
  ],
};

/** Pseudocode line (by index) to the listing line that does it. */
const CODE_MAP: CodeLineMap = {
  js: [1, 2, 3, 4, 5, 6, 7, 8, 11],
  ts: [1, 2, 3, 4, 5, 6, 7, 8, 11],
  py: [1, 2, 3, 4, 5, 6, 7, 8, 9],
};

type Trade = NonNullable<PriceChartScene["best"]>;

function run(parsed: Record<string, unknown>): AlgorithmRun {
  const prices = parsed["prices"] as number[];
  const n = prices.length;
  const b = new StepBuilder(PSEUDOCODE, CODE_BY_LANG, CODE_MAP);
  let low = 0;
  let best: Trade | null = null;

  /** Days are counted from 1 in sentences and labels, as in the question's own examples. */
  const day = (i: number): string => `day ${i + 1}`;

  const frame = (
    stage: PriceChartScene["stage"],
    today: number,
    verdict: PriceChartScene["verdict"] = null,
  ): PriceChartScene => {
    const done = stage === "done";
    const selling = stage === "measure" || stage === "record";
    const states: Record<number, CellState> = {};
    for (let i = 0; i < n; i += 1) {
      if (done) states[i] = best && (i === best.buy || i === best.sell) ? "found" : "visited";
      else if (i > today) states[i] = "idle";
      else if (i === low) states[i] = "frontier";
      else states[i] = i === today ? "active" : "visited";
    }
    return {
      kind: "scene",
      scene: "price-chart",
      stage,
      prices: [...prices],
      today,
      low: done ? null : low,
      trade: done
        ? best
        : selling
          ? { buy: low, sell: today, profit: prices[today]! - prices[low]! }
          : null,
      best,
      verdict,
      states,
    };
  };

  b.emit({
    frame: frame("setup", 0),
    codeLine: 2,
    narration: `On day 1 the price is ${prices[0]}. It is the only price seen, so it is the cheapest day to buy so far.`,
    detail:
      "You must buy before you sell. So for any selling day, the best partner is simply the cheapest day before it. One number, the lowest price so far, is all we need to remember.",
    phase: "setup",
    isMilestone: true,
  });

  for (let today = 1; today < n; today += 1) {
    const price = prices[today]!;
    const lowPrice = prices[low]!;
    b.bump("days checked");

    if (price < lowPrice) {
      low = today;
      b.emit({
        frame: frame("new-low", today),
        codeLine: 5,
        narration: `Price ${price} on ${day(today)} is below the old low of ${lowPrice}, so ${day(today)} becomes the cheapest day to buy.`,
        detail:
          "Every later day earns more by buying here than at the old low, so the old low can be forgotten. A best profit already found still counts: that trade was finished before today.",
        phase: "new-low",
        isMilestone: true,
      });
      continue;
    }

    const profit = price - lowPrice;
    b.emit({
      frame: frame("measure", today),
      codeLine: 7,
      narration: `Buying at ${lowPrice} on ${day(low)} and selling at ${price} on ${day(today)} earns ${price} − ${lowPrice} = ${profit}.`,
      detail:
        "The height of the bar is the profit: it starts at the lowest price so far and ends at today's price. No earlier buying day could make it taller.",
      phase: "measure",
    });

    const before = best?.profit ?? 0;
    const improved = profit > before;
    if (improved) best = { buy: low, sell: today, profit };
    let text: string;
    if (improved) {
      text =
        before === 0
          ? `Profit ${profit} is the first real gain, so it is the best so far.`
          : `Profit ${profit} beats the best of ${before}, so it becomes the new best.`;
    } else if (profit === 0) {
      text = `A profit of 0 earns nothing, so the best stays ${before}.`;
    } else if (profit === before) {
      text = `Profit ${profit} only equals the best of ${before}, so we keep the earlier trade.`;
    } else {
      text = `Profit ${profit} is less than the best of ${before}, so we keep ${before}.`;
    }
    b.emit({
      frame: frame("record", today, improved ? "new-best" : "kept"),
      codeLine: 8,
      narration: text,
      phase: "record",
      isMilestone: improved,
    });
  }

  b.emit({
    frame: frame("done", n - 1),
    codeLine: 9,
    narration: best
      ? `Every day has been checked. The best trade buys at ${prices[best.buy]} on ${day(best.buy)} and sells at ${prices[best.sell]} on ${day(best.sell)}, for a profit of ${best.profit}.`
      : "Every day has been checked and no day sells above an earlier price, so the best choice is no trade: profit 0.",
    phase: "done",
    isMilestone: true,
  });

  return b.finish(
    "best-time-to-buy-and-sell-stock",
    `[${prices.join(", ")}]`,
    `Max profit = ${best?.profit ?? 0}`,
  );
}

export const bestTimeToBuySellStockModule: AlgorithmModule = {
  slug: "best-time-to-buy-and-sell-stock",
  inputs: [
    {
      name: "prices",
      label: "Price on each day",
      kind: "numbers",
      default: "7, 1, 5, 3, 6, 4",
      help: `1 to ${MAX_DAYS} whole numbers from 0 to ${MAX_PRICE}.`,
      max: MAX_DAYS,
    },
  ],
  validate(raw: Record<string, string>): ValidationResult {
    const parsed = parseNumberList(raw["prices"] ?? "");
    if (!parsed.ok) return { ok: false, error: parsed.error };
    const { values } = parsed;
    if (values.length > MAX_DAYS) {
      return {
        ok: false,
        error: `That is ${values.length} days. Use at most ${MAX_DAYS} so every price stays readable.`,
      };
    }
    const bad = values.find((v) => !Number.isInteger(v));
    if (bad !== undefined) {
      return { ok: false, error: `Prices must be whole numbers, but ${bad} is not.` };
    }
    const out = values.find((v) => v < 0 || v > MAX_PRICE);
    if (out !== undefined) {
      return {
        ok: false,
        error: `Each price must be from 0 to ${MAX_PRICE}, but ${out} is outside that range.`,
      };
    }
    return { ok: true, parsed: { prices: values } };
  },
  run,
  cost: { time: "O(n)", space: "O(1)" },
  presets: [
    { label: "Textbook (6 days)", values: { prices: "7, 1, 5, 3, 6, 4" } },
    { label: "Only falling (no trade)", values: { prices: "7, 6, 4, 3, 1" } },
    { label: "Lowest price comes too late", values: { prices: "20, 55, 30, 48, 5, 25, 12" } },
    { label: "New low, then a better trade", values: { prices: "30, 45, 38, 10, 26, 60, 41" } },
    { label: "Flat prices", values: { prices: "3, 3, 3, 3" } },
    {
      label: "Twelve days",
      values: { prices: "42, 58, 35, 61, 29, 44, 73, 50, 18, 37, 66, 52" },
    },
  ],
};

export default bestTimeToBuySellStockModule;
