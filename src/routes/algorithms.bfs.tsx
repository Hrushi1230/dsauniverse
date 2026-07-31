import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Menu,
  NotebookPen,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { AppSidebar } from "@/components/app-shell";
import { Bell, Flame } from "lucide-react";

export const Route = createFileRoute("/algorithms/bfs")({
  component: BfsWorkspace,
  head: () => ({
    meta: [
      { title: "Breadth-First Search visualizer — Algora" },
      {
        name: "description",
        content:
          "Step through BFS with synchronized graph visualization, Python code, and plain-English explanation.",
      },
      { property: "og:title", content: "Breadth-First Search visualizer — Algora" },
      {
        property: "og:description",
        content:
          "Play, pause and scrub a BFS traversal with the code line and explanation always in sync.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const TEAL = "var(--primary)";
const TEAL_PALE = "var(--primary-tint-strong)";
const INK = "var(--ink)";
const EDGE = "var(--viz-edge)";

/* ---------------- Tree canvas ---------------- */

type NodeState = "current" | "visited" | "unvisited";

const NODES: { id: number; x: number; y: number; state: NodeState }[] = [
  { id: 1, x: 300, y: 46, state: "current" },
  { id: 2, x: 180, y: 142, state: "visited" },
  { id: 3, x: 420, y: 142, state: "unvisited" },
  { id: 4, x: 110, y: 240, state: "visited" },
  { id: 5, x: 250, y: 240, state: "unvisited" },
  { id: 6, x: 366, y: 240, state: "unvisited" },
  { id: 7, x: 494, y: 240, state: "unvisited" },
  { id: 8, x: 62, y: 336, state: "unvisited" },
  { id: 9, x: 172, y: 336, state: "unvisited" },
];

const EDGES: [number, number][] = [
  [1, 2],
  [1, 3],
  [2, 4],
  [2, 5],
  [3, 6],
  [3, 7],
  [4, 8],
  [4, 9],
];

function nodeFill(s: NodeState) {
  if (s === "current") return TEAL;
  if (s === "visited") return TEAL_PALE;
  return "var(--card)";
}

function TreeCanvas() {
  const byId = (id: number) => NODES.find((n) => n.id === id)!;
  return (
    <svg viewBox="0 0 560 382" className="h-full w-full" role="img" aria-label="BFS traversal graph">
      {EDGES.map(([a, b]) => {
        const A = byId(a);
        const B = byId(b);
        return (
          <line
            key={`${a}-${b}`}
            x1={A.x}
            y1={A.y}
            x2={B.x}
            y2={B.y}
            stroke={EDGE}
            strokeWidth={1.4}
          />
        );
      })}
      <text
        x={300}
        y={12}
        textAnchor="middle"
        fill={TEAL}
        fontFamily="JetBrains Mono, monospace"
        fontSize={12}
      >
        Current
      </text>
      {NODES.map((n) => (
        <g key={n.id}>
          <circle
            cx={n.x}
            cy={n.y}
            r={22}
            fill={nodeFill(n.state)}
            stroke={n.state === "unvisited" ? EDGE : TEAL}
            strokeWidth={1.6}
          />
          <text
            x={n.x}
            y={n.y + 5}
            textAnchor="middle"
            fill={n.state === "current" ? "var(--card)" : INK}
            fontFamily="JetBrains Mono, monospace"
            fontSize={15}
          >
            {n.id}
          </text>
        </g>
      ))}
    </svg>
  );
}

function LegendDot({ fill, stroke }: { fill: string; stroke: string }) {
  return (
    <span
      className="h-3 w-3 shrink-0 rounded-full"
      style={{ background: fill, border: `1.5px solid ${stroke}` }}
    />
  );
}

/* ---------------- Code pane ---------------- */

type Tok = { t: string; c?: "kw" | "fn" | "str" | "mut" };

const CODE: Tok[][] = [
  [{ t: "from", c: "kw" }, { t: " collections " }, { t: "import", c: "kw" }, { t: " deque" }],
  [],
  [{ t: "def", c: "kw" }, { t: " " }, { t: "bfs", c: "fn" }, { t: "(root):" }],
  [{ t: "    " }, { t: "if", c: "kw" }, { t: " " }, { t: "not", c: "kw" }, { t: " root:" }],
  [{ t: "        " }, { t: "return", c: "kw" }, { t: " []" }],
  [{ t: "    q = " }, { t: "deque", c: "fn" }, { t: "([root])" }],
  [{ t: "    order = []" }],
  [{ t: "    " }, { t: "while", c: "kw" }, { t: " q:" }],
  [{ t: "        node = q." }, { t: "popleft", c: "fn" }, { t: "()" }],
  [{ t: "        order." }, { t: "append", c: "fn" }, { t: "(node.val)" }],
  [{ t: "        q." }, { t: "extend", c: "fn" }, { t: "([node.left, node.right])" }],
  [{ t: "    " }, { t: "return", c: "kw" }, { t: " order" }],
];

const TOK_CLASS: Record<string, string> = {
  kw: "text-primary",
  fn: "text-ink font-medium",
  str: "text-slate",
};

function CodePane() {
  return (
    <section className="flex min-h-0 flex-1 flex-col rounded-2xl border border-hairline bg-card">
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-hairline px-4">
        <span className="font-mono text-[13px] text-foreground">Code (Python)</span>
        <div className="flex items-center gap-4">
          <button className="inline-flex items-center gap-1 font-mono text-[12.5px] text-muted-foreground hover:text-foreground">
            Python <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.8} />
          </button>
          <button className="font-mono text-[12.5px] text-primary hover:underline">Reset</button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden py-1.5">
        {CODE.map((line, i) => {
          const n = i + 1;
          const active = n === 7;
          return (
            <div
              key={n}
              className={`flex items-center gap-3 px-3 font-mono text-[12.5px] leading-[21px] ${
                active ? "bg-primary-tint" : ""
              }`}
            >
              <span className="relative w-7 shrink-0 text-right text-[11.5px] text-muted-foreground">
                {active && (
                  <Play
                    className="absolute -left-2.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 fill-primary text-primary"
                    strokeWidth={0}
                  />
                )}
                {n}
              </span>
              <span className="whitespace-pre border-l border-hairline pl-3 text-foreground">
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

/* ---------------- Page ---------------- */

function BfsWorkspace() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppSidebar active="Explore" collapsible />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar with breadcrumb */}
        <header className="flex h-[68px] shrink-0 items-center gap-4 border-b border-hairline bg-card px-6">
          <button aria-label="Toggle navigation" className="text-muted-foreground hover:text-foreground">
            <Menu className="h-5 w-5" strokeWidth={1.8} />
          </button>
          <nav className="flex items-center gap-3 font-sans text-[15px]">
            <Link to="/explore" className="text-foreground hover:text-primary">
              Explore
            </Link>
            <span className="text-muted-foreground">/</span>
            <span className="text-foreground">Graphs</span>
            <span className="text-muted-foreground">/</span>
            <span className="font-medium text-foreground">BFS</span>
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-3">
            <span className="inline-flex h-10 items-center gap-2 rounded-xl border border-hairline bg-card px-4 font-mono text-[13.5px] text-foreground">
              <Flame className="h-4 w-4 text-primary" strokeWidth={1.8} /> 23
            </span>
            <span className="inline-flex h-10 items-center rounded-xl border border-hairline bg-card px-4 font-mono text-[13.5px] text-foreground">
              2,150 XP
            </span>
            <span className="relative">
              <Bell className="h-5 w-5 text-muted-foreground" strokeWidth={1.7} />
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-primary" />
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-tint font-mono text-[12px] text-primary">
              AR
            </span>
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col gap-3 px-6 py-4">
          {/* Title row */}
          <div className="flex shrink-0 items-center gap-3">
            <h1 className="text-[30px] font-semibold leading-none tracking-tight text-foreground">
              Breadth-First Search
            </h1>
            <span className="rounded-lg border border-warning bg-warning-tint px-2.5 py-1 font-mono text-[12px] text-warning">
              Medium
            </span>
            <div className="ml-auto flex items-center gap-3">
              <button className="h-10 rounded-xl border border-hairline bg-card px-5 font-sans text-[14px] font-medium text-foreground hover:bg-secondary">
                Mark as complete
              </button>
              <button className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 font-sans text-[14px] font-medium text-primary-foreground hover:bg-primary-glow">
                Next: DFS <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </div>

          {/* Panels */}
          <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_530px] gap-3">
            {/* Canvas */}
            <section className="flex min-h-0 flex-col rounded-2xl border border-hairline bg-card">
              <div className="relative min-h-0 flex-1 px-4 pt-3">
                <div className="absolute left-4 top-3 z-10">
                  <button className="inline-flex h-9 items-center gap-2 rounded-xl border border-hairline bg-card px-3.5 font-mono text-[12.5px] text-foreground hover:bg-secondary">
                    Graph view <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </button>
                </div>
                <div className="absolute right-4 top-3 z-10 space-y-1.5 rounded-xl border border-hairline bg-card px-3 py-2">
                  <div className="flex items-center gap-2 font-mono text-[11.5px] text-foreground">
                    <LegendDot fill={TEAL} stroke={TEAL} /> Current
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[11.5px] text-foreground">
                    <LegendDot fill={TEAL_PALE} stroke={TEAL} /> Visited
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[11.5px] text-foreground">
                    <LegendDot fill="var(--card)" stroke={EDGE} /> Unvisited
                  </div>
                </div>
                <div className="h-full pt-1">
                  <TreeCanvas />
                </div>
              </div>

              {/* Callout tags */}
              <div className="flex shrink-0 items-center justify-center gap-8 px-4 pb-3">
                <span className="rounded-xl border border-hairline bg-card px-4 py-2 font-mono text-[12.5px] text-muted-foreground">
                  current node: <span className="text-foreground">1</span>
                </span>
                <span className="rounded-xl border border-hairline bg-card px-4 py-2 font-mono text-[12.5px] text-muted-foreground">
                  queue: <span className="text-primary">[2, 3, 4]</span>
                </span>
              </div>

              {/* Playback bar */}
              <div className="shrink-0 border-t border-hairline px-4 py-3">
                <div className="flex items-center gap-3">
                  <TransportButton label="First step">
                    <SkipBack className="h-4 w-4" strokeWidth={1.9} />
                  </TransportButton>
                  <TransportButton label="Step back">
                    <ChevronLeft className="h-4 w-4" strokeWidth={1.9} />
                  </TransportButton>
                  <button
                    aria-label="Pause"
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground hover:bg-primary-glow"
                  >
                    <Pause className="h-4 w-4 fill-current" strokeWidth={0} />
                  </button>
                  <TransportButton label="Step forward">
                    <ChevronRight className="h-4 w-4" strokeWidth={1.9} />
                  </TransportButton>
                  <TransportButton label="Last step">
                    <SkipForward className="h-4 w-4" strokeWidth={1.9} />
                  </TransportButton>

                  <Timeline />

                  <span className="shrink-0 font-mono text-[13px] text-foreground">
                    Step 4 <span className="text-muted-foreground">/ 11</span>
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <span className="font-mono text-[12.5px] text-muted-foreground">Speed</span>
                  <div className="relative h-1.5 w-[200px] rounded-full bg-secondary">
                    <div className="absolute inset-y-0 left-0 w-[56%] rounded-full bg-primary" />
                    <span className="absolute left-[56%] top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary shadow-sm" />
                  </div>
                  <span className="font-mono text-[12.5px] text-foreground">1.0x</span>
                  <button className="ml-auto inline-flex h-9 items-center gap-2 rounded-xl border border-hairline bg-card px-3.5 font-mono text-[12.5px] text-foreground hover:bg-secondary">
                    <Play className="h-3.5 w-3.5 fill-current" strokeWidth={0} /> Auto play
                  </button>
                </div>
              </div>
            </section>

            {/* Right column */}
            <div className="flex min-h-0 flex-col gap-3">
              <CodePane />

              <section className="shrink-0 rounded-2xl border border-hairline bg-primary-tint/50 p-4">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-[15px] font-semibold text-foreground">Explanation</h2>
                  <span className="font-mono text-[12px] text-muted-foreground">Step 4 of 11</span>
                </div>
                <p className="mt-2 text-[13px] leading-[1.6] text-foreground">
                  We start at the root node <span className="font-mono text-primary">1</span>.
                </p>
                <p className="mt-1.5 text-[13px] leading-[1.6] text-foreground">
                  BFS explores level by level. We dequeue the{" "}
                  <span className="font-medium text-primary">current node 1</span> from the queue,
                  visit it, and enqueue its children (2 and 3). Since we already had{" "}
                  <span className="font-mono text-primary">[4]</span> in the queue from the previous
                  step, the queue is now <span className="font-mono text-primary">[2, 3, 4]</span>.
                  Next, we will visit node 2.
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <button className="inline-flex h-9 items-center gap-2 rounded-xl border border-hairline bg-card px-3.5 font-sans text-[13px] text-foreground hover:bg-secondary">
                    <ChevronLeft className="h-4 w-4" strokeWidth={1.9} /> Previous
                  </button>
                  <button className="inline-flex h-9 items-center gap-2 rounded-xl border border-hairline bg-card px-3.5 font-sans text-[13px] text-foreground hover:bg-secondary">
                    Next <ChevronRight className="h-4 w-4" strokeWidth={1.9} />
                  </button>
                </div>
              </section>
            </div>
          </div>

          {/* Bottom options row */}
          <div className="grid shrink-0 grid-cols-[1fr_1.2fr_1fr] divide-x divide-hairline rounded-2xl border border-hairline bg-card">
            <div className="px-5 py-3">
              <div className="font-mono text-[12px] text-muted-foreground">Example graph</div>
              <button className="mt-2 flex h-9 w-full items-center justify-between rounded-xl border border-hairline bg-card px-3.5 font-sans text-[13px] text-foreground hover:bg-secondary">
                Binary Tree (9 nodes)
                <ChevronDown className="h-4 w-4 text-muted-foreground" strokeWidth={1.8} />
              </button>
            </div>
            <div className="px-5 py-3">
              <div className="font-mono text-[12px] text-muted-foreground">Visual options</div>
              <div className="mt-2 flex h-9 items-center gap-4">
                <CheckOption label="Show labels" checked />
                <CheckOption label="Show queue" checked />
                <CheckOption label="Highlight level" />
              </div>
            </div>
            <div className="px-5 py-3">
              <div className="font-mono text-[12px] text-muted-foreground">Quick actions</div>
              <div className="mt-2 flex h-9 items-center gap-6">
                <button className="inline-flex items-center gap-2 font-sans text-[13px] text-foreground hover:text-primary">
                  <NotebookPen className="h-4 w-4 text-muted-foreground" strokeWidth={1.7} /> Take a
                  note
                </button>
                <button className="inline-flex items-center gap-2 font-sans text-[13px] text-foreground hover:text-primary">
                  <Code2 className="h-4 w-4 text-muted-foreground" strokeWidth={1.7} /> Try it
                  yourself
                </button>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-center gap-3 font-mono text-[12px] text-muted-foreground">
            <span>© 2026 Algora</span>
            <span className="text-primary">•</span>
            <span>See the algorithm think.</span>
            <span className="text-primary">•</span>
            <span>Reduced-motion friendly</span>
          </div>
        </main>
      </div>
    </div>
  );
}

function TransportButton({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <button
      aria-label={label}
      className="flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-card text-foreground hover:bg-secondary"
    >
      {children}
    </button>
  );
}

function Timeline() {
  const dots = 11;
  const current = 4;
  return (
    <div className="relative mx-3 h-4 min-w-0 flex-1">
      <div className="absolute left-0 right-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-secondary" />
      <div
        className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-primary"
        style={{ width: `${((current - 1) / (dots - 1)) * 100}%` }}
      />
      {Array.from({ length: dots }).map((_, i) => {
        const done = i + 1 <= current;
        const isHead = i + 1 === current;
        return (
          <span
            key={i}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: `${(i / (dots - 1)) * 100}%`,
              width: isHead ? 12 : 7,
              height: isHead ? 12 : 7,
              background: done ? TEAL : "var(--card)",
              border: `1.5px solid ${done ? TEAL : EDGE}`,
            }}
          />
        );
      })}
    </div>
  );
}

function CheckOption({ label, checked }: { label: string; checked?: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-sans text-[13px] text-foreground">
      <span
        className={`flex h-[18px] w-[18px] items-center justify-center rounded-[6px] border ${
          checked ? "border-primary bg-primary" : "border-hairline bg-card"
        }`}
      >
        {checked && <Check className="h-3 w-3 text-primary-foreground" strokeWidth={3} />}
      </span>
      {label}
    </span>
  );
}
