import { createFileRoute } from "@tanstack/react-router";
import { Bookmark, Check, MoreVertical } from "lucide-react";
import { AppSidebar, AppWorkspaceBar } from "@/components/app-shell";

export const Route = createFileRoute("/review")({
  component: ReviewQueue,
  head: () => ({
    meta: [
      { title: "Review queue — spaced repetition — Algora" },
      {
        name: "description",
        content:
          "Work through today's 12 spaced-repetition cards and self-grade each one to lock in the algorithms you have learned.",
      },
      { property: "og:title", content: "Review queue — spaced repetition — Algora" },
      {
        property: "og:description",
        content: "Card 3 of 12: what data structure does BFS use to track the frontier?",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const TEAL = "var(--primary)";
const EDGE = "var(--viz-edge)";

const GNODES = [
  { id: 1, x: 34, y: 62, current: true },
  { id: 2, x: 148, y: 26 },
  { id: 3, x: 272, y: 26 },
  { id: 4, x: 148, y: 98 },
  { id: 5, x: 272, y: 98 },
  { id: 6, x: 386, y: 62 },
];

const GEDGES: [number, number, boolean][] = [
  [1, 2, true],
  [2, 3, true],
  [3, 6, false],
  [1, 4, true],
  [4, 5, true],
  [5, 6, false],
];

function HintGraph() {
  const byId = (id: number) => GNODES.find((n) => n.id === id)!;
  return (
    <svg viewBox="0 0 420 124" className="h-[124px] w-[420px]" role="img" aria-label="BFS frontier graph">
      {GEDGES.map(([a, b, teal]) => {
        const A = byId(a);
        const B = byId(b);
        return (
          <line
            key={`${a}-${b}`}
            x1={A.x}
            y1={A.y}
            x2={B.x}
            y2={B.y}
            stroke={teal ? TEAL : EDGE}
            strokeWidth={1.4}
          />
        );
      })}
      {GNODES.map((n) => (
        <g key={n.id}>
          <circle
            cx={n.x}
            cy={n.y}
            r={18}
            fill={n.current ? TEAL : "var(--card)"}
            stroke={n.current ? TEAL : n.id === 6 ? EDGE : TEAL}
            strokeWidth={1.5}
          />
          <text
            x={n.x}
            y={n.y + 5}
            textAnchor="middle"
            fill={n.current ? "var(--card)" : "var(--ink)"}
            fontFamily="JetBrains Mono, monospace"
            fontSize={13}
          >
            {n.id}
          </text>
        </g>
      ))}
    </svg>
  );
}

const GRADES = [
  { label: "Again", interval: "<1m" },
  { label: "Hard", interval: "10m" },
  { label: "Good", interval: "1d", active: true },
  { label: "Easy", interval: "4d" },
];

function ReviewQueue() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppSidebar active="Review" collapsible />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppWorkspaceBar crumbs={["Review queue"]} xp="2,150 XP" />

        <main className="flex min-h-0 flex-1 flex-col overflow-hidden px-8 py-4">
          {/* Progress strip */}
          <div className="flex shrink-0 items-center gap-6 rounded-2xl border border-hairline bg-card px-6 py-3.5">
            <div className="min-w-0 flex-1">
              <div className="font-mono text-[13.5px] text-foreground">Card 3 of 12</div>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-secondary">
                <div className="h-full w-[25%] rounded-full bg-primary" />
              </div>
            </div>
            <span className="shrink-0 font-mono text-[13px] text-muted-foreground">~8 min left</span>
            <span className="inline-flex h-10 shrink-0 items-center rounded-xl border border-primary/40 bg-card px-4 font-mono text-[13px] text-primary">
              Due today · 12
            </span>
          </div>

          {/* Card deck */}
          <div className="relative mx-auto mt-5 w-[720px] shrink-0">
            <div className="absolute -top-2 left-4 right-4 h-full rounded-2xl border border-hairline bg-card/70" />
            <div className="absolute -top-1 left-2 right-2 h-full rounded-2xl border border-hairline bg-card/90" />
            <div className="relative rounded-2xl border border-hairline bg-card px-7 pb-6 pt-5 shadow-[0_10px_30px_-18px_rgba(14,21,19,0.25)]">
              <div className="flex items-start justify-between">
                <span className="rounded-lg bg-primary-tint px-3 py-1.5 font-mono text-[12.5px] text-primary">
                  Graphs · BFS
                </span>
                <div className="flex items-center gap-3 text-muted-foreground">
                  <button aria-label="Bookmark card" className="hover:text-primary">
                    <Bookmark className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  </button>
                  <button aria-label="Card options" className="hover:text-primary">
                    <MoreVertical className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  </button>
                </div>
              </div>

              <h1 className="mt-3 text-center font-mono text-[22px] font-medium leading-[1.35] text-foreground">
                What data structure does BFS use to
                <br />
                track the frontier?
              </h1>

              <div className="mt-4 flex justify-center">
                <HintGraph />
              </div>

              <div className="mt-4 flex gap-3.5 rounded-2xl border border-hairline bg-primary-tint/60 px-5 py-4">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary">
                  <Check className="h-3.5 w-3.5 text-primary-foreground" strokeWidth={3} />
                </span>
                <div className="min-w-0">
                  <div className="font-mono text-[16px] font-medium text-primary">A queue (FIFO)</div>
                  <p className="mt-1.5 font-mono text-[12.5px] leading-[1.6] text-muted-foreground">
                    BFS explores nodes level by level using a queue to track the frontier (next nodes
                    to visit) in first-in, first-out order.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Self grade */}
          <div className="mt-5 shrink-0">
            <p className="text-center font-mono text-[14px] text-muted-foreground">
              How well did you remember?
            </p>
            <div className="mx-auto mt-3 grid w-[800px] grid-cols-4 gap-5">
              {GRADES.map((g) => (
                <div key={g.label} className="text-center">
                  <button
                    className={`h-12 w-full rounded-xl font-mono text-[14px] transition-colors ${
                      g.active
                        ? "bg-primary text-primary-foreground hover:bg-primary-glow"
                        : "border border-primary/50 bg-card text-primary hover:bg-primary-tint"
                    }`}
                  >
                    {g.label}
                  </button>
                  <div className="mt-2 font-mono text-[12.5px] text-muted-foreground">
                    {g.interval}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer row */}
          <div className="mx-auto mt-auto flex w-[900px] shrink-0 items-center justify-between border-t border-hairline pt-3.5">
            <button className="font-sans text-[13.5px] text-primary underline decoration-dotted underline-offset-4 hover:decoration-solid">
              Skip card
            </button>
            <span className="font-mono text-[13.5px] text-muted-foreground">
              Session XP <span className="text-primary">·</span>{" "}
              <span className="text-primary">+30</span>
            </span>
          </div>
        </main>
      </div>
    </div>
  );
}
