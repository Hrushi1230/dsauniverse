import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Code2, BookOpen, ListChecks } from "lucide-react";
import { AlgoraGlyph } from "@/components/site-chrome";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePrefsStore } from "@/stores/prefsStore";
import { authHeroStats } from "@/content/marketing-claims";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
  head: () => ({
    meta: [
      { title: "Start free — Algora" },
      {
        name: "description",
        content: `Start learning algorithms for free. ${authHeroStats[1].rawText}, ${authHeroStats[2].rawText}, no account needed.`,
      },
      { property: "og:title", content: "Start free — Algora" },
      {
        property: "og:description",
        content: `Start learning algorithms for free. ${authHeroStats[1].rawText}, ${authHeroStats[2].rawText}, no account needed.`,
      },
      { property: "og:type", content: "website" },
    ],
  }),
});

function AuthPage() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-paper text-foreground">
      <AuthTopBar />
      <main className="flex flex-1 min-h-0 overflow-hidden">
        <div className="flex w-full flex-col lg:flex-row">
          <LeftPanel />
          <RightPanel />
        </div>
      </main>
      <AuthFooter />
    </div>
  );
}

function AuthTopBar() {
  return (
    <header className="shrink-0 border-b border-hairline bg-card/95 backdrop-blur">
      <div className="mx-auto flex h-[64px] max-w-[1280px] items-center justify-between px-8">
        <Link to="/" className="flex items-center gap-2">
          <AlgoraGlyph />
          <span className="font-mono text-[22px] font-medium tracking-tight text-foreground">
            algora
          </span>
        </Link>
        <div className="flex items-center gap-2 font-mono text-[13px]">
          <span className="hidden text-muted-foreground sm:inline">Been here before?</span>
          <Link to="/dashboard" className="text-primary hover:underline">
            My dashboard
          </Link>
        </div>
      </div>
    </header>
  );
}

function LeftPanel() {
  const [name, setName] = useState("");
  const updateProfile = usePrefsStore((s) => s.updateProfile);
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) updateProfile({ fullName: name.trim() });
    navigate({ to: "/explore" });
  };

  return (
    <section className="flex flex-1 items-center justify-center px-6 py-6">
      <div className="w-full max-w-[500px] rounded-2xl border border-hairline bg-card p-7 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary-tint px-3 py-1 font-mono text-[11px] tracking-wider text-primary">
          NO ACCOUNT NEEDED
        </div>

        <h1 className="mt-4 font-sans text-[32px] font-semibold leading-[1.1] tracking-[-0.02em] text-foreground">
          Start learning free
          <span className="ml-1.5 inline-block h-2.5 w-2.5 bg-primary" />
        </h1>

        <p className="mt-2.5 font-sans text-[15px] leading-[1.6] text-muted-foreground">
          There is no sign-up. Your progress is saved in this browser, on this device.
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <Label
              htmlFor="learner-name"
              className="font-mono text-[11px] uppercase tracking-wider text-foreground"
            >
              What should we call you? (optional)
            </Label>
            <Input
              id="learner-name"
              autoComplete="given-name"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 rounded-xl border-hairline bg-card font-sans text-[15px]"
            />
          </div>

          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-primary font-sans text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary-glow"
          >
            Start learning
          </button>
        </form>

        <p className="mt-4 text-center font-sans text-[13px] leading-[1.6] text-muted-foreground">
          By starting you accept the{" "}
          <Link to="/terms" className="text-primary underline underline-offset-2">
            Terms
          </Link>{" "}
          and{" "}
          <Link to="/privacy" className="text-primary underline underline-offset-2">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </section>
  );
}

