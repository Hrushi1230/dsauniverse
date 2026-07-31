import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Clock,
  Flame,
  Layers,
  Shield,
  Target,
} from "lucide-react";
import { AppSidebar, AppWorkspaceBar } from "@/components/app-shell";

export const Route = createFileRoute("/quests")({
  component: Quests,
  head: () => ({
    meta: [
      { title: "Quests — daily goals, XP and rewards — Algora" },
      {
        name: "description",
        content:
          "Complete daily and weekly algorithm quests to earn XP, badges and streak freezes. Track progress and claim rewards before the timer resets.",
      },
      { property: "og:title", content: "Quests — daily goals, XP and rewards — Algora" },
      {
        property: "og:description",
        content: "Daily quests, a weekly Graph Master challenge, and streak freezes — all in one screen.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const DAILY = [
  {
    icon: Target,
    title: "Solve 3 challenges",
    detail: "Solve any 3 coding challenges.",
    pct: 66,
    count: "2 / 3",
    done: false,
  },
  {
    icon: BookOpen,
    title: "Finish 1 lesson",
    detail: "Complete any 1 lesson.",
    pct: 100,
    count: "1 / 1",
    done: true,
  },
  {
    icon: Layers,
    title: "Review 10 cards",
    detail: "Review 10 flashcards in the review queue.",
    pct: 100,
    count: "10 / 10",
    done: true,
  },
  {
    icon: Flame,
    title: "Keep your streak",
    detail: "Maintain your daily streak.",
    pct: 100,
    count: "23",
    flame: true,
    done: true,
  },
];

function Ring({ value, total }: { value: number; total: number }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 104 104" className="h-[104px] w-[104px]" role="img" aria-label={`${value} of ${total}`}>
      <circle cx={52} cy={52} r={r} fill="none" stroke="var(--hairline)" strokeWidth={7} />
      <circle
        cx={52}
        cy={52}
        r={r}
        fill="none"
        stroke="var(--primary)"
        strokeWidth={7}
        strokeLinecap="round"
        strokeDasharray={`${(c * value) / total} ${c}`}
        transform="rotate(-90 52 52)"
      />
      <text
        x={52}
        y={57}
        textAnchor="middle"
        fill="var(--ink)"
        fontFamily="JetBrains Mono, monospace"
        fontSize={16}
      >
        {value} / {total}
      </text>
    </svg>
  );
}

function GraphMasterGlyph() {
  return (
    <svg viewBox="0 0 88 76" className="h-[76px] w-[88px]" role="img" aria-label="Graph challenge">
      <g stroke="var(--primary)" strokeWidth={1.8} fill="none" strokeLinecap="round">
        <path d="M44 14 L18 60 M44 14 L70 60 M18 60 L70 60" />
      </g>
      <circle cx={44} cy={14} r={7.5} fill="var(--card)" stroke="var(--primary)" strokeWidth={1.8} />
      <circle cx={18} cy={60} r={7.5} fill="var(--card)" stroke="var(--primary)" strokeWidth={1.8} />
      <circle cx={70} cy={60} r={7.5} fill="var(--primary)" />
    </svg>
  );
}

function Quests() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppSidebar active="Compete" collapsible />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppWorkspaceBar crumbs={[]} search />

        <main className="flex min-h-0 flex-1 flex-col overflow-hidden px-8 py-4">
          <div className="flex shrink-0 items-start justify-between">
            <div>
              <h1 className="text-[30px] font-semibold leading-none tracking-tight text-foreground">
                Quests
              </h1>
              <p className="mt-2 font-mono text-[13.5px] text-muted-foreground">
                Complete goals to earn XP, badges, and streak freezes.
              </p>
            </div>
            <span className="inline-flex h-11 items-center gap-2 rounded-xl border border-hairline bg-card px-4 font-mono text-[13.5px] text-foreground">
              <Clock className="h-4 w-4 text-primary" strokeWidth={1.8} /> Resets in 08:12:47
            </span>
          </div>

          <div className="mt-4 flex shrink-0 overflow-hidden rounded-xl border border-hairline bg-card">
            {["Daily", "Weekly", "Special"].map((t, i) => (
              <button
                key={t}
                className={`h-11 w-[116px] font-mono text-[13.5px] transition-colors ${
                  i > 0 ? "border-l border-hairline" : ""
                } ${
                  i === 0
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground hover:bg-secondary"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <h2 className="mt-3 shrink-0 font-mono text-[14px] text-foreground">Daily quests</h2>

          <div className="mt-2.5 shrink-0 divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-card">
            {DAILY.map(({ icon: Icon, title, detail, pct, count, done, flame }) => (
              <div key={title} className="flex items-center gap-4 px-5 py-3">
                <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl border border-hairline bg-primary-tint/60">
                  <Icon className="h-6 w-6 text-primary" strokeWidth={1.7} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-semibold leading-tight text-foreground">
                    {title}
                  </div>
                  <p className="mt-0.5 font-mono text-[12.5px] text-muted-foreground">{detail}</p>
                  <div className="mt-2 h-[7px] w-full max-w-[400px] overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <span className="flex w-[86px] shrink-0 items-center justify-center gap-1.5 font-mono text-[13px] text-foreground">
                  {count}
                  {flame && <Flame className="h-4 w-4 text-primary" strokeWidth={1.8} />}
                </span>

                <span className="shrink-0 rounded-lg border border-hairline bg-card px-3 py-1.5 font-mono text-[12.5px] text-primary">
                  +50 XP
                </span>

                <div className="flex w-[150px] shrink-0 items-center justify-end gap-3">
                  {done ? (
                    <>
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                        <Check className="h-3 w-3 text-primary-foreground" strokeWidth={3.4} />
                      </span>
                      <button className="h-9 rounded-lg bg-primary px-5 font-mono text-[13px] text-primary-foreground hover:bg-primary-glow">
                        Claim
                      </button>
                    </>
                  ) : (
                    <button className="inline-flex items-center gap-2 font-mono text-[13px] text-primary hover:underline">
                      Go <ArrowRight className="h-4 w-4" strokeWidth={2} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Weekly challenge */}
          <div className="mt-3 flex shrink-0 items-center gap-6 rounded-2xl border border-hairline bg-primary-tint/60 px-7 py-4">
            <GraphMasterGlyph />
            <div className="min-w-0 flex-1">
              <div className="font-mono text-[13px] text-primary">Weekly challenge</div>
              <div className="mt-1 text-[19px] font-semibold leading-tight text-foreground">
                Graph Master — solve 10 graph problems this week
              </div>
              <p className="mt-1 font-mono text-[12.5px] text-muted-foreground">
                Tackle more graph problems and level up your skills.
              </p>
              <div className="mt-2 inline-flex items-center gap-2 font-mono text-[12.5px] text-foreground">
                <CalendarDays className="h-4 w-4 text-primary" strokeWidth={1.8} />
                Reward: “Graph Master” badge + 300 XP
              </div>
            </div>
            <Ring value={6} total={10} />
            <button className="h-12 shrink-0 rounded-xl bg-primary px-7 font-mono text-[14px] text-primary-foreground hover:bg-primary-glow">
              Continue
            </button>
          </div>

          <div className="mt-3 inline-flex shrink-0 items-center gap-2 font-mono text-[13px] text-muted-foreground">
            <Shield className="h-4 w-4 text-primary" strokeWidth={1.8} />
            Streak freezes: <span className="text-foreground">2 available</span>
          </div>
        </main>
      </div>
    </div>
  );
}
