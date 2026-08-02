import * as React from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bookmark, BookmarkCheck, Check, MonitorPlay, NotebookPen, Share2 } from "lucide-react";
import { toast } from "sonner";
import { AppSidebar } from "@/components/app-shell";
import { SidePanel, VisualStage } from "@/components/player/WorkspacePanels";
import { Button } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { ComplexityTag } from "@/components/common/ComplexityTag";
import { DifficultyBadge } from "@/components/common/DifficultyBadge";
import { EmptyState } from "@/components/common/EmptyState";
import { Tooltip } from "@/components/common/Tooltip";
import { CATEGORY_META, getAlgorithm } from "@/data/algorithms";
import { lessons } from "@/data/lessons";
import type { Algorithm } from "@/data/types";
import { getModule } from "@/engine/registry";
import { useAutoplay } from "@/hooks/useAutoplay";
import { useHydrated } from "@/hooks/useHydrated";
import { usePlayerKeys } from "@/hooks/usePlayerKeys";
import { useSession } from "@/hooks/useSession";
import { cn } from "@/lib/utils";
import { usePlayerStore } from "@/stores/playerStore";
import { useProgressStore } from "@/stores/progressStore";


export interface AlgorithmSearch {
  input?: string;
  step?: number;
}

export const Route = createFileRoute("/algorithms/$slug")({
  validateSearch: (search: Record<string, unknown>): AlgorithmSearch => {
    const input = typeof search.input === "string" && search.input.length > 0 ? search.input : undefined;
    const rawStep = search.step;
    const stepNumber =
      typeof rawStep === "number"
        ? rawStep
        : typeof rawStep === "string" && rawStep.trim() !== ""
          ? Number(rawStep)
          : Number.NaN;
    const step = Number.isFinite(stepNumber) && stepNumber >= 0 ? Math.floor(stepNumber) : undefined;
    return { ...(input ? { input } : {}), ...(step !== undefined ? { step } : {}) };
  },
  component: AlgorithmWorkspace,
  head: ({ params }) => {
    const algo = getAlgorithm(params.slug);
    const name = algo?.name ?? "Algorithm";
    const title = `${name} visualizer — Algora`;
    const description =
      algo?.summary.slice(0, 155) ??
      "Step through an algorithm with synchronized visualization, code, and plain-English narration.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
});

/* ---------------- base64 helpers (SSR-safe) ---------------- */

function encodeInputs(raw: Record<string, string>): string {
  const json = JSON.stringify(raw);
  if (typeof globalThis.btoa === "function") return globalThis.btoa(json);
  return Buffer.from(json, "utf-8").toString("base64");
}

function decodeInputs(value: string): Record<string, string> | null {
  try {
    const json =
      typeof globalThis.atob === "function"
        ? globalThis.atob(value)
        : Buffer.from(value, "base64").toString("utf-8");
    const parsed: unknown = JSON.parse(json);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) out[k] = String(v);
    return out;
  } catch {
    return null;
  }
}

/* ---------------- header ---------------- */

function Breadcrumb({ algo }: { algo: Algorithm }): React.ReactElement {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 t-small text-slate">
      <Link to="/explore" className="rounded hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30">
        Explore
      </Link>
      <span aria-hidden>/</span>
      <span>{CATEGORY_META[algo.category].label}</span>
      <span aria-hidden>/</span>
      <span className="font-medium text-ink">{algo.name}</span>
    </nav>
  );
}

