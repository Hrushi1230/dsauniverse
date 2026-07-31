import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, LineChart, Network, Star, StickyNote } from "lucide-react";
import { AppSidebar, AppWorkspaceBar } from "@/components/app-shell";

export const Route = createFileRoute("/practice/results")({
  component: ChallengeResults,
  head: () => ({
    meta: [
      { title: "All tests passed — Two Sum II results — Algora" },
      {
        name: "description",
        content:
          "Runtime, memory, complexity and XP breakdown for your accepted Two Sum II solution, plus what to learn next.",
      },
      { property: "og:title", content: "All tests passed — Two Sum II results — Algora" },
      {
        property: "og:description",
        content: "See runtime 42 ms, O(n) time, +80 XP earned and your recommended next challenge.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const STATS = [
  { label: "Runtime", value: "42", unit: "ms", note: "beats 88%" },
  { label: "Memory", value: "15.1", unit: "MB" },
  { label: "Attempts", value: "2" },
  { label: "XP earned", value: "+80", teal: true },
];

/* subtle flat teal confetti flecks */
const FLECKS = [
  { x: 62, y: 58, r: -18, w: 8 },
  { x: 118, y: 30, r: 24, w: 6 },
  { x: 152, y: 96, r: -40, w: 5 },
  { x: 214, y: 22, r: 12, w: 4 },
  { x: 690, y: 34, r: -25, w: 7 },
  { x: 742, y: 78, r: 30, w: 5 },
  { x: 786, y: 46, r: -12, w: 6 },
  { x: 812, y: 100, r: 40, w: 4 },
];

function Flecks() {
  return (
    <svg
      viewBox="0 0 860 130"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[130px] w-full"
    >
      {FLECKS.map((f, i) => (
        <rect
          key={i}
          x={f.x}
          y={f.y}
          width={f.w}
          height={2.4}
          rx={1.2}
          fill="var(--primary)"
          opacity={0.45}
          transform={`rotate(${f.r} ${f.x} ${f.y})`}
        />
      ))}
    </svg>
  );
}

function ComplexityCurve() {
  return (
    <svg viewBox="0 0 190 96" className="h-[96px] w-[190px]" aria-hidden="true">
      <line x1={10} y1={4} x2={10} y2={86} stroke="var(--hairline)" strokeDasharray="3 3" />
      <line x1={10} y1={86} x2={182} y2={86} stroke="var(--hairline)" strokeDasharray="3 3" />
      <path
        d="M14 82 C 70 80, 120 62, 158 18"
        fill="none"
        stroke="var(--primary)"
        strokeWidth={2}
        strokeLinecap="round"
        opacity={0.75}
      />
      <path d="M150 16 L162 12 L158 24 Z" fill="var(--primary)" opacity={0.75} />
    </svg>
  );
}

function ChallengeResults() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppSidebar active="Practice" collapsible />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppWorkspaceBar crumbs={["Practice", "Two Sum II", "Results"]} xp="2,230 XP" />

        <main className="flex min-h-0 flex-1 items-start justify-center overflow-hidden px-6 py-4">
          <section className="relative w-full max-w-[900px] rounded-2xl border border-hairline bg-card px-8 pb-6 pt-5">
            <Flecks />

            {/* Header */}
            <div className="relative flex items-center justify-center gap-6">
              <span className="flex h-[74px] w-[74px] shrink-0 items-center justify-center rounded-full bg-primary-tint">
                <Check className="h-9 w-9 text-primary" strokeWidth={2.4} />
              </span>
              <div>
                <h1 className="flex items-baseline gap-1.5 font-mono text-[38px] font-medium leading-none tracking-tight text-foreground">
                  All tests passed
                  <span className="h-[9px] w-[9px] rounded-[2px] bg-primary" />
                </h1>
                <p className="mt-2.5 font-mono text-[14px] text-muted-foreground">
                  Nice — that&rsquo;s your 4th solve today.
                </p>
              </div>
            </div>

            {/* Stats */}
            <div className="mt-6 grid grid-cols-4 gap-4">
              {STATS.map((s) => (
                <div
                  key={s.label}
                  className="rounded-2xl border border-hairline bg-card px-5 py-3.5 text-center"
                >
                  <div className="font-mono text-[12.5px] text-muted-foreground">
                    {s.label} <span className="text-primary">·</span>
                  </div>
                  <div
                    className={`mt-1 font-mono text-[26px] font-medium leading-none ${
                      s.teal ? "text-primary" : "text-foreground"
                    }`}
                  >
                    {s.value}
                    {s.unit && (
                      <span className="ml-1 text-[15px] text-muted-foreground">{s.unit}</span>
                    )}
                  </div>
                  <div className="mt-1.5 h-[17px] font-mono text-[12.5px] text-primary">
                    {s.note ?? ""}
                  </div>
                </div>
              ))}
            </div>

            {/* Complexity */}
            <div className="mt-4 flex items-center gap-5 rounded-2xl border border-hairline bg-card px-5 py-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-tint">
                <LineChart className="h-5 w-5 text-primary" strokeWidth={1.9} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-mono text-[12.5px] text-muted-foreground">Complexity</div>
                <div className="mt-0.5 font-mono text-[19px] font-medium text-foreground">
                  Time O(n) <span className="text-primary">·</span> Space O(1)
                </div>
                <p className="mt-1.5 font-mono text-[12.5px] leading-[1.55] text-muted-foreground">
                  Excellent! Your solution runs in O(n) time and O(1) space.
                  <br />
                  The brute-force approach is O(n²) time.
                </p>
              </div>
              <ComplexityCurve />
            </div>

            {/* XP strip */}
            <div className="mt-4 flex items-center gap-4 rounded-2xl border border-hairline bg-primary-tint/50 px-5 py-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary">
                <Star className="h-4.5 w-4.5 text-primary-foreground" strokeWidth={1.9} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-mono text-[13.5px] text-foreground">
                  Lvl 12 <span className="text-primary">·</span>{" "}
                  <span className="text-muted-foreground">2,230 / 2,400 XP</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-card">
                  <div className="h-full w-[93%] rounded-full bg-primary" />
                </div>
              </div>
              <span className="inline-flex h-9 shrink-0 items-center rounded-xl border border-primary/40 bg-card px-3.5 font-mono text-[12.5px] text-primary">
                +80 XP
              </span>
              <span className="shrink-0 font-mono text-[12.5px] text-muted-foreground">
                170 XP to Level 13
              </span>
            </div>

            {/* What's next */}
            <div className="mt-4 rounded-2xl border border-hairline bg-card p-4">
              <h2 className="text-[15px] font-semibold text-foreground">What&rsquo;s next</h2>
              <div className="mt-3 grid grid-cols-2 gap-4">
                {[
                  {
                    icon: Network,
                    title: "Try: 3Sum",
                    meta: "Medium",
                    body: "Find all unique triplets that sum to zero.",
                  },
                  {
                    icon: StickyNote,
                    title: "Review: Two Pointers",
                    meta: "6 cards",
                    body: "Reinforce the patterns behind this problem.",
                  },
                ].map(({ icon: Icon, title, meta, body }) => (
                  <div
                    key={title}
                    className="flex items-center gap-4 rounded-xl border border-hairline bg-card px-4 py-3"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-tint">
                      <Icon className="h-5 w-5 text-primary" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-semibold text-foreground">
                        {title} <span className="text-primary">·</span>{" "}
                        <span className="font-mono text-[12.5px] font-normal text-muted-foreground">
                          {meta}
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-[12px] text-muted-foreground">{body}</p>
                    </div>
                    <button className="inline-flex shrink-0 items-center gap-2 font-sans text-[13px] font-medium text-primary hover:underline">
                      Start <ArrowRight className="h-4 w-4" strokeWidth={2} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer buttons */}
            <div className="mt-5 flex items-center">
              <Link
                to="/practice/two-sum"
                className="inline-flex h-11 items-center gap-2.5 rounded-xl border border-primary bg-card px-6 font-sans text-[14px] font-medium text-primary hover:bg-primary-tint"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.9} /> Back to problem
              </Link>
              <button className="mx-auto inline-flex h-11 items-center rounded-xl border border-primary bg-card px-6 font-sans text-[14px] font-medium text-primary hover:bg-primary-tint">
                View solution
              </button>
              <Link
                to="/practice/two-sum"
                className="inline-flex h-11 items-center gap-2.5 rounded-xl bg-primary px-7 font-sans text-[14px] font-medium text-primary-foreground hover:bg-primary-glow"
              >
                Next challenge <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Link>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
