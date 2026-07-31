import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Flame,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";
import { AppSidebar, AppWorkspaceBar } from "@/components/app-shell";

export const Route = createFileRoute("/leagues")({
  component: Leagues,
  head: () => ({
    meta: [
      { title: "Teal League leaderboard — weekly rankings — Algora" },
      {
        name: "description",
        content:
          "See the Teal League weekly leaderboard: top 10 advance to Diamond. Track your rank, weekly XP and how far you are from climbing.",
      },
      { property: "og:title", content: "Teal League leaderboard — weekly rankings — Algora" },
      {
        property: "og:description",
        content: "You are #8 with 1,180 XP this week — 220 XP to reach #6.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type Row = {
  rank: number;
  name: string;
  handle: string;
  initials: string;
  xp: string;
  move: number | null;
  me?: boolean;
};

const ROWS: Row[] = [
  { rank: 1, name: "Vivaan K.", handle: "@vivaan", initials: "VK", xp: "1,980 XP", move: 2 },
  { rank: 2, name: "Sneha M.", handle: "@sneha_m", initials: "SM", xp: "1,845 XP", move: 1 },
  { rank: 3, name: "Rohan K.", handle: "@rohan_k", initials: "RK", xp: "1,760 XP", move: -1 },
  { rank: 4, name: "Aarav P.", handle: "@aaravp", initials: "AP", xp: "1,620 XP", move: null },
  { rank: 5, name: "Tanvi D.", handle: "@tanvi_d", initials: "TD", xp: "1,480 XP", move: 3 },
  { rank: 6, name: "Mehul S.", handle: "@mehul_s", initials: "MS", xp: "1,400 XP", move: -2 },
  { rank: 7, name: "Ishita S.", handle: "@ishita_s", initials: "IS", xp: "1,260 XP", move: 1 },
  { rank: 8, name: "Arjun R.", handle: "@arjun", initials: "AR", xp: "1,180 XP", move: 2, me: true },
  { rank: 9, name: "Nikhil P.", handle: "@nikhil_p", initials: "NP", xp: "1,090 XP", move: -1 },
  { rank: 10, name: "Pooja T.", handle: "@pooja_t", initials: "PT", xp: "1,020 XP", move: null },
  { rank: 11, name: "Karan D.", handle: "@karan_d", initials: "KD", xp: "980 XP", move: null },
  { rank: 12, name: "Aditya Y.", handle: "@aditya_y", initials: "AY", xp: "910 XP", move: null },
  { rank: 13, name: "Shruti N.", handle: "@shruti_n", initials: "SN", xp: "860 XP", move: -2 },
  { rank: 14, name: "Ananya B.", handle: "@ananya_b", initials: "AB", xp: "720 XP", move: null },
];

function Medallion({
  fill,
  stroke,
  active,
}: {
  fill: string;
  stroke: string;
  active?: boolean;
}) {
  return (
    <svg viewBox="0 0 32 34" className="h-[30px] w-[28px]" aria-hidden="true">
      <path
        d="M16 1.6 29.2 9.1v15.8L16 32.4 2.8 24.9V9.1z"
        fill={fill}
        stroke={stroke}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <path
        d="M16 8.5 22.4 12v7L16 22.5 9.6 19v-7z"
        fill="none"
        stroke={active ? "#ffffff" : stroke}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <circle cx={16} cy={15.5} r={2.2} fill={active ? "#ffffff" : stroke} />
    </svg>
  );
}

const TIERS = [
  { name: "Bronze", fill: "#f3e2d3", stroke: "#b07d4e" },
  { name: "Silver", fill: "#eef1f2", stroke: "#93a1a6" },
  { name: "Gold", fill: "#fbeec4", stroke: "#c9a23c" },
  { name: "Teal", fill: "#0e9c86", stroke: "#0e9c86", current: true },
  { name: "Diamond", fill: "#eaf0f4", stroke: "#7d97a8" },
];

function MedalChip({ rank }: { rank: number }) {
  const map: Record<number, [string, string]> = {
    1: ["#fbeec4", "#c9a23c"],
    2: ["#eef1f2", "#93a1a6"],
    3: ["#f3e2d3", "#b07d4e"],
  };
  const [fill, stroke] = map[rank];
  return (
    <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" aria-hidden="true">
      <circle cx={12} cy={12} r={10.2} fill={fill} stroke={stroke} strokeWidth={1.4} />
      <text
        x={12}
        y={16}
        textAnchor="middle"
        fill={stroke}
        fontFamily="JetBrains Mono, monospace"
        fontSize={11}
        fontWeight={600}
      >
        {rank}
      </text>
    </svg>
  );
}

function Move({ move }: { move: number | null }) {
  if (move === null) return <span className="font-mono text-[13px] text-muted-foreground">—</span>;
  const up = move > 0;
  return (
    <span
      className={`inline-flex items-center gap-1 font-mono text-[13px] ${
        up ? "text-primary" : "text-[#c2544a]"
      }`}
    >
      {up ? (
        <ChevronUp className="h-3.5 w-3.5" strokeWidth={2.4} />
      ) : (
        <ChevronDown className="h-3.5 w-3.5" strokeWidth={2.4} />
      )}
      {Math.abs(move)}
    </span>
  );
}

function Leagues() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppSidebar active="Compete" collapsible />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppWorkspaceBar crumbs={[]} search />

        <main className="flex min-h-0 flex-1 flex-col overflow-hidden px-8 py-4">
          <div className="flex shrink-0 items-start justify-between">
            <div>
              <h1 className="text-[28px] font-semibold leading-none tracking-tight text-foreground">
                Teal League
              </h1>
              <p className="mt-2 font-mono text-[13px] text-muted-foreground">
                Top 10 advance to the Diamond League. 3 days left.
              </p>
            </div>
            <span className="inline-flex h-10 items-center gap-2 rounded-xl border border-hairline bg-white px-4 font-mono text-[13px] text-foreground">
              <CalendarDays className="h-4 w-4 text-muted-foreground" strokeWidth={1.8} /> Week 24
            </span>
          </div>

          {/* League bar */}
          <div className="mt-3 flex shrink-0 items-center gap-1 rounded-2xl border border-hairline bg-white px-5 py-2.5">
            {TIERS.map((t, i) => (
              <div key={t.name} className="flex items-center">
                <div
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-1.5 ${
                    t.current ? "border border-primary/40 bg-primary-tint/70" : ""
                  }`}
                >
                  <Medallion fill={t.fill} stroke={t.stroke} active={t.current} />
                  <span
                    className={`font-mono text-[13px] leading-tight ${
                      t.current ? "text-primary" : "text-foreground"
                    }`}
                  >
                    {t.name}
                    {t.current && (
                      <span className="block text-[11px] text-primary/80">(Current)</span>
                    )}
                  </span>
                </div>
                {i < TIERS.length - 1 && (
                  <span className="mx-3 flex items-center gap-1.5">
                    <span className="h-px w-8 bg-hairline" />
                    <span className="h-1.5 w-1.5 rounded-full bg-hairline" />
                    <span className="h-px w-8 bg-hairline" />
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="mt-3 grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_310px] gap-4 pb-2">
            {/* Leaderboard */}
            <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-hairline bg-white">
              <div className="grid shrink-0 grid-cols-[64px_minmax(0,1fr)_120px_92px] items-center border-b border-hairline px-5 py-2.5 font-mono text-[12.5px] text-muted-foreground">
                <span>Rank</span>
                <span>Player</span>
                <span className="text-right">Weekly XP</span>
                <span className="text-right">Change</span>
              </div>

              <div className="min-h-0 flex-1 overflow-auto">
                {ROWS.map((r) => (
                  <div key={r.rank}>
                    <div
                      className={`relative grid grid-cols-[64px_minmax(0,1fr)_120px_92px] items-center border-b border-hairline px-5 py-[9px] ${
                        r.me ? "bg-primary-tint/60" : ""
                      }`}
                    >
                      {r.me && (
                        <span className="absolute left-0 top-0 h-full w-[3px] bg-primary" />
                      )}
                      <span className="flex items-center gap-2">
                        {r.rank <= 3 && <MedalChip rank={r.rank} />}
                        <span
                          className={`font-mono text-[13.5px] ${
                            r.me ? "text-primary" : "text-foreground"
                          }`}
                        >
                          {r.rank}
                        </span>
                      </span>

                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11px] ${
                            r.me
                              ? "bg-primary text-primary-foreground"
                              : "bg-primary-tint text-primary"
                          }`}
                        >
                          {r.initials}
                        </span>
                        <span
                          className={`w-[110px] shrink-0 truncate text-[14px] ${
                            r.me ? "font-semibold text-foreground" : "text-foreground"
                          }`}
                        >
                          {r.name}
                        </span>
                        <span
                          className={`truncate font-mono text-[12.5px] ${
                            r.me ? "text-primary" : "text-muted-foreground"
                          }`}
                        >
                          {r.handle}
                        </span>
                      </span>

                      <span
                        className={`text-right font-mono text-[13.5px] ${
                          r.me ? "font-medium text-primary" : "text-foreground"
                        }`}
                      >
                        {r.xp}
                      </span>

                      <span className="flex justify-end">
                        <Move move={r.move} />
                      </span>
                    </div>

                    {r.rank === 10 && (
                      <div className="relative flex items-center gap-3 px-5 py-2">
                        <span className="h-px flex-1 border-t border-dashed border-primary/50" />
                        <span className="font-mono text-[12px] text-primary">
                          PROMOTION ZONE (Top 10)
                        </span>
                        <span className="h-px flex-1 border-t border-dashed border-primary/50" />
                      </div>
                    )}
                  </div>
                ))}

                <div className="flex items-center gap-3 px-5 py-2">
                  <span className="h-px flex-1 border-t border-dashed border-hairline" />
                  <span className="font-mono text-[12px] text-muted-foreground">DEMOTION ZONE</span>
                  <span className="h-px flex-1 border-t border-dashed border-hairline" />
                </div>
              </div>
            </section>

            {/* Your standing */}
            <section className="flex min-h-0 flex-col rounded-2xl border border-hairline bg-white p-5">
              <h2 className="text-[16px] font-semibold text-foreground">Your standing</h2>
              <div className="mt-2 font-mono text-[42px] font-medium leading-none text-primary">#8</div>
              <div className="mt-3 font-mono text-[14px] text-foreground">1,180 XP this week</div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                <div className="h-full w-[70%] rounded-full bg-primary" />
              </div>
              <p className="mt-2 font-mono text-[12.5px] text-muted-foreground">
                220 XP to reach #6
              </p>

              <button className="mt-4 h-11 rounded-xl bg-primary font-mono text-[13.5px] text-primary-foreground hover:bg-primary-glow">
                Solve to climb
              </button>

              <div className="mt-4 flex items-center gap-2 border-t border-hairline pt-4">
                <Users className="h-4 w-4 text-muted-foreground" strokeWidth={1.8} />
                <div>
                  <div className="font-mono text-[12px] text-muted-foreground">League size</div>
                  <div className="font-mono text-[13.5px] text-foreground">120 students</div>
                </div>
              </div>

              <div className="mt-4 font-mono text-[12px] text-muted-foreground">
                Your stats this week
              </div>
              <div className="mt-2 space-y-2.5">
                {[
                  { icon: Zap, label: "Problems solved", value: "14" },
                  { icon: CheckSquare, label: "Lessons completed", value: "5" },
                  { icon: ShieldCheck, label: "Review streak", value: "23 days" },
                  { icon: Flame, label: "XP per day (avg)", value: "168" },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.7} />
                    <span className="flex-1 font-mono text-[12.5px] text-muted-foreground">
                      {label}
                    </span>
                    <span className="font-mono text-[12.5px] text-foreground">{value}</span>
                  </div>
                ))}
              </div>

              <button className="mt-auto inline-flex items-center gap-2 border-t border-hairline pt-4 font-mono text-[13px] text-primary hover:underline">
                View full breakdown <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </section>
          </div>

          <p className="shrink-0 pb-1 font-mono text-[12px] text-muted-foreground">
            XP is updated every 10 minutes.
          </p>
        </main>
      </div>
    </div>
  );
}
