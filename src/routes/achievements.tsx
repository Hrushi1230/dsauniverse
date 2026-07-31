import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  Brain,
  Check,
  ChevronDown,
  Code2,
  Flame,
  Layers,
  Lightbulb,
  Lock,
  Monitor,
  Moon,
  Share2,
  Snowflake,
  Target,
  Timer,
  Trophy,
  Zap,
  type LucideIcon,
  BookCopy,
  Flag,
} from "lucide-react";
import { AppSidebar, AppWorkspaceBar } from "@/components/app-shell";

export const Route = createFileRoute("/achievements")({
  component: Achievements,
  head: () => ({
    meta: [
      { title: "Achievements & rewards — 24 of 60 badges — Algora" },
      {
        name: "description",
        content:
          "Track your algorithm badges: earned, in progress and locked. Spend XP in the rewards shop on streak freezes, themes and hint packs.",
      },
      { property: "og:title", content: "Achievements & rewards — 24 of 60 badges — Algora" },
      {
        property: "og:description",
        content: "Earn badges for streaks, graph mastery and speed — then spend XP on perks.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type Badge = {
  name: string;
  desc: string;
  icon: LucideIcon;
} & (
  | { state: "earned"; date: string }
  | { state: "progress"; pct: number; count: string }
  | { state: "locked"; hint: string }
);

const BADGES: Badge[] = [
  { name: "First Steps", desc: "Complete your first coding challenge.", icon: Flag, state: "earned", date: "Earned Jun 12" },
  { name: "Streak x7", desc: "Maintain a 7-day coding streak.", icon: Flame, state: "earned", date: "Earned May 28" },
  { name: "Graph Master", desc: "Solve 20 graph problems.", icon: Share2, state: "earned", date: "Earned Jun 05" },
  { name: "Speed Demon", desc: "Solve a problem in under 2 minutes.", icon: Zap, state: "earned", date: "Earned May 22" },
  { name: "Night Owl", desc: "Solve problems after 10 PM, 5 times.", icon: Moon, state: "earned", date: "Earned Jun 01" },
  { name: "Century Club", desc: "Solve 100 challenges in total.", icon: Layers, state: "progress", pct: 62, count: "62 / 100" },
  { name: "Perfect 10", desc: "Get 10 problems with 100% test pass rate.", icon: Target, state: "progress", pct: 60, count: "6 / 10" },
  { name: "Code Artisan", desc: "Write 50 solutions without hints.", icon: Code2, state: "locked", hint: "Unlocks at 50 solutions" },
  { name: "Concept Collector", desc: "Learn 40 different concepts.", icon: Lightbulb, state: "locked", hint: "Unlocks at 40 concepts" },
  { name: "Top Performer", desc: "Reach top 3 in any weekly leaderboard.", icon: Trophy, state: "locked", hint: "Unlocks at top 3" },
  { name: "Consistency King", desc: "Maintain a 30-day streak.", icon: Timer, state: "locked", hint: "Unlocks at 30 days" },
  { name: "Mastermind", desc: "Master 50 skills on the mastery map.", icon: Brain, state: "locked", hint: "Unlocks at 50 skills" },
];

function Crest({ icon: Icon, muted }: { icon: LucideIcon; muted?: boolean }) {
  const stroke = muted ? "var(--slate-soft)" : "var(--primary)";
  return (
    <span className="relative flex h-[62px] w-[56px] shrink-0 items-center justify-center">
      <svg viewBox="0 0 56 62" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path
          d="M28 2 52 15.5v31L28 60 4 46.5v-31z"
          fill={muted ? "var(--muted)" : "var(--card)"}
          stroke={stroke}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      </svg>
      <Icon
        className={`relative h-6 w-6 ${muted ? "text-slate-soft" : "text-primary"}`}
        strokeWidth={1.7}
      />
    </span>
  );
}

const SHOP = [
  { icon: Snowflake, name: "Streak Freeze", desc: "Protect your streak for one day.", price: "200 XP" },
  { icon: Monitor, name: "Theme: Mono", desc: "Clean mono theme for the editor.", price: "500 XP" },
  { icon: BookCopy, name: "Hint Pack", desc: "Get 5 hints for any challenge.", price: "150 XP" },
];

function Achievements() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppSidebar active="Achievements" collapsible />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppWorkspaceBar crumbs={[]} search />

        <main className="flex min-h-0 flex-1 flex-col overflow-hidden px-8 py-4">
          <div className="flex shrink-0 items-center justify-between gap-8">
            <div>
              <h1 className="text-[28px] font-semibold leading-none tracking-tight text-foreground">
                Achievements
              </h1>
              <p className="mt-2 font-mono text-[13px] text-muted-foreground">
                24 of 60 badges earned. Keep going.
              </p>
            </div>
            <div className="flex w-[420px] items-center gap-3">
              <span className="font-mono text-[13px] text-primary">40%</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                <div className="h-full w-[40%] rounded-full bg-primary" />
              </div>
            </div>
          </div>

          <div className="mt-3.5 flex shrink-0 items-center justify-between">
            <div className="flex overflow-hidden rounded-xl border border-hairline bg-card">
              {["All", "Earned", "In progress", "Locked"].map((t, i) => (
                <button
                  key={t}
                  className={`h-10 px-6 font-mono text-[13px] transition-colors ${
                    i > 0 ? "border-l border-hairline" : ""
                  } ${
                    i === 0 ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-secondary"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <button className="inline-flex h-10 items-center gap-2 rounded-xl border border-hairline bg-card px-4 font-mono text-[13px] text-foreground hover:bg-secondary">
              Category <ChevronDown className="h-4 w-4 text-muted-foreground" strokeWidth={1.9} />
            </button>
          </div>

          <div className="mt-3.5 grid min-h-0 flex-1 grid-cols-4 grid-rows-3 gap-3.5">
            {BADGES.map((b) => {
              const locked = b.state === "locked";
              return (
                <div
                  key={b.name}
                  className={`relative flex min-h-0 flex-col rounded-2xl border p-4 ${
                    b.state === "earned"
                      ? "border-primary/25 bg-primary-tint/40"
                      : locked
                        ? "border-hairline bg-paper"
                        : "border-hairline bg-card"
                  }`}
                >
                  {locked && (
                    <Lock
                      className="absolute right-3.5 top-3.5 h-3.5 w-3.5 text-muted-foreground"
                      strokeWidth={1.9}
                    />
                  )}
                  <div className="flex gap-3.5">
                    <Crest icon={b.icon} muted={locked} />
                    <div className="min-w-0 pt-1">
                      <div className="text-[14.5px] font-semibold leading-tight text-foreground">
                        {b.name}
                      </div>
                      <p className="mt-1 font-mono text-[11.5px] leading-[1.5] text-muted-foreground">
                        {b.desc}
                      </p>
                    </div>
                  </div>

                  <div className="mt-auto pt-3">
                    {b.state === "earned" && (
                      <span className="inline-flex items-center gap-2 font-mono text-[12px] text-primary">
                        <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                        {b.date}
                      </span>
                    )}
                    {b.state === "progress" && (
                      <>
                        <div className="flex items-center gap-2.5">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${b.pct}%` }}
                            />
                          </div>
                          <span className="shrink-0 font-mono text-[12px] text-foreground">
                            {b.count}
                          </span>
                        </div>
                      </>
                    )}
                    {b.state === "locked" && (
                      <span className="inline-flex items-center gap-2 font-mono text-[12px] text-muted-foreground">
                        <Lock className="h-3.5 w-3.5" strokeWidth={1.9} />
                        {b.hint}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Rewards shop */}
          <div className="mt-3.5 flex shrink-0 items-center gap-5 rounded-2xl border border-hairline bg-primary-tint/50 px-6 py-4">
            <div className="w-[150px] shrink-0">
              <div className="text-[17px] font-semibold leading-tight text-foreground">
                Rewards shop
              </div>
              <p className="mt-1 font-mono text-[12px] text-muted-foreground">Spend XP on perks</p>
            </div>

            {SHOP.map(({ icon: Icon, name, desc, price }) => (
              <div
                key={name}
                className="flex min-w-0 flex-1 items-start gap-3 rounded-xl border border-hairline bg-card px-3.5 py-3"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-hairline bg-primary-tint/60">
                  <Icon className="h-4.5 w-4.5 text-primary" strokeWidth={1.7} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-semibold leading-tight text-foreground">
                    {name}
                  </div>
                  <p className="mt-0.5 font-mono text-[11.5px] leading-[1.45] text-muted-foreground">
                    {desc}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="whitespace-nowrap font-mono text-[12.5px] text-primary">{price}</span>
                    <button className="h-7 rounded-lg bg-primary px-3 font-mono text-[12px] text-primary-foreground hover:bg-primary-glow">
                      Redeem
                    </button>
                  </div>
                </div>
              </div>
            ))}

            <div className="w-[160px] shrink-0 text-right">
              <div className="font-mono text-[13px] text-foreground">
                Balance: <span className="text-primary">2,150 XP</span>
              </div>
              <button className="mt-2 inline-flex items-center gap-2 font-mono text-[12.5px] text-primary hover:underline">
                View all rewards <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
