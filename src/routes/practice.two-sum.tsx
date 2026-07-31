import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bookmark,
  Check,
  ChevronDown,
  Circle,
  Maximize2,
  Play,
  RotateCw,
  Send,
  Star,
  ThumbsUp,
} from "lucide-react";
import { AppSidebar, AppWorkspaceBar } from "@/components/app-shell";

export const Route = createFileRoute("/practice/two-sum")({
  component: PracticeChallenge,
  head: () => ({
    meta: [
      { title: "Two Sum II practice challenge — Algora" },
      {
        name: "description",
        content:
          "Solve Two Sum II in a light-theme editor with live test cases, hints and instant XP rewards.",
      },
      { property: "og:title", content: "Two Sum II practice challenge — Algora" },
      {
        property: "og:description",
        content: "A two-pointer coding challenge with a light code editor and three live test cases.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

/* ---------------- code ---------------- */

type Tok = { t: string; c?: "kw" | "fn" | "ty" };

const CODE: Tok[][] = [
  [{ t: "from", c: "kw" }, { t: " typing " }, { t: "import", c: "kw" }, { t: " List" }],
  [],
  [{ t: "class", c: "kw" }, { t: " Solution:" }],
  [
    { t: "    " },
    { t: "def", c: "kw" },
    { t: " " },
    { t: "twoSum", c: "fn" },
    { t: "(self, numbers: List[" },
    { t: "int", c: "ty" },
    { t: "], target: " },
    { t: "int", c: "ty" },
    { t: ") -> List[" },
    { t: "int", c: "ty" },
    { t: "]:" },
  ],
  [{ t: "        left, right = 0, " }, { t: "len", c: "fn" }, { t: "(numbers) - 1" }],
  [{ t: "        " }, { t: "while", c: "kw" }, { t: " left < right:" }],
  [{ t: "            current_sum = numbers[left] + numbers[right]" }],
  [{ t: "            " }, { t: "if", c: "kw" }, { t: " current_sum == target:" }],
  [{ t: "                " }, { t: "return", c: "kw" }, { t: " [left + 1, right + 1]" }],
  [{ t: "            " }, { t: "if", c: "kw" }, { t: " current_sum < target:" }],
  [{ t: "                left += 1" }],
  [{ t: "            " }, { t: "else", c: "kw" }, { t: ":" }],
  [{ t: "                right -= 1" }],
];

const TOK_CLASS: Record<string, string> = {
  kw: "text-primary",
  fn: "text-foreground font-medium",
  ty: "text-primary",
};

function CodeEditor() {
  return (
    <section className="flex min-h-0 flex-col rounded-2xl border border-hairline bg-white">
      <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-hairline px-5">
        <button className="inline-flex h-10 items-center gap-2 rounded-xl border border-hairline bg-white px-4 font-mono text-[13px] text-foreground hover:bg-secondary">
          Python <ChevronDown className="h-4 w-4 text-muted-foreground" strokeWidth={1.8} />
        </button>
        <button className="inline-flex items-center gap-2 font-mono text-[13px] text-primary hover:underline">
          <RotateCw className="h-4 w-4" strokeWidth={1.8} /> Reset code
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden py-2">
        {CODE.map((line, i) => {
          const n = i + 1;
          const active = n === 7;
          return (
            <div
              key={n}
              className={`flex items-stretch font-mono text-[11.5px] leading-[21px] ${
                active ? "bg-primary-tint" : ""
              }`}
            >
              <span className="w-12 shrink-0 pr-4 text-right text-[11.5px] text-muted-foreground">
                {n}
              </span>
              <span className="whitespace-pre border-l border-hairline pl-4 text-foreground">
                {line.length === 0 ? "\u00a0" : null}
                {line.map((tok, k) => (
                  <span key={k} className={tok.c ? TOK_CLASS[tok.c] : undefined}>
                    {tok.t}
                  </span>
                ))}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------- test cases ---------------- */

const TESTS = [
  {
    n: 1,
    input: "[2,7,11,15], target = 9",
    output: "[1,2]",
    expected: "[1,2]",
    status: "Passed" as const,
    ms: "12 ms",
  },
  {
    n: 2,
    input: "[2,3,4], target = 6",
    output: "[1,3]",
    expected: "[1,3]",
    status: "Passed" as const,
    ms: "8 ms",
  },
  {
    n: 3,
    input: "[-1,0], target = -1",
    output: "—",
    expected: "[-1,0]",
    status: "Not run" as const,
    ms: "—",
  },
];

function TestCases() {
  return (
    <section className="shrink-0 rounded-2xl border border-hairline bg-white">
      <div className="flex h-[52px] items-center justify-between border-b border-hairline px-5">
        <h2 className="text-[15px] font-semibold text-foreground">Test cases</h2>
        <button className="inline-flex items-center gap-2 font-mono text-[12.5px] text-muted-foreground hover:text-primary">
          View all test cases <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.8} />
        </button>
      </div>
      <div className="divide-y divide-hairline">
        {TESTS.map((t) => {
          const passed = t.status === "Passed";
          return (
            <div key={t.n} className="flex items-center gap-4 px-5 py-3">
              <span className="flex w-[124px] shrink-0 items-center gap-2.5">
                {passed ? (
                  <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-primary">
                    <Check className="h-3 w-3 text-primary-foreground" strokeWidth={3} />
                  </span>
                ) : (
                  <Circle className="h-[18px] w-[18px] text-hairline" strokeWidth={1.8} />
                )}
                <span className="font-mono text-[13px] text-foreground">Test case {t.n}</span>
              </span>
              <span className="w-[216px] shrink-0 whitespace-nowrap font-mono text-[12px] text-muted-foreground">
                <span className="text-muted-foreground">Input:</span>{" "}
                <span className="text-foreground">{t.input}</span>
              </span>
              <span className="w-[168px] shrink-0 whitespace-nowrap font-mono text-[12px] leading-[19px] text-muted-foreground">
                <div>
                  Output: <span className="text-foreground">{t.output}</span>
                </div>
                <div>
                  Expected: <span className="text-foreground">{t.expected}</span>
                </div>
              </span>
              <span
                className={`ml-auto inline-flex h-7 w-[76px] shrink-0 items-center justify-center rounded-lg font-mono text-[12px] ${
                  passed
                    ? "bg-primary-tint text-primary"
                    : "border border-hairline bg-white text-muted-foreground"
                }`}
              >
                {t.status}
              </span>
              <span className="w-[44px] shrink-0 text-right font-mono text-[12px] text-muted-foreground">
                {t.ms}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------- page ---------------- */

function PracticeChallenge() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppSidebar active="Practice" collapsible />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppWorkspaceBar crumbs={["Practice", "Arrays", "Two Sum"]} timer="12:04" />

        <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,470px)_minmax(0,1fr)] gap-4 px-6 py-4">
          {/* Problem pane */}
          <section className="flex min-h-0 flex-col rounded-2xl border border-hairline bg-white">
            <div className="flex h-[52px] shrink-0 items-center gap-7 border-b border-hairline px-6">
              {["Description", "Hints", "Solutions"].map((tab, i) => (
                <button
                  key={tab}
                  className={`relative h-full font-sans text-[14px] ${
                    i === 0 ? "font-medium text-primary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab}
                  {i === 0 && (
                    <span className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-primary" />
                  )}
                </button>
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-hidden px-6 pt-4">
              <div className="flex items-center gap-2.5">
                <span className="rounded-lg border border-[#e7d9b8] bg-[#fbf5e6] px-2.5 py-1 font-mono text-[12px] text-[#8a6d1f]">
                  Medium
                </span>
                <span className="rounded-lg border border-hairline bg-primary-tint px-2.5 py-1 font-mono text-[12px] text-primary">
                  Two Pointers
                </span>
              </div>

              <div className="mt-3 flex items-start justify-between gap-4">
                <h1 className="text-[26px] font-semibold leading-none tracking-tight text-foreground">
                  Two Sum II
                </h1>
                <button
                  aria-label="Bookmark problem"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-hairline bg-white text-muted-foreground hover:bg-secondary"
                >
                  <Bookmark className="h-4 w-4" strokeWidth={1.8} />
                </button>
              </div>

              <p className="mt-3 text-[13px] leading-[1.65] text-muted-foreground">
                Given a 1-indexed array of integers <span className="font-mono">numbers</span> that is
                sorted in non-decreasing order, find two numbers such that they add up to a specific
                target number.
              </p>
              <p className="mt-2.5 text-[13px] leading-[1.65] text-muted-foreground">
                Return the indices of the two numbers, <span className="font-mono">index1</span> and{" "}
                <span className="font-mono">index2</span>, where{" "}
                <span className="font-mono">1 ≤ index1 &lt; index2 ≤ numbers.length</span>.
              </p>
              <p className="mt-2.5 text-[13px] font-medium leading-[1.65] text-foreground">
                The tests are generated such that there is exactly one solution. You may not use the
                same element twice.
              </p>

              <div className="mt-4 border-t border-hairline pt-3">
                <div className="text-[13px] font-semibold text-foreground">Example 1:</div>
                <div className="mt-2 space-y-1.5 rounded-xl border border-hairline bg-background px-4 py-3 font-mono text-[12px] text-muted-foreground">
                  <div>
                    <span className="font-semibold text-foreground">Input:</span> numbers =
                    [2,7,11,15], target = 9
                  </div>
                  <div>
                    <span className="font-semibold text-foreground">Output:</span> [1,2]
                  </div>
                  <div>
                    <span className="font-semibold text-foreground">Explanation:</span> numbers[1] +
                    numbers[2] = 2 + 7 = 9
                  </div>
                </div>
              </div>

              <div className="mt-4 border-t border-hairline pt-3">
                <div className="text-[13px] font-semibold text-foreground">Constraints:</div>
                <ul className="mt-2 space-y-1.5 font-mono text-[12px] text-muted-foreground">
                  {[
                    "2 <= numbers.length <= 3 * 10^4",
                    "-1000 <= numbers[i] <= 1000",
                    "numbers is sorted in non-decreasing order",
                    "-1000 <= target <= 1000",
                    "The tests are generated such that there is exactly one solution.",
                  ].map((c) => (
                    <li key={c} className="flex gap-2.5">
                      <span className="mt-[7px] h-[3px] w-[3px] shrink-0 rounded-full bg-muted-foreground" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex h-[52px] shrink-0 items-center gap-5 border-t border-hairline px-6">
              <span className="inline-flex items-center gap-2 font-mono text-[12.5px] text-foreground">
                <ThumbsUp className="h-4 w-4 text-primary" strokeWidth={1.8} /> 92%
              </span>
              <span className="font-mono text-[12.5px] text-muted-foreground">
                Solved by 48,231 users
              </span>
            </div>
          </section>

          {/* Editor column */}
          <div className="flex min-h-0 flex-col gap-4">
            <CodeEditor />
            <TestCases />

            <div className="mt-auto flex shrink-0 items-center rounded-2xl border border-hairline bg-white px-5 py-3.5">
              <button className="inline-flex h-11 items-center gap-2.5 rounded-xl border border-primary bg-white px-6 font-sans text-[14px] font-medium text-primary hover:bg-primary-tint">
                <Play className="h-4 w-4 fill-current" strokeWidth={0} /> Run
              </button>
              <div className="ml-auto flex items-center gap-4">
                <span className="inline-flex h-10 items-center gap-2 rounded-xl border border-primary/40 bg-white px-4 font-mono text-[12.5px] text-primary">
                  <Star className="h-3.5 w-3.5" strokeWidth={1.8} /> +80 XP
                </span>
                <Link
                  to="/practice/results"
                  className="inline-flex h-11 items-center gap-2.5 rounded-xl bg-primary px-7 font-sans text-[14px] font-medium text-primary-foreground hover:bg-primary-glow"
                >
                  Submit <Send className="h-4 w-4" strokeWidth={1.9} />
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
