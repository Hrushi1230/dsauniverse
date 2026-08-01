import * as React from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Check,
  Lock,
  Target,
  Trophy,
  BookOpen,
  Code2,
  CalendarCheck,
  Star,
  Play,
  ArrowRight,
} from "lucide-react";
import { SiteNav, SiteFooter } from "@/components/site-chrome";
import { algorithms, getAlgorithm } from "@/data/algorithms";
import { paths } from "@/data/paths";
import type { Category } from "@/data/types";
import { useHydrated } from "@/hooks/useHydrated";
import { baselineProgress, useProgressStore, type ProgressData } from "@/stores/progressStore";


export const Route = createFileRoute("/paths")({
  component: PathsPage,
  head: () => ({
    meta: [
      { title: "Guided Paths — Algora" },
      {
        name: "description",
        content:
          "Structured, gamified tracks that take you from confused to confident — learn a concept, visualize it, then lock it in.",
      },
      { property: "og:title", content: "Guided Paths — Algora" },
      {
        property: "og:description",
        content:
          "A clear route from confused to confident. Structured tracks with mastery unlocks and spaced repetition.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
});

function Pill({ children, tone = "teal" }: { children: React.ReactNode; tone?: "teal" | "slate" | "amber" }) {
  const styles =
    tone === "teal"
      ? "border-primary/30 text-primary bg-primary/5"
      : tone === "amber"
      ? "border-amber-500/40 text-amber-700 bg-amber-50"
      : "border-hairline text-muted-foreground bg-card";
  return (
    <span className={`inline-flex items-center rounded-md border px-2.5 py-1 font-mono text-[11px] tracking-wider ${styles}`}>
      {children}
    </span>
  );
}

function Hero({ onChoose }: { onChoose: () => void }) {
  const navigate = useNavigate();
  return (
    <section className="mx-auto max-w-[1280px] px-8 pt-16 pb-10 text-center">
      <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/5 px-3 py-1 font-mono text-[11px] tracking-wider text-primary">
        <span className="text-primary">◆</span> GUIDED PATHS
      </div>
      <h1 className="mx-auto max-w-[900px] font-sans text-[64px] font-medium leading-[1.05] tracking-[-0.02em] text-foreground">
        A clear route from<br />confused to confident<span className="ml-1 inline-block h-3 w-3 translate-y-[-2px] bg-primary" />
      </h1>
      <p className="mx-auto mt-6 max-w-[600px] font-sans text-[17px] leading-[1.6] text-muted-foreground">
        Structured, gamified tracks that take you step by step — learn a concept, visualize it, then lock it in.
      </p>
      <div className="mt-8 flex items-center justify-center gap-3">
        <button
          onClick={onChoose}
          className="rounded-md bg-primary px-5 py-3 font-sans text-[15px] font-medium text-primary-foreground hover:bg-primary-glow transition-colors"
        >
          Choose your path
        </button>
        <button
          onClick={() => navigate({ to: "/explore" })}
          className="rounded-md border border-hairline bg-card px-5 py-3 font-sans text-[15px] font-medium text-foreground hover:bg-secondary transition-colors"
        >
          Browse all lessons
        </button>
      </div>
    </section>

  );
}

type PathCard = {
  slug: string;
  level: string;
  title: string;
  desc: string;
  progress: number;
  lessons: number;
  hours: number;
  bullets: string[];
  steps: { done: boolean; current?: boolean }[];
  active: boolean;
  popular: boolean;
  nextSlug: string | null;
  icon: React.ReactNode;
};


const PATH_META: Record<string, { level: string; popular?: boolean; icon: React.ReactNode }> = {
  "interview-prep": { level: "INTERMEDIATE", icon: <Target size={22} /> },
  "data-structures": {
    level: "BEGINNER",
    popular: true,
    icon: (
      <svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden>
        <rect x="12" y="4" width="8" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
        <rect x="3" y="20" width="8" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
        <rect x="12" y="20" width="8" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
        <rect x="21" y="20" width="8" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M16 10v4M7 20v-2h18v2M16 14v6" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  "competitive-programming": { level: "ADVANCED", icon: <Trophy size={22} /> },
};


function buildPathCards(progress: ProgressData, activeSlug: string | null): PathCard[] {
  const pctOf = (slug: string) => progress.algorithms[slug]?.masteryPct ?? 0;

  return paths.map((path) => {
    const allSlugs = path.modules.flatMap((m) => m.itemSlugs);
    const unique = Array.from(new Set(allSlugs));
    const totalPct = unique.reduce((sum, s) => sum + pctOf(s), 0);
    const pct = unique.length === 0 ? 0 : Math.round(totalPct / unique.length);
    const minutes = unique.reduce((sum, s) => sum + (getAlgorithm(s)?.estMinutes ?? 20), 0);

    const moduleDone = path.modules.map(
      (m) => m.itemSlugs.length > 0 && m.itemSlugs.every((s) => pctOf(s) >= 80),
    );
    const currentIndex = moduleDone.findIndex((d) => !d);
    const nextSlug =
      currentIndex === -1
        ? null
        : (path.modules[currentIndex]!.itemSlugs.find((s) => pctOf(s) < 80) ??
          path.modules[currentIndex]!.itemSlugs[0] ??
          null);

    return {
      slug: path.slug,
      level: PATH_META[path.slug]?.level ?? "INTERMEDIATE",
      title: path.title,
      desc: path.subtitle,
      progress: pct,
      lessons: allSlugs.length,
      hours: Math.max(1, Math.round(minutes / 60)),
      bullets: path.outcomes.slice(0, 3),
      steps: moduleDone.map((done, i) => ({ done, current: i === currentIndex })),
      active: activeSlug === path.slug,
      popular: PATH_META[path.slug]?.popular ?? false,

      nextSlug,
      icon: PATH_META[path.slug]?.icon ?? <Target size={22} />,
    };
  });
}

function PathTile({ card, onStart }: { card: PathCard; onStart: (card: PathCard) => void }) {
  const started = card.progress > 0;
  const featured = card.popular;
  return (
    <div
      className={`relative rounded-2xl border bg-card p-6 ${featured ? "-mt-2 pb-8" : ""} ${
        card.active || featured
          ? "border-primary/40 shadow-[0_8px_30px_-14px_rgba(14,156,134,0.35)]"
          : "border-hairline"
      }`}
    >
      {featured && (
        <div className="absolute -top-[26px] right-5 rounded-t-lg border border-b-0 border-primary/40 bg-primary px-3 py-1 font-sans text-[12.5px] font-medium text-primary-foreground">
          Most popular
        </div>
      )}
      {card.active && (
        <div
          className={`absolute -top-3 rounded-md bg-primary px-2.5 py-1 font-mono text-[11px] tracking-wider text-primary-foreground ${
            featured ? "left-6" : "right-6"
          }`}
        >
          Your path
        </div>
      )}

      <div className="flex items-start justify-between">
        <Pill>{card.level}</Pill>
        <div className="text-primary">{card.icon}</div>
      </div>
      <h3 className="mt-5 font-sans text-[22px] font-medium leading-tight tracking-[-0.01em] text-foreground">
        {card.title}
      </h3>
      <p className="mt-2 line-clamp-3 font-sans text-[13.5px] leading-[1.55] text-muted-foreground">{card.desc}</p>

      <div className="mt-6 flex items-center gap-3">
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
          <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${card.progress}%` }} />
        </div>
        <span className="font-mono text-[12px] text-foreground">{card.progress}%</span>
      </div>

      <div className="mt-4 flex items-center gap-3 font-mono text-[12px] text-muted-foreground">
        <span className="text-foreground">{card.lessons} lessons</span>
        <span className="text-primary">•</span>
        <span className="text-foreground">{card.hours} hrs</span>
      </div>

      <ul className="mt-5 space-y-2.5">
        {card.bullets.map((b) => (
          <li key={b} className="flex items-start gap-2.5 font-sans text-[13.5px] leading-snug text-foreground">
            <span className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Check size={11} strokeWidth={3} />
            </span>
            {b}
          </li>
        ))}
      </ul>

      <div className="mt-6 flex items-center gap-1.5">
        {card.steps.map((s, i) => (
          <div key={i} className="flex flex-1 items-center">
            <span
              className={`inline-flex size-5 items-center justify-center rounded-full border-2 ${
                s.done
                  ? "border-primary bg-primary text-primary-foreground"
                  : s.current
                  ? "border-primary bg-card text-primary"
                  : "border-hairline bg-card text-muted-foreground"
              }`}
            >
              {s.done && <Check size={10} strokeWidth={3} />}
            </span>
            {i < card.steps.length - 1 && (
              <span className={`h-[2px] flex-1 ${s.done ? "bg-primary" : "bg-hairline"}`} />
            )}
          </div>
        ))}
      </div>

      <button
        onClick={() => onStart(card)}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-md border border-hairline bg-card px-4 py-3 font-sans text-[14px] font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
      >
        {card.progress >= 100 ? "Review path" : started ? "Continue path" : "Start path"}{" "}
        {started && card.progress < 100 ? <Play size={14} /> : <ArrowRight size={15} />}
      </button>
    </div>
  );
}

function PathsGrid({ cards, onStart }: { cards: PathCard[]; onStart: (card: PathCard) => void }) {
  return (
    <section id="paths-grid" className="mx-auto max-w-[1280px] px-8 pt-4">
      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-3">
        {cards.map((c) => (
          <PathTile key={c.slug} card={c} onStart={onStart} />
        ))}
      </div>
    </section>
  );
}

function MasteryNode({
  state,
  label,
  size = 40,
  onClick,
}: {
  state: "done" | "current" | "locked";
  label: string;
  size?: number;
  onClick?: () => void;
}) {
  const circle = (
    <span
      className={`inline-flex items-center justify-center rounded-full border-2 ${
        state === "done"
          ? "border-primary bg-primary text-primary-foreground"
          : state === "current"
          ? "border-primary bg-card text-primary"
          : "border-hairline bg-secondary text-muted-foreground"
      }`}
      style={{ width: size, height: size }}
    >
      {state === "done" && <Check size={size * 0.45} strokeWidth={3} />}
      {state === "locked" && <Lock size={size * 0.4} />}
    </span>
  );

  return (
    <div className="flex flex-col items-center">
      {onClick ? (
        <button
          onClick={onClick}
          aria-label={`${label} — ${state}`}
          className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {circle}
        </button>
      ) : (
        circle
      )}
      <div className="mt-2 max-w-[84px] text-center font-sans text-[12px] leading-tight text-foreground">{label}</div>
    </div>
  );
}

const MAP_COLUMNS: { label: string; categories: Category[]; picks: string[] }[] = [
  { label: "Arrays", categories: ["arrays"], picks: ["two-pointers", "sliding-window"] },
  { label: "Sorting", categories: ["sorting"], picks: ["bubble-sort", "quicksort"] },
  { label: "Graphs", categories: ["graphs"], picks: ["bfs", "dfs"] },
  { label: "Trees & Heaps", categories: ["trees", "heaps"], picks: ["bst-insert", "heap-insert"] },
  { label: "Hashing & Search", categories: ["hashing", "searching"], picks: ["hash-table-chaining", "binary-search"] },
];

const MAP_GRANDCHILD: Record<string, string> = { Graphs: "dijkstra", "Trees & Heaps": "heap-sort" };

function nodeStateFor(pct: number): "done" | "current" | "locked" {
  if (pct >= 80) return "done";
  if (pct > 0) return "current";
  return "locked";
}

function MasteryMapSection({ progress }: { progress: ProgressData }) {
  const navigate = useNavigate();
  const pctOf = (slug: string) => progress.algorithms[slug]?.masteryPct ?? 0;

  const columns = MAP_COLUMNS.map((col) => {
    const inCol = algorithms.filter((a) => col.categories.includes(a.category));
    const avg =
      inCol.length === 0 ? 0 : Math.round(inCol.reduce((s, a) => s + pctOf(a.slug), 0) / inCol.length);
    const grandSlug = MAP_GRANDCHILD[col.label];
    return {
      label: col.label,
      state: nodeStateFor(avg),
      avg,
      children: col.picks.map((slug) => ({
        slug,
        label: getAlgorithm(slug)?.name ?? slug,
        state: nodeStateFor(pctOf(slug)),
      })),
      grandchild: grandSlug
        ? { slug: grandSlug, label: getAlgorithm(grandSlug)?.name ?? grandSlug, state: nodeStateFor(pctOf(grandSlug)) }
        : undefined,
    };
  });

  const go = (slug: string) => navigate({ to: "/algorithms/$slug", params: { slug } });

  return (
    <section className="mx-auto mt-8 max-w-[1280px] px-8">
      <div className="rounded-2xl border border-hairline bg-card p-8">
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h3 className="font-sans text-[22px] font-medium tracking-[-0.01em] text-foreground">
              Unlock nodes as you master concepts.
            </h3>
            <p className="mt-1 font-sans text-[14px] text-muted-foreground">
              Your map grows as you learn — no fake progress, only earned mastery.
            </p>
          </div>
          <div className="flex items-center gap-5 font-sans text-[13px] text-foreground">
            <span className="flex items-center gap-2">
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check size={11} strokeWidth={3} />
              </span>
              Mastered
            </span>
            <span className="flex items-center gap-2">
              <span className="inline-block size-5 rounded-full border-2 border-primary bg-card" />
              In progress
            </span>
            <span className="flex items-center gap-2">
              <span className="inline-flex size-5 items-center justify-center rounded-full border-2 border-hairline bg-secondary text-muted-foreground">
                <Lock size={10} />
              </span>
              Locked
            </span>
          </div>
        </div>

        <div className="relative">
          {/* horizontal connector line */}
          <div className="absolute left-[8%] right-[8%] top-[20px] h-[2px] bg-hairline" />
          <div className="relative grid grid-cols-5 gap-4">
            {columns.map((col) => (
              <div key={col.label} className="flex flex-col items-center">
                <MasteryNode state={col.state} label={`${col.label} · ${col.avg}%`} />
                <div className="h-6 w-[2px] bg-hairline" />
                <div className="flex w-full items-start justify-around gap-3">
                  {col.children.map((c) => (
                    <MasteryNode
                      key={c.slug}
                      state={c.state}
                      label={c.label}
                      size={32}
                      onClick={() => go(c.slug)}
                    />
                  ))}
                </div>
                {col.grandchild && (
                  <>
                    <div className="h-6 w-[2px] bg-hairline" />
                    <MasteryNode
                      state={col.grandchild.state}
                      label={col.grandchild.label}
                      size={32}
                      onClick={() => go(col.grandchild!.slug)}
                    />
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}


function HowItWorks() {
  const items = [
    {
      n: "01",
      icon: <BookOpen size={22} />,
      title: "Learn a concept",
      desc: "Short, focused lessons break down complex ideas into simple building blocks.",
    },
    {
      n: "02",
      icon: <Code2 size={22} />,
      title: "Visualize + practice",
      desc: "See algorithms come to life and solve curated problems with instant feedback.",
    },
    {
      n: "03",
      icon: <CalendarCheck size={22} />,
      title: "Review with spaced repetition",
      desc: "Smart reviews at the right time help you remember and retain longer.",
    },
  ];
  return (
    <section className="mx-auto mt-20 max-w-[1280px] px-8">
      <h2 className="text-center font-sans text-[30px] font-medium tracking-[-0.01em] text-foreground">
        How a path works
      </h2>
      <div className="mt-10 grid grid-cols-3 gap-0">
        {items.map((it, i) => (
          <div
            key={it.n}
            className={`px-8 ${i > 0 ? "border-l border-hairline" : ""}`}
          >
            <div className="flex items-center gap-4">
              <div className="font-sans text-[42px] font-light leading-none text-foreground">{it.n}</div>
              <div className="text-primary">{it.icon}</div>
            </div>
            <h3 className="mt-5 font-sans text-[18px] font-medium text-foreground">{it.title}</h3>
            <p className="mt-2 font-sans text-[14px] leading-[1.6] text-muted-foreground">{it.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Testimonials() {
  const items = [
    {
      quote:
        "\u201CAlgora's visualizer changed the way I understand algorithms. I finally see what's happening step by step.\u201D",
      author: "— CS student, Georgia Tech",
    },
    {
      quote:
        "\u201CThe paths are perfectly structured. I went from arrays to graphs without feeling lost.\u201D",
      author: "— Bootcamp grad",
    },
    {
      quote:
        "\u201CSpaced repetition actually works. I retain more and stress less before contests.\u201D",
      author: "— Sophomore, UT Austin",
    },
  ];
  return (
    <section className="mx-auto mt-16 max-w-[1280px] px-8">
      <div className="grid grid-cols-3 gap-6">
        {items.map((t) => (
          <div key={t.author} className="rounded-2xl border border-hairline bg-card p-6">
            <div className="flex items-center gap-1 text-primary">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} size={16} fill="currentColor" strokeWidth={0} />
              ))}
            </div>
            <p className="mt-3 font-sans text-[15px] leading-[1.6] text-foreground">{t.quote}</p>
            <p className="mt-4 font-mono text-[12px] text-muted-foreground">{t.author}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function BrowserMockIcon() {
  return (
    <svg width="120" height="88" viewBox="0 0 120 88" fill="none" aria-hidden>
      <rect x="1" y="1" width="118" height="86" rx="8" fill="var(--card)" stroke="var(--primary)" strokeWidth="1.3" />
      <line x1="1" y1="18" x2="119" y2="18" stroke="var(--primary)" strokeWidth="1.1" />
      <circle cx="9" cy="9.5" r="1.6" fill="var(--primary)" />
      <circle cx="15" cy="9.5" r="1.6" fill="var(--primary)" />
      <circle cx="21" cy="9.5" r="1.6" fill="var(--primary)" />
      <path d="M18 68 Q40 40 60 55 T100 34" stroke="var(--primary)" strokeWidth="1.4" strokeDasharray="3 3" fill="none" />
      <circle cx="18" cy="68" r="3" fill="var(--primary)" />
      <path d="M98 30 v10 M98 30 h10 l-3 3 3 3 h-10" stroke="var(--primary)" strokeWidth="1.4" fill="none" />
      <polygon points="42,38 42,54 56,46" fill="var(--primary)" />
    </svg>
  );
}

function FlagPathIcon() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none" aria-hidden>
      <circle cx="60" cy="60" r="46" stroke="var(--primary)" strokeWidth="1.4" strokeDasharray="3 4" />
      <path d="M60 40 v40" stroke="var(--primary)" strokeWidth="1.6" />
      <path d="M60 40 h20 l-4 6 4 6 h-20" stroke="var(--primary)" strokeWidth="1.6" fill="none" />
      <circle cx="60" cy="82" r="2.5" fill="var(--primary)" />
    </svg>
  );
}

function CtaBand({ onChoose }: { onChoose: () => void }) {
  return (
    <section className="mx-auto mt-16 max-w-[1280px] px-8">
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-8 rounded-2xl border border-primary/25 bg-primary/5 px-10 py-10">
        <BrowserMockIcon />
        <div className="text-center">
          <h3 className="font-sans text-[28px] font-medium tracking-[-0.01em] text-foreground">
            Start your first path — free
          </h3>
          <div className="mt-5 flex justify-center">
            <button
              onClick={onChoose}
              className="rounded-md bg-primary px-5 py-3 font-sans text-[15px] font-medium text-primary-foreground hover:bg-primary-glow transition-colors"
            >
              Choose your path
            </button>

          </div>
          <p className="mt-4 font-mono text-[12px] text-muted-foreground">
            No credit card. Reduced-motion friendly.
          </p>
        </div>
        <FlagPathIcon />
      </div>
    </section>
  );
}

function PathsPage() {
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const live = useProgressStore((s) => s);
  const setActivePath = useProgressStore((s) => s.setActivePath);
  const progress: ProgressData = hydrated ? live : baselineProgress;

  const cards = React.useMemo(
    () => buildPathCards(progress, progress.activePathSlug),
    [progress],
  );

  const scrollToGrid = () => {
    document
      .getElementById("paths-grid")
      ?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  };

  const onStart = (card: PathCard) => {
    setActivePath(card.slug);
    if (card.nextSlug) {
      navigate({ to: "/algorithms/$slug", params: { slug: card.nextSlug } });
    } else {
      navigate({ to: "/review" });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteNav active="Paths" />
      <Hero onChoose={scrollToGrid} />
      <PathsGrid cards={cards} onStart={onStart} />
      <MasteryMapSection progress={progress} />
      <HowItWorks />
      <Testimonials />
      <CtaBand onChoose={scrollToGrid} />
      <SiteFooter />
    </div>
  );

}
