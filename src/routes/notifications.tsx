import { createFileRoute } from "@tanstack/react-router";
import {
  BarChart3,
  Clock,
  Flame,
  Pencil,
  Reply,
  Share2,
  ShieldCheck,
  Star,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { AppSidebar, AppWorkspaceBar } from "@/components/app-shell";

export const Route = createFileRoute("/notifications")({
  component: Notifications,
  head: () => ({
    meta: [
      { title: "Notifications — 5 unread — Algora" },
      {
        name: "description",
        content:
          "Your Algora activity inbox: badges earned, streak reminders, path updates and league changes — plus email and push preferences.",
      },
      { property: "og:title", content: "Notifications — 5 unread — Algora" },
      {
        property: "og:description",
        content: "Catch up on badges, streaks and league changes, and tune how you're notified.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type Item = {
  icon: LucideIcon;
  title: string;
  detail: string;
  time: string;
  unread?: boolean;
};

const TODAY: Item[] = [
  {
    icon: ShieldCheck,
    title: "You earned the 'Graph Master' badge",
    detail: "Great job! You've mastered Graphs.",
    time: "2h",
    unread: true,
  },
  {
    icon: Flame,
    title: "Keep your streak alive!",
    detail: "You're on a 23-day streak. Solve a problem today.",
    time: "4h",
    unread: true,
  },
  {
    icon: Share2,
    title: "New lesson added to your path",
    detail: "Dijkstra's Algorithm is now available.",
    time: "6h",
    unread: true,
  },
];

const EARLIER: Item[] = [
  {
    icon: Trophy,
    title: "You dropped to #9 in Teal League",
    detail: "Climb the ranks and earn more XP!",
    time: "Yesterday",
  },
  {
    icon: Reply,
    title: "Ananya replied to your solution",
    detail: "Check out Ananya's feedback on Two Sum.",
    time: "Yesterday",
  },
  {
    icon: BarChart3,
    title: "Weekly recap is ready",
    detail: "You solved 18 problems and earned 1,340 XP.",
    time: "Jun 12",
  },
  {
    icon: Star,
    title: "Badge unlocked: Problem Solver",
    detail: "Solved 50 problems. Keep it up!",
    time: "Jun 11",
  },
];

function Row({ item }: { item: Item }) {
  const Icon = item.icon;
  return (
    <div
      className={`flex items-center gap-3 border-b border-hairline px-5 py-3.5 last:border-0 ${
        item.unread ? "bg-primary-tint/35" : "bg-white"
      }`}
    >
      <span className="flex w-2 shrink-0 justify-center">
        {item.unread && <span className="h-2 w-2 rounded-full bg-primary" />}
      </span>
      <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-hairline bg-primary-tint/70">
        <Icon className="h-[19px] w-[19px] text-primary" strokeWidth={1.7} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[14.5px] font-medium text-foreground">{item.title}</div>
        <p className="mt-0.5 truncate font-mono text-[12.5px] text-muted-foreground">
          {item.detail}
        </p>
      </div>
      <span className="shrink-0 font-mono text-[12.5px] text-muted-foreground">{item.time}</span>
    </div>
  );
}

function Toggle({ on }: { on: boolean }) {
  return (
    <span
      className={`flex h-6 w-11 shrink-0 items-center rounded-full px-0.5 ${
        on ? "bg-primary" : "bg-[#dde4e1]"
      }`}
    >
      <span className={`h-5 w-5 rounded-full bg-white ${on ? "ml-auto" : ""}`} />
    </span>
  );
}

const PREFS: { icon: LucideIcon; name: string; desc: string; email: boolean; push: boolean }[] = [
  {
    icon: Flame,
    name: "Streak reminders",
    desc: "Daily nudges to keep your streak.",
    email: true,
    push: true,
  },
  {
    icon: ShieldCheck,
    name: "Achievements",
    desc: "Badges, milestones, and rewards.",
    email: true,
    push: true,
  },
  {
    icon: Share2,
    name: "Path updates",
    desc: "New lessons and path changes.",
    email: true,
    push: false,
  },
  {
    icon: Trophy,
    name: "Leaderboard",
    desc: "Rank changes and league updates.",
    email: false,
    push: true,
  },
  {
    icon: BarChart3,
    name: "Weekly recap",
    desc: "Your weekly learning summary.",
    email: true,
    push: false,
  },
];

function Notifications() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppSidebar active="Notifications" collapsible />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppWorkspaceBar crumbs={["Notifications"]} search />

        <main className="flex min-h-0 flex-1 gap-5 overflow-hidden px-8 py-5">
          {/* Inbox */}
          <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-hairline bg-white">
            <div className="flex shrink-0 items-center gap-3 px-5 pt-5">
              <h1 className="text-[24px] font-semibold leading-none tracking-tight text-foreground">
                Notifications
              </h1>
              <span className="rounded-md bg-primary-tint px-2.5 py-1 font-mono text-[12px] text-primary">
                5 unread
              </span>
              <button className="ml-auto font-mono text-[13px] text-primary hover:underline">
                Mark all read
              </button>
            </div>

            <div className="shrink-0 px-5 pt-4">
              <div className="inline-flex overflow-hidden rounded-xl border border-hairline">
                {["All", "Unread", "Mentions"].map((t, i) => (
                  <button
                    key={t}
                    className={`h-10 px-7 font-mono text-[13px] transition-colors ${
                      i > 0 ? "border-l border-hairline" : ""
                    } ${
                      i === 0
                        ? "bg-primary text-primary-foreground"
                        : "bg-white text-foreground hover:bg-secondary"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 min-h-0 flex-1 overflow-hidden">
              <div className="border-b border-hairline px-5 py-2 font-mono text-[12px] text-muted-foreground">
                Today
              </div>
              {TODAY.map((it) => (
                <Row key={it.title} item={it} />
              ))}
              <div className="border-b border-hairline bg-white px-5 py-2 font-mono text-[12px] text-muted-foreground">
                Earlier
              </div>
              {EARLIER.map((it) => (
                <Row key={it.title} item={it} />
              ))}
              <div className="py-3.5 text-center font-mono text-[13px] text-muted-foreground">
                That's all caught up!
              </div>
            </div>
          </section>

          {/* Preferences */}
          <aside className="flex w-[340px] shrink-0 flex-col rounded-2xl border border-hairline bg-white px-5 py-5">
            <h2 className="text-[22px] font-semibold leading-none tracking-tight text-foreground">
              Preferences
            </h2>
            <p className="mt-2 font-mono text-[12.5px] text-muted-foreground">
              How you're notified
            </p>

            <div className="mt-3 flex items-center justify-end gap-4 pr-1">
              <span className="w-11 text-center font-mono text-[12px] text-muted-foreground">
                Email
              </span>
              <span className="w-11 text-center font-mono text-[12px] text-muted-foreground">
                Push
              </span>
            </div>

            <div className="mt-2 overflow-hidden rounded-xl border border-hairline">
              {PREFS.map(({ icon: Icon, name, desc, email, push }) => (
                <div
                  key={name}
                  className="flex items-center gap-3 border-b border-hairline px-3.5 py-3 last:border-0"
                >
                  <Icon className="h-[18px] w-[18px] shrink-0 text-primary" strokeWidth={1.7} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-medium text-foreground">{name}</div>
                    <p className="mt-0.5 truncate font-mono text-[11.5px] text-muted-foreground">
                      {desc}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    <Toggle on={email} />
                    <Toggle on={push} />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3.5 flex items-center gap-3 rounded-xl border border-hairline px-3.5 py-3">
              <Clock className="h-[18px] w-[18px] shrink-0 text-primary" strokeWidth={1.7} />
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium text-foreground">Quiet hours</div>
                <p className="mt-0.5 truncate font-mono text-[11.5px] text-muted-foreground">
                  Pause notifications during this time.
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-hairline bg-white px-2.5 py-1.5 font-mono text-[12px] text-foreground">
                22:00 – 08:00
                <Pencil className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.8} />
              </span>
            </div>

            <button className="mt-auto h-12 w-full rounded-xl bg-primary font-sans text-[14.5px] font-medium text-primary-foreground hover:bg-primary-glow">
              Save preferences
            </button>
          </aside>
        </main>
      </div>
    </div>
  );
}