function RightPanel() {
  return (
    <section className="relative hidden flex-1 items-center justify-center bg-primary-tint px-8 py-8 lg:flex">
      <div className="w-full max-w-[440px]">
        <div className="rounded-2xl border border-hairline bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[13px] text-foreground">
              Binary Tree — Level Order Traversal
            </span>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                <span className="font-mono text-[11px] text-muted-foreground">Current</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-primary-tint-strong" />
                <span className="font-mono text-[11px] text-muted-foreground">Visited</span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-6">
            <div className="flex-1">
              <AuthTreeSvg />
            </div>
            <div className="flex w-[120px] flex-col items-center justify-center gap-2 border-l border-hairline pl-6">
              <ProgressRing progress={320 / 500} />
              <span className="font-mono text-[12px] text-muted-foreground">320 / 500 XP</span>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <p className="font-sans text-[20px] font-medium tracking-tight text-foreground">
            See the algorithm think
            <span className="ml-1 inline-block h-2 w-2 bg-primary" />.
          </p>
          <div className="mt-4 flex items-center justify-center gap-6 font-mono text-[13px] text-muted-foreground">
            <StatItem
              icon={<Code2 className="h-4 w-4" strokeWidth={1.5} />}
              value={authHeroStats[0].value}
              label={authHeroStats[0].label ?? "students"}
            />
            <StatItem
              icon={<BookOpen className="h-4 w-4" />}
              value={authHeroStats[1].value}
              label={authHeroStats[1].label ?? "lessons"}
            />
            <StatItem
              icon={<ListChecks className="h-4 w-4" strokeWidth={1.5} />}
              value={authHeroStats[2].value}
              label={authHeroStats[2].label ?? "rating"}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function StatItem({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="text-primary">{icon}</div>
      <div className="font-sans text-[16px] font-semibold text-foreground">{value}</div>
      <div className="text-[11px]">{label}</div>
    </div>
  );
}

function ProgressRing({ progress }: { progress: number }) {
  const radius = 34;
  const stroke = 6;
  const normalizedRadius = radius - stroke / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - progress * circumference;

  return (
    <div className="relative flex h-[90px] w-[90px] items-center justify-center">
      <svg width="90" height="90" viewBox="0 0 90 90" className="-rotate-90" aria-hidden="true">
        <circle
          cx="45"
          cy="45"
          r={normalizedRadius}
          fill="transparent"
          stroke="var(--hairline)"
          strokeWidth={stroke}
        />
        <circle
          cx="45"
          cy="45"
          r={normalizedRadius}
          fill="transparent"
          stroke="var(--primary)"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-[11px] text-muted-foreground">Lvl</span>
        <span className="font-sans text-[20px] font-semibold leading-none text-foreground">1</span>
      </div>
    </div>
  );
}

function AuthTreeSvg() {
  const nodes: Record<
    number,
    { x: number; y: number; state: "current" | "visited" | "unvisited" }
  > = {
    1: { x: 120, y: 28, state: "visited" },
    2: { x: 70, y: 78, state: "current" },
    3: { x: 170, y: 78, state: "unvisited" },
    4: { x: 45, y: 128, state: "unvisited" },
    5: { x: 95, y: 128, state: "unvisited" },
    6: { x: 170, y: 128, state: "unvisited" },
  };
  const edges: [number, number][] = [
    [1, 2],
    [1, 3],
    [2, 4],
    [2, 5],
    [3, 6],
  ];
  const fill = (s: string) =>
    s === "current"
      ? "var(--primary)"
      : s === "visited"
        ? "var(--primary-tint-strong)"
        : "var(--card)";
  const stroke = (s: string) => (s === "unvisited" ? "var(--viz-edge)" : "var(--primary)");
  const textColor = (s: string) => (s === "current" ? "var(--card)" : "var(--ink)");

  return (
    <svg viewBox="0 0 220 160" className="w-full" aria-hidden="true">
      {edges.map(([a, b]) => (
        <line
          key={`${a}-${b}`}
          x1={nodes[a].x}
          y1={nodes[a].y}
          x2={nodes[b].x}
          y2={nodes[b].y}
          stroke="var(--viz-edge)"
          strokeWidth="1.25"
        />
      ))}
      {Object.entries(nodes).map(([id, n]) => (
        <g key={id}>
          <circle
            cx={n.x}
            cy={n.y}
            r="18"
            fill={fill(n.state)}
            stroke={stroke(n.state)}
            strokeWidth="1.5"
          />
          <text
            x={n.x}
            y={n.y}
            dy="0.35em"
            textAnchor="middle"
            fill={textColor(n.state)}
            className="font-mono text-[13px] font-medium"
          >
            {id}
          </text>
        </g>
      ))}
    </svg>
  );
}

function AuthFooter() {
  return (
    <footer className="shrink-0 h-[44px] border-t border-hairline bg-card flex items-center justify-center">
      <div className="mx-auto max-w-[1280px] px-8 text-center font-mono text-[12px] text-muted-foreground">
        © 2026 Algora · No account needed · Reduced-motion friendly
      </div>
    </footer>
  );
}
