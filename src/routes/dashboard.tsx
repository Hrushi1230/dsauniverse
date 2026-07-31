import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Flame,
  Grid2x2,
  Layers,
  Lock,
  MoveHorizontal,
  ScrollText,
  Target,
  TrendingUp,
} from "lucide-react";
import { AppSidebar, AppTopBar } from "@/components/app-shell";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
  head: () => ({
    meta: [
      { title: "Dashboard — Algora" },
      {
        name: "description",
        content:
          "Your Algora home base: continue your lesson, track your streak and XP, and follow today's study plan.",
      },
      { property: "og:title", content: "Dashboard — Algora" },
      {
        property: "og:description",
        content:
          "Resume lessons, keep your streak alive, and follow your personalized algorithm-learning plan.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function TealPeriod() {
  return <span className="ml-0.5 inline-block h-2.5 w-2.5 bg-primary align-baseline" />;
}

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

function StreakCard() {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-hairline bg-white px-5 py-4">
      <Flame className="h-8 w-8 shrink-0 text-primary" strokeWidth={1.6} />
      <div className="min-w-0">
        <div className="font-mono text-[13px] text-foreground">Streak · 23 days</div>
        <div className="mt-2 flex items-center gap-2">
          {WEEK.map((d, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <span className="font-mono text-[11px] text-muted-foreground">{d}</span>
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary">
                <svg viewBox="0 0 10 10" className="h-2.5 w-2.5">
                  <path
                    d="M2 5.2 L4 7.2 L8 3"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Ring({ pct }: { pct: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 56 56" className="h-14 w-14 shrink-0">
      <circle cx="28" cy="28" r={r} fill="none" stroke="var(--secondary)" strokeWidth="5" />
      <circle
        cx="28"
        cy="28"
        r={r}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${(c * pct) / 100} ${c}`}
        transform="rotate(-90 28 28)"
      />
      <text
        x="28"
        y="32"
        textAnchor="middle"
        fontSize="12"
        fontFamily="JetBrains Mono, monospace"
        fill="var(--primary)"
      >
        {pct}%
      </text>
    </svg>
  );
}

const PLAN = [
  { icon: MoveHorizontal, title: "Two Pointers", time: "20m", due: true },
  { icon: Layers, title: "Sliding Window", time: "25m", due: false },
  { icon: ScrollText, title: "Review: 6 cards", time: "10m", due: false },
];

const PATH = [
  { n: 1, label: "Arrays &\nTwo Pointers", state: "current" },
  { n: 2, label: "Hashing &\nSets", state: "next" },
  { n: 3, label: "Graph\nBFS", state: "locked" },
  { n: 4, label: "Binary Search\n& Variants", state: "locked" },
  { n: 5, label: "Dynamic\nProgramming", state: "locked" },
] as const;

function DashboardPage() {
  return (
    <div className="flex h-screen overflow-hidden bg-paper text-foreground">
      <AppSidebar active="Dashboard" />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AppTopBar title="Dashboard" />

        <main className="flex-1 overflow-hidden px-8 pt-4 pb-2">
          <h1 className="text-[30px] font-semibold leading-none tracking-[-0.025em] text-foreground">
            Welcome back, Arjun
            <TealPeriod />
          </h1>
          <p className="mt-2 font-mono text-[13.5px] text-muted-foreground">
            You&apos;re 250 XP from Level 13 — keep the streak alive.
          </p>

          {/* Continue learning */}
          <div className="mt-4 rounded-2xl border border-hairline bg-white px-6 py-4">
            <div className="text-[16px] font-semibold text-foreground">Continue learning</div>
            <div className="mt-3 flex items-center gap-5">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-hairline bg-white">
                <Grid2x2 className="h-6 w-6 text-primary" strokeWidth={1.6} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[20px] font-semibold text-foreground">BFS on Grids</div>
                <div className="mt-1.5 inline-flex rounded-lg border border-hairline px-3 py-1 font-mono text-[12px] text-muted-foreground">
                  Interview Prep Fast-Track · Lesson 12 of 42
                </div>
                <div className="mt-2.5 flex items-center gap-3">
                  <span className="font-mono text-[12px] text-primary">60%</span>
                  <div className="h-2 w-[420px] overflow-hidden rounded-full bg-secondary">
                    <div className="h-full w-[60%] rounded-full bg-primary" />
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-primary px-6 font-mono text-[14px] font-medium text-primary-foreground transition-colors hover:bg-primary-glow"
              >
                Resume lesson <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Stats row */}
          <div className="mt-3.5 grid grid-cols-3 gap-3.5">
            <StreakCard />
            <div className="rounded-2xl border border-hairline bg-white px-5 py-4">
              <div className="font-mono text-[13px] text-foreground">This week · 3.5 / 4h</div>
              <div className="mt-2 flex items-center gap-4">
                <Ring pct={87} />
                <div>
                  <div className="text-[14px] text-foreground">Almost there!</div>
                  <div className="mt-0.5 font-mono text-[12.5px] text-muted-foreground">
                    30m to hit your goal.
                  </div>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-hairline bg-white px-5 py-4">
              <div className="font-mono text-[13px] text-foreground">
                XP today · <span className="text-primary">+180</span>
              </div>
              <div className="mt-2 flex items-center gap-4">
                <TrendingUp className="h-8 w-8 shrink-0 text-primary" strokeWidth={1.6} />
                <div className="font-mono text-[12.5px] text-muted-foreground">
                  Nice work! Keep
                  <br />
                  the momentum.
                </div>
              </div>
            </div>
          </div>

          {/* Lower body */}
          <div className="mt-3.5 grid grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-3.5">
            <div className="rounded-2xl border border-hairline bg-white px-6 py-4">
              <div className="flex items-center justify-between">
                <span className="text-[16px] font-semibold text-foreground">Today&apos;s plan</span>
                <span className="font-mono text-[12.5px] text-primary">View all</span>
              </div>
              <div className="mt-1">
                {PLAN.map(({ icon: Icon, title, time, due }, i) => (
                  <div
                    key={title}
                    className={[
                      "flex items-center gap-3 py-2.5",
                      i > 0 ? "border-t border-hairline" : "",
                    ].join(" ")}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-hairline bg-white">
                      <Icon className="h-4 w-4 text-primary" strokeWidth={1.7} />
                    </span>
                    <span className="text-[14.5px] text-foreground">{title}</span>
                    {due && (
                      <span className="rounded-md bg-primary-tint px-2 py-0.5 font-mono text-[11px] text-primary">
                        Due now
                      </span>
                    )}
                    <span className="ml-auto rounded-lg border border-hairline px-3 py-1 font-mono text-[12px] text-foreground">
                      {time}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[12.5px] text-primary">
                      Start <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-hairline bg-white px-6 py-4">
              <div className="flex items-center justify-between">
                <span className="text-[16px] font-semibold text-foreground">Your path</span>
                <Link
                  to="/paths"
                  className="inline-flex items-center gap-1.5 font-mono text-[12.5px] text-primary"
                >
                  View full path <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-6 flex items-start">
                {PATH.map((node, i) => (
                  <div key={node.n} className="flex min-w-0 flex-1 flex-col items-center">
                    <div className="flex w-full items-center">
                      <span
                        className={[
                          "h-px flex-1",
                          i === 0 ? "bg-transparent" : node.state === "next" ? "bg-primary" : "bg-hairline",
                        ].join(" ")}
                      />
                      <span className="relative flex flex-col items-center">
                        {node.state === "locked" && (
                          <Lock
                            className="absolute -top-5 h-3.5 w-3.5 text-muted-foreground"
                            strokeWidth={1.8}
                          />
                        )}
                        <span
                          className={[
                            "flex h-9 w-9 items-center justify-center rounded-full font-mono text-[13px]",
                            node.state === "current"
                              ? "bg-primary text-primary-foreground"
                              : node.state === "next"
                                ? "bg-primary-tint text-primary"
                                : "bg-secondary text-muted-foreground",
                          ].join(" ")}
                        >
                          {node.n}
                        </span>
                      </span>
                      <span
                        className={[
                          "h-px flex-1",
                          i === PATH.length - 1
                            ? "bg-transparent"
                            : node.state === "current"
                              ? "bg-primary"
                              : "bg-hairline",
                        ].join(" ")}
                      />
                    </div>
                    <div className="mt-2 whitespace-pre text-center text-[11.5px] leading-[1.35] text-foreground">
                      {node.label}
                    </div>
                    <div
                      className={[
                        "mt-1.5 font-mono text-[11px]",
                        node.state === "locked" ? "text-muted-foreground" : "text-primary",
                      ].join(" ")}
                    >
                      {node.state === "current"
                        ? "Current"
                        : node.state === "next"
                          ? "Up next"
                          : "Locked"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Daily quest */}
          <div className="mt-3.5 flex items-center gap-5 rounded-2xl bg-primary-tint/60 px-6 py-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-tint">
              <Target className="h-6 w-6 text-primary" strokeWidth={1.6} />
            </span>
            <div>
              <div className="text-[16px] font-semibold text-foreground">Daily quest</div>
              <div className="mt-0.5 font-mono text-[13px] text-muted-foreground">
                Solve 2 challenges to earn <span className="text-primary">+100 XP</span>
              </div>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <span className="font-mono text-[13px] text-foreground">1 / 2</span>
              <div className="h-2 w-[200px] overflow-hidden rounded-full bg-secondary">
                <div className="h-full w-1/2 rounded-full bg-primary" />
              </div>
            </div>
            <button
              type="button"
              className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-primary px-6 font-mono text-[14px] font-medium text-primary-foreground transition-colors hover:bg-primary-glow"
            >
              Go to practice <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </main>

        <footer className="flex h-[44px] shrink-0 items-center justify-center">
          <p className="font-mono text-[12px] text-muted-foreground">
            © 2026 Algora &nbsp;·&nbsp; Welcome aboard &nbsp;·&nbsp; Reduced-motion friendly
          </p>
        </footer>
      </div>
    </div>
  );
}
