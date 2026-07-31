import type React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { AppSidebar, AppTopBar } from "@/components/app-shell";

export const Route = createFileRoute("/explore")({
  component: ExplorePage,
  head: () => ({
    meta: [
      { title: "Explore algorithms — Algora" },
      {
        name: "description",
        content:
          "Browse 60+ interactive algorithm visualizers across data structures, graphs, sorting, searching, and dynamic programming.",
      },
      { property: "og:title", content: "Explore algorithms — Algora" },
      {
        property: "og:description",
        content:
          "Filter and open 60+ step-through visualizers for BFS, Dijkstra, Quicksort, DP tables and more.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const TEAL = "var(--primary)";
const INK = "var(--ink)";
const LINE = "var(--viz-edge)";

function TealPeriod() {
  return <span className="ml-1 inline-block h-2.5 w-2.5 bg-primary align-baseline" />;
}

/* ---------------- mini visualizations ---------------- */

function Node({
  cx,
  cy,
  n,
  filled = true,
  r = 11,
}: {
  cx: number;
  cy: number;
  n: number | string;
  filled?: boolean;
  r?: number;
}) {
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={filled ? TEAL : "var(--card)"}
        stroke={filled ? TEAL : LINE}
        strokeWidth="1.25"
      />
      <text
        x={cx}
        y={cy + 3.6}
        textAnchor="middle"
        fontFamily="JetBrains Mono, monospace"
        fontSize="10"
        fill={filled ? "var(--card)" : INK}
      >
        {n}
      </text>
    </g>
  );
}

function Arrow({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={TEAL} strokeWidth="1.25" markerEnd="url(#ah)" />;
}

function Defs() {
  return (
    <defs>
      <marker id="ah" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M0 1 L6.5 4 L0 7 z" fill={TEAL} />
      </marker>
    </defs>
  );
}

const THUMB = "h-[80px] w-[128px] shrink-0";

function BfsThumb() {
  return (
    <svg viewBox="0 0 150 92" className={THUMB} aria-hidden>
      <Defs />
      <Arrow x1={28} y1={26} x2={57} y2={26} />
      <Arrow x1={90} y1={26} x2={119} y2={26} />
      <Arrow x1={28} y1={66} x2={57} y2={66} />
      <Arrow x1={90} y1={66} x2={119} y2={66} />
      <Arrow x1={17} y1={38} x2={17} y2={53} />
      <Arrow x1={75} y1={38} x2={75} y2={53} />
      <Arrow x1={133} y1={38} x2={133} y2={53} />
      <Node cx={17} cy={26} n={1} />
      <Node cx={75} cy={26} n={2} />
      <Node cx={133} cy={26} n={3} />
      <Node cx={17} cy={66} n={4} />
      <Node cx={75} cy={66} n={5} />
      <Node cx={133} cy={66} n={6} />
    </svg>
  );
}

function DfsThumb() {
  return (
    <svg viewBox="0 0 150 92" className={THUMB} aria-hidden>
      <line x1={75} y1={22} x2={45} y2={52} stroke={LINE} strokeWidth="1.25" />
      <line x1={75} y1={22} x2={105} y2={52} stroke={LINE} strokeWidth="1.25" />
      <line x1={45} y1={52} x2={26} y2={78} stroke={LINE} strokeWidth="1.25" />
      <line x1={45} y1={52} x2={68} y2={78} stroke={LINE} strokeWidth="1.25" />
      <line x1={105} y1={52} x2={110} y2={78} stroke={LINE} strokeWidth="1.25" />
      <Node cx={75} cy={16} n={1} filled={false} />
      <Node cx={45} cy={52} n={2} />
      <Node cx={105} cy={52} n={3} filled={false} />
      <Node cx={26} cy={80} n={4} />
      <Node cx={68} cy={80} n={5} filled={false} />
      <Node cx={110} cy={80} n={6} filled={false} />
    </svg>
  );
}

function DijkstraThumb() {
  return (
    <svg viewBox="0 0 150 92" className={THUMB} aria-hidden>
      <line x1={75} y1={20} x2={30} y2={46} stroke={INK} strokeWidth="1.1" />
      <line x1={75} y1={20} x2={120} y2={46} stroke={INK} strokeWidth="1.1" />
      <line x1={30} y1={46} x2={75} y2={74} stroke={INK} strokeWidth="1.1" />
      <line x1={120} y1={46} x2={75} y2={74} stroke={INK} strokeWidth="1.1" />
      <text x={60} y={36} fontFamily="JetBrains Mono, monospace" fontSize="9" fill={INK}>
        2
      </text>
      <text x={84} y={36} fontFamily="JetBrains Mono, monospace" fontSize="9" fill={INK}>
        4
      </text>
      <text x={57} y={64} fontFamily="JetBrains Mono, monospace" fontSize="9" fill={INK}>
        1
      </text>
      <Node cx={75} cy={20} n={2} filled={false} />
      <Node cx={30} cy={46} n={1} filled={false} />
      <Node cx={120} cy={46} n={3} filled={false} />
      <Node cx={75} cy={74} n={4} filled={false} />
    </svg>
  );
}

function QuicksortThumb() {
  const bars = [
    { x: 8, h: 34, f: 34 },
    { x: 36, h: 52, f: 18 },
    { x: 64, h: 62, f: 26 },
    { x: 92, h: 44, f: 44 },
    { x: 120, h: 70, f: 30 },
  ];
  return (
    <svg viewBox="0 0 150 92" className={THUMB} aria-hidden>
      <Defs />
      <path d="M28 18 A20 12 0 0 1 62 16" fill="none" stroke={INK} strokeWidth="1.1" markerEnd="url(#ah)" />
      {bars.map((b) => (
        <g key={b.x}>
          <rect
            x={b.x}
            y={84 - b.h}
            width="22"
            height={b.h}
            rx="2"
            fill="var(--card)"
            stroke={LINE}
            strokeDasharray="3 2"
            strokeWidth="1"
          />
          <rect x={b.x} y={84 - b.f} width="22" height={b.f} rx="2" fill={TEAL} />
        </g>
      ))}
    </svg>
  );
}

function Cell({
  x,
  y,
  v,
  active = false,
  w = 24,
  h = 20,
}: {
  x: number;
  y: number;
  v: number | string;
  active?: boolean;
  w?: number;
  h?: number;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="3"
        fill={active ? TEAL : "var(--card)"}
        stroke={active ? TEAL : LINE}
        strokeWidth="1"
      />
      <text
        x={x + w / 2}
        y={y + h / 2 + 3.4}
        textAnchor="middle"
        fontFamily="JetBrains Mono, monospace"
        fontSize="9.5"
        fill={active ? "var(--card)" : INK}
      >
        {v}
      </text>
    </g>
  );
}

function MergeSortThumb() {
  return (
    <svg viewBox="0 0 150 92" className={THUMB} aria-hidden>
      <Defs />
      {[3, 1, 4, 2].map((v, i) => (
        <Cell key={i} x={27 + i * 24} y={2} v={v} />
      ))}
      <line x1={51} y1={22} x2={39} y2={34} stroke={LINE} strokeWidth="1" markerEnd="url(#ah)" />
      <line x1={99} y1={22} x2={111} y2={34} stroke={LINE} strokeWidth="1" markerEnd="url(#ah)" />
      {[1, 3].map((v, i) => (
        <Cell key={i} x={15 + i * 24} y={36} v={v} />
      ))}
      {[2, 4].map((v, i) => (
        <Cell key={i} x={87 + i * 24} y={36} v={v} />
      ))}
      <line x1={39} y1={56} x2={57} y2={66} stroke={LINE} strokeWidth="1" markerEnd="url(#ah)" />
      <line x1={111} y1={56} x2={93} y2={66} stroke={LINE} strokeWidth="1" markerEnd="url(#ah)" />
      {[1, 2, 3, 4].map((v, i) => (
        <Cell key={i} x={27 + i * 24} y={70} v={v} />
      ))}
    </svg>
  );
}

function BinarySearchThumb() {
  const vals = [1, 3, 5, 7, 9, 11, 13];
  return (
    <svg viewBox="0 0 150 92" className={THUMB} aria-hidden>
      {vals.map((v, i) => (
        <Cell key={i} x={5 + i * 20.5} y={14} v={v} w={19} h={22} active={v === 7} />
      ))}
      <line x1={78} y1={38} x2={78} y2={58} stroke={TEAL} strokeWidth="1.25" />
      <Cell x={66} y={58} v={7} w={24} h={22} />
    </svg>
  );
}

function DpTableThumb() {
  const grid = [
    ["i\\j", "0", "1", "2", "3"],
    ["0", "1", "0", "0", "0"],
    ["1", "1", "1", "1", "0"],
    ["2", "1", "1", "2", "2"],
    ["3", "1", "1", "2", "3"],
  ];
  return (
    <svg viewBox="0 0 150 92" className={THUMB} aria-hidden>
      {grid.map((row, r) =>
        row.map((v, c) => {
          const active = r === 4 && c === 4;
          const head = r === 0 || c === 0;
          return (
            <g key={`${r}-${c}`}>
              <rect
                x={13 + c * 25}
                y={4 + r * 17}
                width="25"
                height="17"
                fill={active ? TEAL : head ? "var(--paper)" : "var(--card)"}
                stroke={LINE}
                strokeWidth="0.9"
              />
              <text
                x={13 + c * 25 + 12.5}
                y={4 + r * 17 + 11.6}
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
                fontSize="8.5"
                fill={active ? "var(--card)" : INK}
              >
                {v}
              </text>
            </g>
          );
        }),
      )}
    </svg>
  );
}

function UnionFindThumb() {
  return (
    <svg viewBox="0 0 150 92" className={THUMB} aria-hidden>
      <Defs />
      <Arrow x1={22} y1={20} x2={45} y2={20} />
      <Arrow x1={95} y1={20} x2={118} y2={20} />
      <line x1={129} y1={31} x2={129} y2={48} stroke={TEAL} strokeWidth="1.25" markerEnd="url(#ah)" />
      <Arrow x1={22} y1={68} x2={45} y2={68} />
      <Arrow x1={95} y1={68} x2={118} y2={68} />
      <path d="M20 78 C55 92 95 92 122 80" fill="none" stroke={LINE} strokeWidth="1.1" strokeDasharray="3 3" />
      <Node cx={12} cy={20} n={1} filled={false} r={10} />
      <Node cx={56} cy={20} n={2} filled={false} r={10} />
      <Node cx={85} cy={20} n={3} filled={false} r={10} />
      <Node cx={129} cy={20} n={4} filled={false} r={10} />
      <Node cx={12} cy={68} n={1} filled={false} r={10} />
      <Node cx={56} cy={68} n={2} filled={false} r={10} />
      <Node cx={85} cy={68} n={3} filled={false} r={10} />
      <Node cx={129} cy={68} n={4} filled={false} r={10} />
    </svg>
  );
}

function HeapThumb() {
  return (
    <svg viewBox="0 0 150 92" className={THUMB} aria-hidden>
      <Defs />
      <line x1={75} y1={22} x2={45} y2={44} stroke={INK} strokeWidth="1.05" markerEnd="url(#ah)" />
      <line x1={75} y1={22} x2={105} y2={44} stroke={INK} strokeWidth="1.05" markerEnd="url(#ah)" />
      <line x1={45} y1={62} x2={26} y2={76} stroke={INK} strokeWidth="1.05" markerEnd="url(#ah)" />
      <line x1={45} y1={62} x2={64} y2={76} stroke={INK} strokeWidth="1.05" markerEnd="url(#ah)" />
      <line x1={105} y1={62} x2={90} y2={76} stroke={INK} strokeWidth="1.05" markerEnd="url(#ah)" />
      <line x1={105} y1={62} x2={122} y2={76} stroke={INK} strokeWidth="1.05" markerEnd="url(#ah)" />
      <Node cx={75} cy={14} n={1} filled={false} r={10} />
      <Node cx={45} cy={50} n={3} filled={false} r={10} />
      <Node cx={105} cy={50} n={2} filled={false} r={10} />
      <Node cx={22} cy={80} n={7} filled={false} r={10} />
      <Node cx={64} cy={80} n={8} filled={false} r={10} />
      <Node cx={88} cy={80} n={5} filled={false} r={10} />
      <Node cx={126} cy={80} n={4} filled={false} r={10} />
    </svg>
  );
}

/* ---------------- data ---------------- */

type Card = {
  name: string;
  desc: string;
  level: "Easy" | "Medium" | "Hard";
  progress: number;
  thumb: () => React.ReactElement;
  tag?: "In progress" | "Mastered" | "Pro";
};

const CARDS: Card[] = [
  { name: "BFS", desc: "Breadth-first search traversal of a graph.", level: "Easy", progress: 60, thumb: BfsThumb, tag: "In progress" },
  { name: "DFS", desc: "Depth-first search traversal of a graph.", level: "Easy", progress: 40, thumb: DfsThumb, tag: "In progress" },
  { name: "Dijkstra", desc: "Single-source shortest paths in a weighted graph.", level: "Medium", progress: 0, thumb: DijkstraThumb, tag: "Pro" },
  { name: "Quicksort", desc: "Divide and conquer sorting algorithm.", level: "Medium", progress: 0, thumb: QuicksortThumb, tag: "Pro" },
  { name: "Merge Sort", desc: "Efficient, stable sorting using divide and conquer.", level: "Medium", progress: 30, thumb: MergeSortThumb },
  { name: "Binary Search", desc: "Find an element in a sorted array.", level: "Easy", progress: 100, thumb: BinarySearchThumb, tag: "Mastered" },
  { name: "DP Table", desc: "Dynamic programming with state transitions.", level: "Medium", progress: 20, thumb: DpTableThumb },
  { name: "Union-Find", desc: "Disjoint set union with path compression.", level: "Medium", progress: 0, thumb: UnionFindThumb, tag: "Pro" },
  { name: "Heap", desc: "Binary heap and priority queue.", level: "Easy", progress: 15, thumb: HeapThumb },
];

const CATEGORIES = ["All", "Data Structures", "Graphs", "Sorting", "Searching", "Dynamic Programming"];

const LEVEL_CLASS: Record<Card["level"], string> = {
  Easy: "bg-primary-tint text-primary",
  Medium: "bg-warning-tint text-warning",
  Hard: "bg-error-tint text-error",
};

function Tag({ tag }: { tag: Card["tag"] }) {
  if (!tag) return null;
  if (tag === "Pro") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5">
        <span className="rounded-md border border-hairline bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
          Pro
        </span>
        <Lock className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.7} />
      </span>
    );
  }
  if (tag === "Mastered") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-primary-tint px-2 py-1 font-mono text-[11px] text-primary">
        Mastered
        <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary">
          <Check className="h-2.5 w-2.5 text-primary-foreground" strokeWidth={3} />
        </span>
      </span>
    );
  }
  return (
    <span className="shrink-0 rounded-md bg-primary-tint px-2 py-1 font-mono text-[11px] text-primary">
      In progress
    </span>
  );
}

function AlgoCard({ card }: { card: Card }) {
  const Thumb = card.thumb;
  const isTopTag = card.tag === "In progress" || card.tag === "Mastered";
  return (
    <article className="relative flex flex-col rounded-2xl border border-hairline bg-card">
      {isTopTag && (
        <div className="absolute right-3 top-3">
          <Tag tag={card.tag} />
        </div>
      )}
      <div className="flex flex-1 items-center gap-2 px-3.5 pt-3 pb-2.5">
        <Thumb />
        <div className="min-w-0 flex-1">
          <div className={`flex items-center gap-2 ${isTopTag ? "pr-[104px]" : ""}`}>
            <h3 className="font-mono text-[15px] font-medium leading-tight text-foreground">
              {card.name}
            </h3>
            {isTopTag ? null : <Tag tag={card.tag} />}
          </div>
          <p className="mt-1.5 text-[12.5px] leading-[1.4] text-muted-foreground">{card.desc}</p>
        </div>
      </div>


      <div className="flex items-center gap-3 border-t border-hairline px-4 py-2.5">
        <span
          className={`rounded-md px-2 py-1 font-mono text-[11px] ${LEVEL_CLASS[card.level]}`}
        >
          {card.level}
        </span>
        <span className="w-[34px] shrink-0 font-mono text-[11.5px] text-primary">
          {card.progress}%
        </span>
        <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${card.progress}%` }}
          />
        </div>
        <Link
          to="/algorithms/bfs"
          className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[12.5px] text-primary transition-opacity hover:opacity-80"
        >
          Open <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.9} />
        </Link>
      </div>
    </article>
  );
}

function ExplorePage() {
  return (
    <div className="flex h-screen overflow-hidden bg-paper text-foreground">
      <AppSidebar active="Explore" />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AppTopBar title="Explore" />

        <main className="flex-1 overflow-hidden px-8 pt-4 pb-2">
          <h1 className="text-[30px] font-semibold leading-none tracking-[-0.025em] text-foreground">
            Explore algorithms
            <TealPeriod />
          </h1>
          <p className="mt-2 font-mono text-[13.5px] text-muted-foreground">
            60+ interactive visualizers across data structures, graphs, and DP.
          </p>

          {/* Filter bar */}
          <div className="mt-3.5 flex items-end gap-6 rounded-2xl border border-hairline bg-card px-5 py-3">
            <div className="min-w-0">
              <div className="mb-2 font-mono text-[12px] text-muted-foreground">Category</div>
              <div className="flex items-center gap-2">
                {CATEGORIES.map((c) => {
                  const active = c === "Graphs";
                  return (
                    <button
                      key={c}
                      type="button"
                      className={[
                        "h-9 whitespace-nowrap rounded-xl px-3 font-mono text-[12.5px] transition-colors",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "border border-hairline bg-card text-foreground hover:bg-secondary",
                      ].join(" ")}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ml-auto flex shrink-0 items-end gap-3">
              <div>
                <div className="mb-2 font-mono text-[12px] text-muted-foreground">Difficulty</div>
                <button
                  type="button"
                  className="flex h-9 w-[130px] items-center justify-between whitespace-nowrap rounded-xl border border-hairline bg-card px-3 font-mono text-[13px] text-foreground hover:bg-secondary"
                >
                  All levels
                  <ChevronDown className="h-4 w-4 text-muted-foreground" strokeWidth={1.8} />
                </button>
              </div>
              <div>
                <div className="mb-2 font-mono text-[12px] text-muted-foreground">Sort:</div>
                <button
                  type="button"
                  className="flex h-9 w-[164px] items-center justify-between rounded-xl border border-hairline bg-card px-3.5 font-mono text-[13px] text-foreground hover:bg-secondary"
                >
                  Recommended
                  <ChevronDown className="h-4 w-4 text-muted-foreground" strokeWidth={1.8} />
                </button>
              </div>
            </div>
          </div>

          {/* Grid */}
          <div className="mt-3.5 grid grid-cols-3 gap-3.5">
            {CARDS.map((c) => (
              <AlgoCard key={c.name} card={c} />
            ))}
          </div>

          {/* Pagination */}
          <div className="mt-3.5 flex items-center justify-center gap-2">
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-hairline bg-card text-muted-foreground hover:bg-secondary"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.8} />
            </button>
            {["1", "2", "3"].map((p) => (
              <button
                key={p}
                type="button"
                className={[
                  "h-9 w-9 rounded-xl font-mono text-[13px] transition-colors",
                  p === "1"
                    ? "bg-primary text-primary-foreground"
                    : "border border-hairline bg-card text-foreground hover:bg-secondary",
                ].join(" ")}
              >
                {p}
              </button>
            ))}
            <span className="px-1 font-mono text-[13px] text-muted-foreground">…</span>
            <button
              type="button"
              className="h-9 w-9 rounded-xl border border-hairline bg-card font-mono text-[13px] text-foreground hover:bg-secondary"
            >
              7
            </button>
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-hairline bg-card text-muted-foreground hover:bg-secondary"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