function WorkspaceHeader({
  algo,
  shareUrl,
}: {
  algo: Algorithm;
  shareUrl: () => string;
}): React.ReactElement {
  const hydrated = useHydrated();
  const [copied, setCopied] = React.useState(false);

  const isBookmarked = useProgressStore((s) => s.bookmarks.includes(algo.slug));
  const toggleBookmark = useProgressStore((s) => s.toggleBookmark);
  const bookmarked = hydrated && isBookmarked;

  const lesson = React.useMemo(
    () => lessons.find((l) => l.algorithmSlug === algo.slug) ?? null,
    [algo.slug],
  );
  const lessonCompleted = useProgressStore((s) =>
    lesson ? Boolean(s.lessons[lesson.slug]?.completedAt) : false,
  );
  const lessonDone = hydrated && lessonCompleted;
  const completeLesson = useProgressStore((s) => s.completeLesson);
  const awardXp = useProgressStore((s) => s.awardXp);
  const touchStreak = useProgressStore((s) => s.touchStreak);

  const onCompleteLesson = (): void => {
    if (!lesson || lessonDone) return;
    completeLesson(lesson.slug, 100);
    const { leveledUp, newLevel } = awardXp(lesson.xp, `lesson:${lesson.slug}`);
    touchStreak();
    toast.success(`+${lesson.xp} XP — lesson complete`, {
      description: leveledUp ? `Level ${newLevel} unlocked. ${lesson.title}` : lesson.title,
    });
  };


  const onShare = async (): Promise<void> => {
    const url = shareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="border-b border-hairline bg-card px-6 py-5">
      <Breadcrumb algo={algo} />
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="t-h1 text-ink">{algo.name}</h1>
            <DifficultyBadge difficulty={algo.difficulty} />
            <Chip>{CATEGORY_META[algo.category].label}</Chip>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="t-mono-label">best</span>
            <ComplexityTag notation={algo.timeBest} />
            <span className="t-mono-label">avg</span>
            <ComplexityTag notation={algo.timeAvg} />
            <span className="t-mono-label">worst</span>
            <ComplexityTag notation={algo.timeWorst} />
            <span className="t-mono-label">space</span>
            <ComplexityTag notation={algo.space} />
            <span className="ml-2 font-mono text-xs text-slate">
              {algo.estMinutes} min · {algo.xp} XP
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lesson ? (
            <button
              type="button"
              onClick={onCompleteLesson}
              disabled={lessonDone}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90 disabled:cursor-default disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2"
            >
              {lessonDone ? (
                <Check size={16} strokeWidth={1.5} aria-hidden />
              ) : (
                <NotebookPen size={16} strokeWidth={1.5} aria-hidden />
              )}
              {lessonDone ? "Lesson complete" : "Complete lesson"}
            </button>
          ) : (
            <Link
              to="/explore"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2"
            >
              <NotebookPen size={16} strokeWidth={1.5} aria-hidden />
              Browse lessons
            </Link>
          )}
          <Link
            to="/practice/$slug"
            params={{ slug: "two-sum" }}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-hairline bg-card px-4 text-sm font-medium text-ink transition-colors hover:bg-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2"
          >
            <MonitorPlay size={16} strokeWidth={1.5} aria-hidden />
            Practice
          </Link>
          <Tooltip content={bookmarked ? "Remove bookmark" : "Bookmark"}>
            <button
              type="button"
              aria-pressed={bookmarked}
              aria-label={bookmarked ? "Remove bookmark" : "Bookmark this algorithm"}
              onClick={() => toggleBookmark(algo.slug)}
              className="inline-flex size-10 items-center justify-center rounded-lg border border-hairline bg-card text-ink transition-colors hover:bg-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >

              {bookmarked ? (
                <BookmarkCheck size={18} strokeWidth={1.5} className="text-primary" aria-hidden />
              ) : (
                <Bookmark size={18} strokeWidth={1.5} aria-hidden />
              )}
            </button>
          </Tooltip>
          <Tooltip content={copied ? "Link copied" : "Copy link to this step"}>
            <button
              type="button"
              aria-label="Copy a shareable link to this input and step"
              onClick={() => void onShare()}
              className="inline-flex size-10 items-center justify-center rounded-lg border border-hairline bg-card text-ink transition-colors hover:bg-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
              {copied ? (
                <Check size={18} strokeWidth={1.5} className="text-primary" aria-hidden />
              ) : (
                <Share2 size={18} strokeWidth={1.5} aria-hidden />
              )}
            </button>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}

/* ---------------- workspace ---------------- */

function AlgorithmWorkspace(): React.ReactElement {
  const { slug } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });

  usePlayerKeys();
  useAutoplay();

  const algo = getAlgorithm(slug);
  const mod = getModule(slug);

  const load = usePlayerStore((s) => s.load);
  const seek = usePlayerStore((s) => s.seek);
  const run = usePlayerStore((s) => s.run);
  const index = usePlayerStore((s) => s.index);
  const rawInputs = usePlayerStore((s) => s.rawInputs);

  /* record time, steps watched, streak and completion XP into progressStore */
  useSession({
    slug: algo ? slug : null,
    index,
    totalSteps: run?.steps.length ?? 0,
    enabled: Boolean(run),
  });


  /* mount: load from the deep link, else the module's first preset */
  const restoredRef = React.useRef(false);
  React.useEffect(() => {
    restoredRef.current = false;
  }, [slug]);

  React.useEffect(() => {
    if (!mod || restoredRef.current) return;
    const fromLink = search.input ? decodeInputs(search.input) : null;
    const preset = mod.presets[0]?.values;
    load(slug, fromLink ?? preset);
    if (search.step !== undefined) seek(search.step);
    restoredRef.current = true;
  }, [mod, slug, load, seek, search.input, search.step]);

  /* write input + step back into the URL, debounced */
  React.useEffect(() => {
    if (!run) return;
    const handle = window.setTimeout(() => {
      void navigate({
        search: { input: encodeInputs(rawInputs), step: index },
        replace: true,
      });
    }, 300);
    return () => window.clearTimeout(handle);
  }, [run, rawInputs, index, navigate]);

  const shareUrl = React.useCallback((): string => {
    if (typeof window === "undefined") return "";
    const url = new URL(window.location.href);
    url.searchParams.set("input", encodeInputs(rawInputs));
    url.searchParams.set("step", String(index));
    return url.toString();
  }, [rawInputs, index]);

  if (!algo) {
    return (
      <div className="flex min-h-screen bg-paper">
        <AppSidebar active="Explore" />
        <main className="flex flex-1 items-center justify-center">
          <EmptyState
            icon={MonitorPlay}
            title="Algorithm not found"
            description={`We do not have an algorithm called "${slug}".`}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-paper">
      <AppSidebar active="Explore" />
      <main className="flex min-w-0 flex-1 flex-col">
        <WorkspaceHeader algo={algo} shareUrl={shareUrl} />

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 px-6 py-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* LEFT — visual */}
          <section className="flex min-w-0 flex-col" aria-label="Visualization">
            <VisualStage module={mod} algoName={algo.name} />
          </section>

          {/* RIGHT — tabs */}
          <SidePanel algo={algo} module={mod} slug={slug} initialTab={mod ? "code" : "about"} />
        </div>
      </main>
    </div>
  );
}

export default AlgorithmWorkspace;
