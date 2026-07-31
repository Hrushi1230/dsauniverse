import { createFileRoute } from "@tanstack/react-router";
import {
  Play,
  Pause,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ArrowRight,
  ArrowLeftRight,
  MessageSquare,
  Code2,
  BookOpen,
  Star,
  Lock,
  Search,
  Grid3x3,
  Layers,
  MoreHorizontal,
} from "lucide-react";
import { AlgoraGlyph, SiteNav, SiteFooter } from "@/components/site-chrome";

export const Route = createFileRoute("/visualizer")({
  component: VisualizerPage,
  head: () => ({
    meta: [
      { title: "Visualizer — Algora" },
      {
        name: "description",
        content:
          "Watch every step. Understand every line. Algora's visualizer keeps the graph, the code, and the explanation in sync.",
      },
      { property: "og:title", content: "Visualizer — Algora" },
      {
        property: "og:description",
        content:
          "See state change in real time — the graph, the code, and the explanation always stay in sync.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
});

/* --------------------------- shared helpers ---------------------------- */

function Kw({ children }: { children: React.ReactNode }) {
  return <span className="text-code-keyword">{children}</span>;
}
function Fn({ children }: { children: React.ReactNode }) {
  return <span className="text-code-fn">{children}</span>;
}
function Str({ children }: { children: React.ReactNode }) {
  return <span className="text-primary">{children}</span>;
}

function CalloutPill({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-hairline bg-card px-3 py-1.5 font-mono text-[11px] text-muted-foreground shadow-[0_1px_2px_rgba(14,21,19,0.04)]">
      {children}
    </div>
  );
}

function TransportControls() {
  return (
    <div className="flex items-center gap-1">
      {[ChevronsLeft, ChevronLeft, Pause, ChevronsRight].map((Icon, i) => (
        <button
          key={i}
          className="flex h-8 w-8 items-center justify-center rounded-md border border-hairline bg-card text-foreground hover:bg-secondary"
        >
          <Icon size={14} strokeWidth={2} />
        </button>
      ))}
    </div>
  );
}

function StepTimeline({
  nodes,
  active,
}: {
  nodes: number[];
  active: number;
}) {
  const activeIdx = nodes.indexOf(active);
  const progressPct = (activeIdx / (nodes.length - 1)) * 100;
  return (
    <div className="relative flex-1">
      <div className="absolute inset-x-0 top-[9px] h-[2px] rounded-full bg-secondary" />
      <div
        className="absolute left-0 top-[9px] h-[2px] rounded-full bg-primary"
        style={{ width: `${progressPct}%` }}
      />
      <div className="relative flex justify-between">
        {nodes.map((n) => {
          const isActive = n === active;
          const isPast = nodes.indexOf(n) < activeIdx;
          return (
            <div key={n} className="flex flex-col items-center gap-1.5">
              <span
                className={`block rounded-full border-2 ${
                  isActive
                    ? "h-5 w-5 border-primary bg-card"
                    : isPast
                      ? "h-[10px] w-[10px] border-primary bg-primary mt-[5px]"
                      : "h-[10px] w-[10px] border-hairline bg-card mt-[5px]"
                }`}
              />
              <span className="font-mono text-[11px] text-muted-foreground">{n}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SpeedSlider() {
  return (
    <div className="flex items-center gap-3">
      <span className="font-mono text-[12px] text-muted-foreground">Speed</span>
      <div className="relative h-4 w-[200px]">
        <div className="absolute inset-x-0 top-[7px] h-[3px] rounded-full bg-secondary" />
        <div className="absolute left-0 top-[7px] h-[3px] w-[65%] rounded-full bg-primary" />
        <div className="absolute left-[calc(65%-7px)] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full border-2 border-primary bg-card" />
      </div>
      <span className="font-mono text-[12px] text-foreground">1.0x</span>
    </div>
  );
}

/* ------------------------------ Hero ---------------------------------- */
function Hero() {
  return (
    <section className="mx-auto max-w-[1280px] px-8 pt-16 pb-10 text-center">
      <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-primary-tint-strong bg-primary-tint px-3 py-1.5 font-mono text-[11px] tracking-wide text-primary">
        <span className="text-primary">◆</span> THE VISUALIZER
      </div>
      <h1 className="font-display text-[68px] font-semibold leading-[1.05] tracking-[-0.025em] text-foreground">
        Watch every step.
        <br />
        Understand every line
        <span className="ml-1 inline-block h-3.5 w-3.5 bg-primary align-baseline" />
      </h1>
      <p className="mx-auto mt-6 max-w-[560px] font-sans text-[16px] leading-relaxed text-muted-foreground">
        See state change in real time — the graph, the code, and the
        explanation always stay in sync.
      </p>
      <div className="mt-8 flex items-center justify-center gap-3">
        <button className="rounded-lg bg-primary px-6 py-3 text-[14px] font-medium text-primary-foreground hover:bg-primary-glow transition-colors">
          Try the demo
        </button>
        <button className="rounded-lg border border-hairline bg-card px-6 py-3 text-[14px] font-medium text-foreground hover:bg-secondary transition-colors">
          See supported algorithms
        </button>
      </div>
    </section>
  );
}

/* ------------------------- Quicksort demo card ------------------------- */
function QuicksortBars() {
  const values = [8, 3, 7, 4, 2, 6, 1, 5];
  const teal = new Set([3, 6]); // highlighted bar indices
  const maxV = Math.max(...values);
  return (
    <div className="relative">
      {/* swap bracket over indices 3 and 6 */}
      <div
        className="absolute font-mono text-[11px] text-primary"
        style={{ left: `calc(${(3 + 0.5) / 8 * 100}% )`, top: -2 }}
      >
        <svg
          width={((6 - 3) / 8) * 380}
          height="18"
          viewBox="0 0 100 18"
          preserveAspectRatio="none"
          className="absolute -translate-x-1/2"
          style={{ left: `${((6 - 3) / 2 / 8) * 100 * 4}px` }}
        >
          <path
            d="M2 16 Q2 4 50 4 Q98 4 98 16"
            stroke="var(--primary)"
            strokeWidth="1.25"
            fill="none"
          />
        </svg>
        <div
          className="absolute -translate-x-1/2 rounded bg-card px-1"
          style={{
            left: `${((6 - 3) / 2 / 8) * 100 * 4}px`,
            top: -14,
          }}
        >
          swap
        </div>
      </div>
      <div className="mt-6 flex h-[220px] items-end gap-2">
        {values.map((v, i) => {
          const isTeal = teal.has(i);
          return (
            <div key={i} className="flex flex-1 flex-col items-center gap-2">
              <div
                className={`relative w-full rounded-t-md ${
                  isTeal
                    ? "bg-primary"
                    : "bg-viz-idle border-x border-t border-hairline"
                }`}
                style={{ height: `${(v / maxV) * 170 + 30}px` }}
              >
                <span
                  className={`absolute inset-x-0 bottom-2 text-center font-mono text-[13px] ${
                    isTeal ? "text-primary-foreground" : "text-foreground"
                  }`}
                >
                  {v}
                </span>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground">{i}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function QuicksortDemo() {
  const codeLines: { n: number; hl?: boolean; t: React.ReactNode }[] = [
    { n: 1, t: <><Kw>def</Kw> <Fn>partition</Fn>(arr, low, high):</> },
    { n: 2, t: <>&nbsp;&nbsp;&nbsp;&nbsp;pivot = arr[high]</> },
    { n: 3, t: <>&nbsp;&nbsp;&nbsp;&nbsp;i = low - 1</> },
    { n: 4, t: <>&nbsp;</> },
    { n: 5, t: <>&nbsp;&nbsp;&nbsp;&nbsp;<Kw>for</Kw> j <Kw>in</Kw> range(low, high):</> },
    { n: 6, t: <>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<Kw>if</Kw> arr[j] &lt;= pivot:</> },
    { n: 7, t: <>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;i += 1</> },
    { n: 8, hl: true, t: <>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;arr[i], arr[j] = arr[j], arr[i]</> },
    { n: 9, t: <>&nbsp;</> },
    { n: 10, t: <>&nbsp;&nbsp;&nbsp;&nbsp;arr[i + 1], arr[high] = arr[high], arr[i + 1]</> },
    { n: 11, t: <>&nbsp;&nbsp;&nbsp;&nbsp;<Kw>return</Kw> i + 1</> },
  ];

  return (
    <section className="mx-auto max-w-[1200px] px-8">
      {/* floating callouts */}
      <div className="relative mx-auto grid grid-cols-3 gap-8 pb-3">
        <div className="flex flex-col items-center">
          <CalloutPill>current comparison</CalloutPill>
          <div className="mt-1 h-4 w-px border-l border-dashed border-hairline" />
        </div>
        <div className="flex flex-col items-center">
          <CalloutPill>step 6 / 14</CalloutPill>
          <div className="mt-1 h-4 w-px border-l border-dashed border-hairline" />
        </div>
        <div className="flex flex-col items-center">
          <CalloutPill>active line</CalloutPill>
          <div className="mt-1 h-4 w-px border-l border-dashed border-hairline" />
        </div>
      </div>

      <div className="rounded-2xl border border-hairline bg-card p-6 shadow-[0_1px_2px_rgba(14,21,19,0.04),0_16px_40px_-20px_rgba(14,21,19,0.12)]">
        <div className="grid grid-cols-[1.15fr_1.1fr_0.75fr] gap-6">
          {/* LEFT: bars */}
          <div className="rounded-xl border border-hairline bg-paper p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[13px] text-foreground">
                Quicksort (Lomuto Partition)
              </span>
              <div className="flex flex-col items-end rounded-md border border-hairline bg-card px-3 py-1.5 font-mono text-[11px]">
                <span className="text-muted-foreground">Pivot (index 8)</span>
                <span className="text-[15px] text-foreground">5</span>
              </div>
            </div>
            <QuicksortBars />
          </div>

          {/* CENTER: code */}
          <div className="overflow-hidden rounded-xl border border-hairline bg-card">
            <div className="flex items-center justify-between border-b border-hairline bg-paper px-3 py-2">
              <span className="font-mono text-[12px] text-foreground">
                Code (Python)
              </span>
              <ChevronDown size={12} className="text-muted-foreground" />
            </div>
            <div className="font-mono text-[12px] leading-[1.85]">
              {codeLines.map((row) => (
                <div
                  key={row.n}
                  className={`relative flex ${row.hl ? "bg-primary-tint" : ""}`}
                >
                  <div className="flex w-10 shrink-0 items-center justify-end gap-1 pr-2 text-right text-muted-foreground/70">
                    {row.hl && (
                      <span className="text-primary">
                        <ArrowRight size={10} strokeWidth={2.5} />
                      </span>
                    )}
                    <span>{row.n}</span>
                  </div>
                  <div className="border-l border-hairline px-3 text-foreground">
                    {row.t}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: explanation */}
          <div className="rounded-xl border border-hairline bg-paper p-4">
            <div className="mb-2 font-sans text-[13px] font-semibold text-foreground">
              Explanation
            </div>
            <p className="font-sans text-[13px] leading-[1.7] text-foreground/80">
              We found an element smaller than or equal to the pivot.
              <br />
              <br />
              So we move it to the left side by swapping arr[i] and arr[j].
              <br />
              <br />
              This keeps all smaller elements on the left of i.
            </p>
          </div>
        </div>

        {/* bottom transport strip */}
        <div className="mt-6 grid grid-cols-[auto_1fr] items-center gap-6">
          <TransportControls />
          <StepTimeline nodes={[1, 4, 6, 8, 10, 14]} active={6} />
        </div>
        <div className="mt-4">
          <SpeedSlider />
        </div>
      </div>
    </section>
  );
}

/* --------------------------- Feature rows ------------------------------ */
function FeatureRows() {
  return (
    <section className="mx-auto max-w-[1200px] px-8 pt-20">
      {/* Row 1: text left, controls right */}
      <div className="grid grid-cols-[1fr_1.1fr] items-center gap-16 pb-16">
        <div className="flex items-start gap-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-hairline text-primary">
            <ArrowLeftRight size={22} strokeWidth={1.75} />
          </div>
          <div>
            <h3 className="font-display text-[22px] font-semibold text-foreground">
              Step, rewind, and replay
            </h3>
            <p className="mt-2 max-w-[380px] font-sans text-[14.5px] leading-relaxed text-muted-foreground">
              Scrub the timeline, step forward or backward, or replay at any
              speed. Learn at your pace without missing a thing.
            </p>
            <a
              href="#"
              className="mt-4 inline-flex items-center gap-1 font-mono text-[13px] text-primary hover:text-primary-glow"
            >
              Learn more <ArrowRight size={12} />
            </a>
          </div>
        </div>
        <div className="rounded-xl border border-hairline bg-card p-5">
          <div className="grid grid-cols-[auto_1fr] items-center gap-6">
            <TransportControls />
            <StepTimeline nodes={[1, 4, 6, 8, 10, 14]} active={6} />
          </div>
          <div className="mt-4">
            <SpeedSlider />
          </div>
        </div>
      </div>

      <div className="border-t border-hairline" />

      {/* Row 2: visual left, text right */}
      <div className="grid grid-cols-[1.1fr_1fr] items-center gap-16 py-16">
        <div className="grid grid-cols-[0.7fr_1fr] gap-3 rounded-xl border border-hairline bg-card p-5">
          <MiniBfsTree />
          <MiniBfsCode />
        </div>
        <div>
          <h3 className="font-display text-[22px] font-semibold text-foreground">
            Code stays in sync
          </h3>
          <p className="mt-2 max-w-[420px] font-sans text-[14.5px] leading-relaxed text-muted-foreground">
            The active line is always highlighted and mapped to the current
            state. See exactly how each line changes the structure.
          </p>
          <a
            href="#"
            className="mt-4 inline-flex items-center gap-1 font-mono text-[13px] text-primary hover:text-primary-glow"
          >
            Learn more <ArrowRight size={12} />
          </a>
        </div>
      </div>

      <div className="border-t border-hairline" />

      {/* Row 3: text left, explanation right */}
      <div className="grid grid-cols-[1fr_1.1fr] items-center gap-16 py-16">
        <div className="flex items-start gap-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-hairline text-primary">
            <MessageSquare size={22} strokeWidth={1.75} />
          </div>
          <div>
            <h3 className="font-display text-[22px] font-semibold text-foreground">
              Explain-as-you-go
            </h3>
            <p className="mt-2 max-w-[380px] font-sans text-[14.5px] leading-relaxed text-muted-foreground">
              Plain-English explanations for every step. Understand the "why"
              behind the "what" as the algorithm runs.
            </p>
            <a
              href="#"
              className="mt-4 inline-flex items-center gap-1 font-mono text-[13px] text-primary hover:text-primary-glow"
            >
              Learn more <ArrowRight size={12} />
            </a>
          </div>
        </div>
        <div className="rounded-xl border border-hairline bg-card p-5">
          <div className="mb-2 font-sans text-[13px] font-semibold text-foreground">
            Explanation
          </div>
          <p className="font-sans text-[14px] leading-[1.75] text-foreground/80">
            We dequeue node 2 from the queue and visit it.
            <br />
            Then we enqueue its unvisited children (4 and 5) so they can be
            explored next.
            <br />
            This is Breadth-First Search (BFS).
          </p>
        </div>
      </div>
    </section>
  );
}

function MiniBfsTree() {
  const nodes: { id: number; x: number; y: number; state: "current" | "visited" | "unvisited" }[] = [
    { id: 1, x: 90, y: 25, state: "current" },
    { id: 2, x: 50, y: 75, state: "visited" },
    { id: 3, x: 130, y: 75, state: "unvisited" },
    { id: 4, x: 25, y: 125, state: "unvisited" },
    { id: 5, x: 75, y: 125, state: "unvisited" },
  ];
  const edges: [number, number][] = [
    [1, 2],
    [1, 3],
    [2, 4],
    [2, 5],
  ];
  const fill = (s: string) =>
    s === "current" ? "var(--primary)" : s === "visited" ? "var(--primary-tint-strong)" : "var(--card)";
  const stroke = (s: string) => (s === "unvisited" ? "var(--viz-edge)" : "var(--primary)");
  const map = Object.fromEntries(nodes.map((n) => [n.id, n]));
  return (
    <svg viewBox="0 0 170 155" className="w-full">
      {edges.map(([a, b]) => (
        <line
          key={`${a}-${b}`}
          x1={map[a].x}
          y1={map[a].y}
          x2={map[b].x}
          y2={map[b].y}
          stroke="var(--viz-edge)"
          strokeWidth="1.25"
        />
      ))}
      {nodes.map((n) => (
        <g key={n.id}>
          <circle
            cx={n.x}
            cy={n.y}
            r={14}
            fill={fill(n.state)}
            stroke={stroke(n.state)}
            strokeWidth="1.5"
          />
          <text
            x={n.x}
            y={n.y + 4}
            textAnchor="middle"
            fill={n.state === "current" ? "var(--card)" : "var(--ink)"}
            fontSize="12"
            fontFamily="JetBrains Mono, monospace"
          >
            {n.id}
          </text>
        </g>
      ))}
    </svg>
  );
}

function MiniBfsCode() {
  const rows: { n: number; hl?: boolean; t: React.ReactNode }[] = [
    { n: 1, t: <><Kw>from</Kw> collections <Kw>import</Kw> deque</> },
    { n: 2, t: <>&nbsp;</> },
    { n: 3, t: <><Kw>def</Kw> <Fn>bfs</Fn>(root):</> },
    { n: 4, t: <>&nbsp;&nbsp;<Kw>if</Kw> <Kw>not</Kw> root: <Kw>return</Kw> []</> },
    { n: 5, t: <>&nbsp;&nbsp;q, order = deque([root]), []</> },
    { n: 6, t: <>&nbsp;&nbsp;<Kw>while</Kw> q:</> },
    { n: 7, hl: true, t: <>&nbsp;&nbsp;&nbsp;&nbsp;node = q.popleft()</> },
    { n: 8, t: <>&nbsp;&nbsp;&nbsp;&nbsp;order.append(node.val)</> },
    { n: 9, t: <>&nbsp;&nbsp;&nbsp;&nbsp;q.extend([node.left, node.right])</> },
    { n: 10, t: <>&nbsp;&nbsp;<Kw>return</Kw> order</> },
  ];
  return (
    <div className="overflow-hidden rounded-lg border border-hairline">
      <div className="font-mono text-[11.5px] leading-[1.75]">
        {rows.map((r) => (
          <div key={r.n} className={`flex ${r.hl ? "bg-primary-tint" : ""}`}>
            <div className="flex w-8 shrink-0 items-center justify-end gap-0.5 pr-1.5 text-right text-muted-foreground/70">
              {r.hl && <ArrowRight size={9} className="text-primary" strokeWidth={2.5} />}
              <span>{r.n}</span>
            </div>
            <div className="border-l border-hairline px-2 text-foreground">{r.t}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------- Algorithm grid ------------------------------ */
function AlgorithmGrid() {
  type Item = {
    label: string;
    icon: React.ReactNode;
    chip?: "Featured" | "Pro";
  };
  const graphIcon = (
    <svg viewBox="0 0 40 24" className="h-6 w-10" fill="none" stroke="currentColor" strokeWidth="1.5">
      <line x1="8" y1="18" x2="20" y2="6" />
      <line x1="20" y1="6" x2="32" y2="18" />
      <circle cx="8" cy="18" r="3" fill="var(--card)" />
      <circle cx="20" cy="6" r="3" fill="currentColor" />
      <circle cx="32" cy="18" r="3" fill="var(--card)" />
    </svg>
  );
  const dijkstraIcon = (
    <svg viewBox="0 0 40 24" className="h-6 w-10" fill="none" stroke="currentColor" strokeWidth="1.5">
      <line x1="6" y1="12" x2="20" y2="6" />
      <line x1="20" y1="6" x2="34" y2="12" />
      <line x1="20" y1="6" x2="20" y2="20" />
      <circle cx="6" cy="12" r="3" fill="var(--card)" />
      <circle cx="20" cy="6" r="3" fill="currentColor" />
      <circle cx="34" cy="12" r="3" fill="var(--card)" />
      <circle cx="20" cy="20" r="3" fill="var(--card)" />
    </svg>
  );
  const barsIcon = (
    <svg viewBox="0 0 40 24" className="h-6 w-10" fill="currentColor">
      <rect x="4" y="10" width="4" height="12" />
      <rect x="12" y="4" width="4" height="18" />
      <rect x="20" y="14" width="4" height="8" />
      <rect x="28" y="8" width="4" height="14" />
    </svg>
  );
  const mergeIcon = (
    <svg viewBox="0 0 40 24" className="h-6 w-10" fill="none" stroke="currentColor" strokeWidth="1.5">
      <line x1="8" y1="6" x2="20" y2="18" />
      <line x1="32" y1="6" x2="20" y2="18" />
      <line x1="20" y1="18" x2="20" y2="22" />
      <circle cx="8" cy="6" r="2.5" fill="var(--card)" />
      <circle cx="32" cy="6" r="2.5" fill="var(--card)" />
      <circle cx="20" cy="18" r="2.5" fill="currentColor" />
    </svg>
  );

  const items: Item[] = [
    { label: "BFS", icon: graphIcon },
    { label: "DFS", icon: graphIcon },
    { label: "Dijkstra", icon: dijkstraIcon },
    { label: "Quicksort", icon: barsIcon, chip: "Featured" },
    { label: "Merge Sort", icon: mergeIcon, chip: "Featured" },
    { label: "Binary Search", icon: <Search size={22} strokeWidth={1.75} /> },
    { label: "DP Table", icon: <Grid3x3 size={22} strokeWidth={1.75} />, chip: "Pro" },
    { label: "Union-Find", icon: dijkstraIcon, chip: "Pro" },
    { label: "Heap", icon: <Layers size={22} strokeWidth={1.75} /> },
    { label: "And more", icon: <MoreHorizontal size={22} strokeWidth={1.75} /> },
  ];

  return (
    <section className="mx-auto max-w-[1200px] px-8 py-14">
      <h2 className="mb-10 text-center font-display text-[32px] font-semibold tracking-[-0.02em] text-foreground">
        Every algorithm, visualized
      </h2>
      <div className="grid grid-cols-5 gap-4">
        {items.map((it) => {
          const featured = it.chip === "Featured";
          return (
            <div
              key={it.label}
              className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border bg-card px-4 py-6 ${
                featured ? "border-primary" : "border-hairline"
              }`}
            >
              {it.chip && (
                <span
                  className={`absolute right-2 top-2 rounded-sm border px-1.5 py-0.5 font-mono text-[9px] tracking-wide ${
                    it.chip === "Featured"
                      ? "border-primary text-primary"
                      : "border-hairline text-muted-foreground"
                  }`}
                >
                  {it.chip}
                </span>
              )}
              {it.chip === "Pro" && (
                <Lock
                  size={11}
                  className="absolute right-8 top-3 text-muted-foreground"
                  strokeWidth={2}
                />
              )}
              <div className="text-primary">{it.icon}</div>
              <div className="font-sans text-[14px] text-foreground">{it.label}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------------------- Stats strip ------------------------------ */
function StatsStrip() {
  const stats = [
    { icon: <Code2 size={26} strokeWidth={1.75} />, value: "60+", label: "algorithms" },
    { icon: <BookOpen size={26} strokeWidth={1.75} />, value: "480", label: "lessons" },
    { icon: <Star size={26} strokeWidth={1.75} />, value: "4.9★", label: "average rating" },
  ];
  return (
    <section className="mx-auto max-w-[1200px] px-8 py-6">
      <div className="grid grid-cols-3 divide-x divide-hairline rounded-2xl border border-hairline bg-card px-4 py-6">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center justify-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-hairline text-primary">
              {s.icon}
            </div>
            <div>
              <div className="font-display text-[22px] font-semibold text-foreground">
                {s.value}
              </div>
              <div className="font-mono text-[11px] text-muted-foreground">{s.label}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------- CTA ----------------------------------- */
function CtaBand() {
  return (
    <section className="mx-auto max-w-[1200px] px-8 py-8">
      <div className="relative flex items-center justify-between rounded-2xl border border-primary-tint-strong bg-primary-tint px-14 py-10">
        <div className="rounded-lg border border-primary-tint-strong bg-card p-3">
          <div className="mb-1.5 flex gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-primary-tint-strong" />
            <span className="h-1.5 w-1.5 rounded-full bg-primary-tint-strong" />
            <span className="h-1.5 w-1.5 rounded-full bg-primary-tint-strong" />
          </div>
          <div className="flex items-center gap-2">
            <Play size={20} className="text-primary" fill="var(--primary)" />
            <AlgoraGlyph size={28} />
          </div>
        </div>

        <div className="flex flex-1 flex-col items-center">
          <h3 className="font-display text-[26px] font-semibold text-foreground">
            See it move. Start free.
          </h3>
          <button className="mt-5 rounded-lg bg-primary px-6 py-3 text-[15px] font-medium text-primary-foreground hover:bg-primary-glow transition-colors">
            Create free account
          </button>
          <p className="mt-3 font-mono text-[12px] text-muted-foreground">
            No credit card. Reduced-motion friendly.
          </p>
        </div>

        <svg width="80" height="80" viewBox="0 0 80 80" className="text-primary">
          <circle
            cx="40"
            cy="40"
            r="34"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeDasharray="3 4"
          />
          <line x1="40" y1="18" x2="40" y2="58" stroke="currentColor" strokeWidth="1.5" />
          <path d="M40 22 L58 28 L40 34 Z" fill="currentColor" />
        </svg>
      </div>
    </section>
  );
}

/* -------------------------------- Page --------------------------------- */
function VisualizerPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteNav active="Visualizer" />
      <Hero />
      <QuicksortDemo />
      <FeatureRows />
      <AlgorithmGrid />
      <StatsStrip />
      <CtaBand />
      <SiteFooter />
    </div>
  );
}
