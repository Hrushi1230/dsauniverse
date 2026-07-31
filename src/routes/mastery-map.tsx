import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, Lock, Minus, Network, Package, Plus } from "lucide-react";
import { AppSidebar, AppWorkspaceBar } from "@/components/app-shell";

export const Route = createFileRoute("/mastery-map")({
  component: MasteryMap,
  head: () => ({
    meta: [
      { title: "Mastery map — your algorithm skill tree — Algora" },
      {
        name: "description",
        content:
          "See all 60 algorithm skills tiered from Foundations to Dynamic Programming, with 18 mastered, 6 in progress and 36 locked.",
      },
      { property: "og:title", content: "Mastery map — your algorithm skill tree — Algora" },
      {
        property: "og:description",
        content: "Your algorithm knowledge, mapped as a tiered skill tree with recommended next skills.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const TEAL = "var(--primary)";
const EDGE = "var(--hairline)";
const MUTED = "var(--slate)";

type Skill = {
  id: string;
  label: string;
  x: number;
  y: number;
  state: "mastered" | "progress" | "locked";
  pct?: number;
};

const SKILLS: Skill[] = [
  { id: "arrays", label: "Arrays", x: 78, y: 62, state: "mastered" },
  { id: "hashing", label: "Hashing", x: 78, y: 152, state: "mastered" },
  { id: "stacks", label: "Stacks", x: 78, y: 242, state: "mastered" },
  { id: "queues", label: "Queues", x: 78, y: 332, state: "mastered" },
  { id: "recursion", label: "Recursion", x: 78, y: 422, state: "locked" },

  { id: "bubble", label: "Bubble Sort", x: 278, y: 62, state: "mastered" },
  { id: "insertion", label: "Insertion Sort", x: 278, y: 152, state: "mastered" },
  { id: "merge", label: "Merge Sort", x: 278, y: 242, state: "mastered" },
  { id: "quick", label: "Quick Sort", x: 278, y: 332, state: "progress", pct: 60 },
  { id: "counting", label: "Counting Sort", x: 278, y: 422, state: "locked" },

  { id: "bfs", label: "BFS", x: 494, y: 62, state: "mastered" },
  { id: "dfs", label: "DFS", x: 494, y: 152, state: "mastered" },
  { id: "dijkstra", label: "Dijkstra", x: 494, y: 242, state: "progress", pct: 60 },
  { id: "astar", label: "A*", x: 494, y: 348, state: "locked" },
  { id: "topo", label: "Topological Sort", x: 494, y: 462, state: "locked" },

  { id: "dp1", label: "1D DP", x: 730, y: 68, state: "progress", pct: 40 },
  { id: "dp2", label: "2D DP", x: 730, y: 174, state: "progress", pct: 30 },
  { id: "knapsack", label: "Knapsack", x: 730, y: 276, state: "locked" },
  { id: "segtree", label: "Segment Tree", x: 730, y: 420, state: "locked" },
];

const LINKS: [string, string, boolean?][] = [
  ["arrays", "bubble"],
  ["hashing", "insertion"],
  ["stacks", "merge"],
  ["queues", "quick"],
  ["recursion", "counting"],
  ["bubble", "bfs"],
  ["insertion", "bfs"],
  ["merge", "dfs"],
  ["quick", "dijkstra"],
  ["counting", "astar"],
  ["dijkstra", "dp1"],
  ["bfs", "dp1"],
  ["dfs", "dp2"],
  ["astar", "knapsack", true],
  ["topo", "astar"],
  ["knapsack", "segtree"],
];

const TIERS = ["Foundations", "Sorting", "Graphs", "Dynamic Programming"];
const TIER_X = [78, 278, 494, 730];

function SkillTree() {
  const byId = (id: string) => SKILLS.find((s) => s.id === id)!;
  const R = 21;

  return (
    <svg viewBox="0 0 830 520" className="h-full w-full" role="img" aria-label="Algorithm skill tree">
      {/* tier headers */}
      {TIERS.map((t, i) => (
        <g key={t}>
          <text
            x={TIER_X[i]}
            y={16}
            textAnchor="middle"
            fill="var(--ink)"
            fontFamily="Instrument Sans, sans-serif"
            fontSize={14}
            fontWeight={600}
          >
            {t}
          </text>
          {i < TIERS.length - 1 && (
            <g stroke={MUTED} strokeWidth={1.2} fill="none">
              <line
                x1={(TIER_X[i] + TIER_X[i + 1]) / 2 - 12}
                y1={12}
                x2={(TIER_X[i] + TIER_X[i + 1]) / 2 + 12}
                y2={12}
              />
              <path
                d={`M${(TIER_X[i] + TIER_X[i + 1]) / 2 + 7} 7 L${
                  (TIER_X[i] + TIER_X[i + 1]) / 2 + 12
                } 12 L${(TIER_X[i] + TIER_X[i + 1]) / 2 + 7} 17`}
              />
            </g>
          )}
        </g>
      ))}

      {/* edges: orthogonal elbows */}
      {LINKS.map(([a, b, dashed]) => {
        const A = byId(a);
        const B = byId(b);
        const midX = (A.x + R + (B.x - R)) / 2;
        return (
          <path
            key={`${a}-${b}`}
            d={`M${A.x + R} ${A.y} H${midX} V${B.y} H${B.x - R}`}
            fill="none"
            stroke={EDGE}
            strokeWidth={1.4}
            strokeDasharray={dashed ? "5 4" : undefined}
          />
        );
      })}

      {/* nodes */}
      {SKILLS.map((s) => {
        const c = 2 * Math.PI * (R - 2);
        return (
          <g key={s.id}>
            {s.state === "mastered" && (
              <>
                <circle cx={s.x} cy={s.y} r={R} fill={TEAL} />
                <path
                  d={`M${s.x - 7} ${s.y} l5 5 l9 -10`}
                  fill="none"
                  stroke="var(--card)"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}

            {s.state === "progress" && (
              <>
                <circle cx={s.x} cy={s.y} r={R} fill="var(--card)" stroke={EDGE} strokeWidth={3} />
                <circle
                  cx={s.x}
                  cy={s.y}
                  r={R - 2}
                  fill="none"
                  stroke={TEAL}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeDasharray={`${(c * (s.pct ?? 0)) / 100} ${c}`}
                  transform={`rotate(-90 ${s.x} ${s.y})`}
                />
                <text
                  x={s.x}
                  y={s.y + 4}
                  textAnchor="middle"
                  fill="var(--ink)"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize={11}
                >
                  {s.pct}%
                </text>
              </>
            )}

            {s.state === "locked" && (
              <>
                <circle cx={s.x} cy={s.y} r={R} fill="var(--secondary)" stroke={EDGE} strokeWidth={1.5} />
                <g
                  transform={`translate(${s.x - 6} ${s.y - 7})`}
                  fill="none"
                  stroke={MUTED}
                  strokeWidth={1.5}
                  strokeLinecap="round"
                >
                  <rect x={0.5} y={6} width={11} height={7.5} rx={1.8} />
                  <path d="M3 6 V4.2 a3 3 0 0 1 6 0 V6" />
                </g>
              </>
            )}

            <text
              x={s.x}
              y={s.y + R + 17}
              textAnchor="middle"
              fill={s.state === "locked" ? MUTED : "var(--ink)"}
              fontFamily="Instrument Sans, sans-serif"
              fontSize={12.5}
            >
              {s.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function MasteryMap() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppSidebar active="My Path" collapsible />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppWorkspaceBar crumbs={["Mastery map"]} xp="2,150 XP" search />

        <main className="flex min-h-0 flex-1 flex-col overflow-hidden px-7 py-4">
          <h1 className="shrink-0 text-[28px] font-semibold leading-none tracking-tight text-foreground">
            Mastery map
          </h1>
          <p className="mt-2 shrink-0 font-mono text-[13px] text-muted-foreground">
            Your algorithm knowledge, mapped.{" "}
            <span className="text-foreground">18 of 60 skills mastered.</span>
          </p>

          <div className="mt-3 grid shrink-0 grid-cols-[repeat(3,184px)] gap-4">
            {[
              { label: "Mastered", value: "18", teal: true },
              { label: "In progress", value: "6", dot: true },
              { label: "Locked", value: "36", lock: true },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-hairline bg-card px-5 py-3">
                <div className="font-mono text-[12.5px] text-muted-foreground">{s.label}</div>
                <div className="mt-1 flex items-center gap-2">
                  <span
                    className={`font-mono text-[24px] font-medium leading-none ${
                      s.teal ? "text-primary" : "text-foreground"
                    }`}
                  >
                    {s.value}
                  </span>
                  {s.teal && <span className="h-1.5 w-1.5 rounded-[2px] bg-primary" />}
                  {s.dot && <span className="h-2 w-2 rounded-full bg-primary" />}
                  {s.lock && <Lock className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.8} />}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_340px] gap-4 pb-2">
            {/* Canvas */}
            <section className="relative flex min-h-0 flex-col rounded-2xl border border-hairline bg-card p-4">
              <div className="min-h-0 flex-1">
                <SkillTree />
              </div>

              <div className="mt-2 flex shrink-0 items-center">
                <div className="inline-flex items-center gap-5 rounded-xl border border-hairline bg-card px-4 py-2">
                  <span className="inline-flex items-center gap-2 font-mono text-[12px] text-foreground">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary">
                      <Check className="h-2.5 w-2.5 text-primary-foreground" strokeWidth={3.4} />
                    </span>
                    Mastered
                  </span>
                  <span className="inline-flex items-center gap-2 font-mono text-[12px] text-foreground">
                    <span className="h-4 w-4 rounded-full border-2 border-hairline border-t-primary border-l-primary" />
                    In progress
                  </span>
                  <span className="inline-flex items-center gap-2 font-mono text-[12px] text-foreground">
                    <Lock className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.8} />
                    Locked
                  </span>
                </div>

                <div className="ml-auto flex items-center gap-2">
                  <button
                    aria-label="Zoom out"
                    className="flex h-9 w-10 items-center justify-center rounded-xl border border-hairline bg-card text-foreground hover:bg-secondary"
                  >
                    <Minus className="h-4 w-4" strokeWidth={1.9} />
                  </button>
                  <button
                    aria-label="Zoom in"
                    className="flex h-9 w-10 items-center justify-center rounded-xl border border-hairline bg-card text-foreground hover:bg-secondary"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.9} />
                  </button>
                  <button className="h-9 rounded-xl border border-hairline bg-card px-4 font-mono text-[12.5px] text-foreground hover:bg-secondary">
                    Fit
                  </button>
                </div>
              </div>
            </section>

            {/* Recommended next */}
            <section className="flex min-h-0 flex-col rounded-2xl border border-hairline bg-card p-5">
              <h2 className="text-[16px] font-semibold text-foreground">Recommended next</h2>
              <p className="mt-2 font-mono text-[12px] leading-[1.6] text-muted-foreground">
                Keep learning to unlock the next set of powerful skills.
              </p>

              {[
                {
                  icon: Network,
                  title: "Dijkstra's Algorithm",
                  body: "Shortest paths in weighted graphs.",
                  prereqs: ["BFS", "DFS", "Graphs Basics"],
                },
                {
                  icon: Package,
                  title: "0/1 Knapsack DP",
                  body: "Optimize value with weight constraints.",
                  prereqs: ["1D DP", "Arrays"],
                },
              ].map(({ icon: Icon, title, body, prereqs }) => (
                <div key={title} className="mt-4 border-t border-hairline pt-4 first:border-t-0">
                  <div className="flex gap-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-hairline bg-primary-tint/60">
                      <Icon className="h-5 w-5 text-primary" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[14.5px] font-semibold leading-tight text-foreground">
                        {title}
                      </div>
                      <p className="mt-1 font-mono text-[12px] text-muted-foreground">{body}</p>
                    </div>
                  </div>
                  <div className="mt-3 font-mono text-[12px] text-primary">Prerequisites</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {prereqs.map((p) => (
                      <span
                        key={p}
                        className="rounded-lg border border-hairline bg-card px-2.5 py-1 font-mono text-[11.5px] text-muted-foreground"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                  <div className="mt-2.5 flex justify-end">
                    <button className="inline-flex items-center gap-2 font-sans text-[13.5px] font-medium text-primary hover:underline">
                      Start <ArrowRight className="h-4 w-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>
              ))}

              <button className="mt-auto inline-flex items-center gap-2 border-t border-hairline pt-4 font-sans text-[13.5px] font-medium text-primary hover:underline">
                View all recommended skills <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
