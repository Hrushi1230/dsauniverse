import * as React from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Dices,
  MonitorPlay,
  NotebookPen,
  Play,
  Share2,
} from "lucide-react";
import { AppSidebar, AppWorkspaceBar } from "@/components/app-shell";
import { Button } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { ComplexityTag } from "@/components/common/ComplexityTag";
import { DifficultyBadge } from "@/components/common/DifficultyBadge";
import { EmptyState } from "@/components/common/EmptyState";
import { Tooltip } from "@/components/common/Tooltip";
import { CounterStrip } from "@/components/player/CounterStrip";
import { PlaybackBar } from "@/components/player/PlaybackBar";
import { StepScrubber } from "@/components/player/StepScrubber";
import { AuxPanels } from "@/components/viz/AuxPanels";
import { FrameView } from "@/components/viz/FrameView";
import { CATEGORY_META, getAlgorithm } from "@/data/algorithms";
import type { Algorithm } from "@/data/types";
import { getModule } from "@/engine/registry";
import type { AlgorithmModule, InputField } from "@/engine/types";
import { useAutoplay } from "@/hooks/useAutoplay";
import { usePlayerKeys } from "@/hooks/usePlayerKeys";
import { cn } from "@/lib/utils";
import { usePlayerStore, useCurrentStep } from "@/stores/playerStore";
import { usePrefsStore, type CodeLanguage } from "@/stores/prefsStore";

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
  const [bookmarked, setBookmarked] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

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
          <a
            href={`/lessons/${algo.slug}`}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2"
          >
            <NotebookPen size={16} strokeWidth={1.5} aria-hidden />
            Start lesson
          </a>
          <a
            href={`/practice/${algo.slug}`}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-hairline bg-card px-4 text-sm font-medium text-ink transition-colors hover:bg-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2"
          >
            <MonitorPlay size={16} strokeWidth={1.5} aria-hidden />
            Practice
          </a>
          <Tooltip content={bookmarked ? "Remove bookmark" : "Bookmark"}>
            <button
              type="button"
              aria-pressed={bookmarked}
              aria-label={bookmarked ? "Remove bookmark" : "Bookmark this algorithm"}
              onClick={() => setBookmarked((b) => !b)}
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

/* ---------------- code tab ---------------- */

const LANGS: { id: CodeLanguage; label: string }[] = [
  { id: "js", label: "JS" },
  { id: "ts", label: "TS" },
  { id: "py", label: "PY" },
];

function CodePane(): React.ReactElement | null {
  const run = usePlayerStore((s) => s.run);
  const index = usePlayerStore((s) => s.index);
  const language = usePrefsStore((s) => s.language);
  const setLanguage = usePrefsStore((s) => s.setLanguage);
  const reducedMotion = usePrefsStore((s) => s.reducedMotion);
  const activeRef = React.useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = React.useState(false);

  const codeLine = run?.steps[index]?.codeLine ?? null;
  const lines = React.useMemo(() => run?.codeByLang[language] ?? [], [run, language]);

  React.useEffect(() => {
    const el = activeRef.current;
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: reducedMotion ? "auto" : "smooth" });
  }, [codeLine, language, reducedMotion]);

  if (!run) return null;

  const onCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-2.5">
        <div className="inline-flex rounded-lg border border-hairline bg-paper p-0.5">
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={language === l.id}
              onClick={() => setLanguage(l.id)}
              className={cn(
                "rounded-md px-2.5 py-1 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                language === l.id ? "bg-primary text-primary-foreground" : "text-slate hover:text-ink",
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
        <Button variant="ghost" size="sm" leadingIcon={copied ? Check : Copy} onClick={() => void onCopy()}>
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>

      <div className="max-h-[52vh] overflow-y-auto px-2 py-3">
        {lines.map((line, i) => {
          const lineNo = i + 1;
          const isActive = codeLine === lineNo;
          return (
            <div
              key={lineNo}
              ref={isActive ? activeRef : undefined}
              aria-current={isActive ? "step" : undefined}
              className={cn(
                "flex items-start gap-3 rounded-md px-2 py-0.5 font-mono text-[12.5px] leading-6",
                isActive && "bg-tint",
              )}
            >
              <span
                aria-hidden
                className={cn("w-0.5 shrink-0 self-stretch rounded-full", isActive ? "bg-primary" : "bg-transparent")}
              />
              <span className="w-6 shrink-0 select-none text-right text-slate">{lineNo}</span>
              <code className="whitespace-pre text-ink">{line === "" ? " " : line}</code>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- explain tab ---------------- */

function ExplainPane(): React.ReactElement {
  const run = usePlayerStore((s) => s.run);
  const index = usePlayerStore((s) => s.index);
  const step = useCurrentStep();

  if (!run || !step) {
    return <p className="p-4 t-body text-slate">Run the algorithm to see the explanation.</p>;
  }

  const previous = [index - 2, index - 1]
    .filter((i) => i >= 0)
    .map((i) => run.steps[i])
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  return (
    <div className="space-y-3 p-4">
      {previous.length > 0 && (
        <ol className="space-y-1">
          {previous.map((s) => (
            <li key={s.i} className="t-small text-slate/80">
              {s.narration}
            </li>
          ))}
        </ol>
      )}
      <p className="t-h3 text-ink">{step.narration}</p>
      {step.detail && <p className="t-body text-slate">{step.detail}</p>}
      <p className="font-mono text-xs text-slate">
        phase {step.phase} · line {step.codeLine}
      </p>
    </div>
  );
}

/* ---------------- input tab ---------------- */

function randomValue(field: InputField): string {
  switch (field.kind) {
    case "numbers": {
      const count = 8;
      return Array.from({ length: count }, () => 1 + Math.floor(Math.random() * 98)).join(", ");
    }
    case "number": {
      const span = field.max - field.min;
      return String(field.min + Math.floor(Math.random() * (span + 1)));
    }
    case "select": {
      const pick = field.options[Math.floor(Math.random() * field.options.length)];
      return String(pick ?? field.default);
    }
    case "text":
      return String(field.default);
    case "graph":
    case "grid":
    default:
      return String(field.default);
  }
}

function InputPane({ module: mod, slug }: { module: AlgorithmModule; slug: string }): React.ReactElement {
  const rawInputs = usePlayerStore((s) => s.rawInputs);
  const error = usePlayerStore((s) => s.error);
  const load = usePlayerStore((s) => s.load);
  const [draft, setDraft] = React.useState<Record<string, string>>(rawInputs);

  React.useEffect(() => {
    setDraft(rawInputs);
  }, [rawInputs]);

  const setField = (name: string, value: string): void =>
    setDraft((d) => ({ ...d, [name]: value }));

  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-wrap gap-2">
        {mod.presets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setDraft(preset.values);
              load(slug, preset.values);
            }}
            className="rounded-full border border-hairline bg-card px-3 py-1 font-mono text-xs text-ink transition-colors hover:bg-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {mod.inputs.map((field) => {
          const id = `field-${field.name}`;
          const value = draft[field.name] ?? String(field.default);
          return (
            <div key={field.name} className="space-y-1.5">
              <label htmlFor={id} className="t-mono-label block">
                {field.label}
              </label>
              {field.kind === "select" ? (
                <select
                  id={id}
                  value={value}
                  onChange={(e) => setField(field.name, e.target.value)}
                  className="h-10 w-full rounded-lg border border-hairline bg-card px-3 font-mono text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                >
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : field.kind === "number" ? (
                <input
                  id={id}
                  type="number"
                  min={field.min}
                  max={field.max}
                  value={value}
                  onChange={(e) => setField(field.name, e.target.value)}
                  className="h-10 w-full rounded-lg border border-hairline bg-card px-3 font-mono text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                />
              ) : field.kind === "graph" || field.kind === "grid" ? (
                <textarea
                  id={id}
                  rows={3}
                  value={value}
                  onChange={(e) => setField(field.name, e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-card px-3 py-2 font-mono text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                />
              ) : (
                <input
                  id={id}
                  type="text"
                  value={value}
                  onChange={(e) => setField(field.name, e.target.value)}
                  className="h-10 w-full rounded-lg border border-hairline bg-card px-3 font-mono text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                />
              )}
              {"help" in field && field.help ? (
                <p className="t-small text-slate">{field.help}</p>
              ) : null}
            </div>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-error-tint px-3 py-2 font-mono text-xs text-error">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button size="sm" leadingIcon={Play} onClick={() => load(slug, draft)}>
          Run
        </Button>
        <Button
          size="sm"
          variant="secondary"
          leadingIcon={Dices}
          onClick={() => {
            const next: Record<string, string> = {};
            for (const field of mod.inputs) next[field.name] = randomValue(field);
            setDraft(next);
            load(slug, next);
          }}
        >
          Randomize
        </Button>
      </div>
    </div>
  );
}

/* ---------------- about tab ---------------- */

function AboutPane({ algo }: { algo: Algorithm }): React.ReactElement {
  const prereqs = algo.prerequisites
    .map((slug) => getAlgorithm(slug))
    .filter((a): a is Algorithm => Boolean(a));

  return (
    <div className="space-y-5 p-4">
      <section>
        <h2 className="t-mono-label mb-1.5">Summary</h2>
        <p className="t-body text-slate">{algo.summary}</p>
      </section>
      <section>
        <h2 className="t-mono-label mb-1.5">Real-world uses</h2>
        <ul className="space-y-1">
          {algo.realWorldUses.map((use) => (
            <li key={use} className="t-small text-slate">
              · {use}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="t-mono-label mb-1.5">Common mistakes</h2>
        <ul className="space-y-1">
          {algo.commonMistakes.map((m) => (
            <li key={m} className="t-small text-slate">
              · {m}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="t-mono-label mb-1.5">Prerequisites</h2>
        {prereqs.length === 0 ? (
          <p className="t-small text-slate">None — you can start here.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {prereqs.map((p) => (
              <li key={p.slug}>
                <Link
                  to="/algorithms/$slug"
                  params={{ slug: p.slug }}
                  className="inline-flex rounded-full border border-hairline bg-card px-3 py-1 font-mono text-xs text-ink hover:bg-tint"
                >
                  {p.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="t-mono-label mb-1.5">When NOT to use this</h2>
        <p className="t-small text-slate">
          Reach for something else when the worst case {algo.timeWorst} is too slow for your input size, when the
          space cost {algo.space} is unacceptable, or when the data does not satisfy the assumptions this technique
          relies on ({algo.tags.join(", ")}).
        </p>
      </section>
    </div>
  );
}

/* ---------------- tabs ---------------- */

type TabId = "code" | "explain" | "input" | "about";

const TABS: { id: TabId; label: string }[] = [
  { id: "code", label: "Code" },
  { id: "explain", label: "Explain" },
  { id: "input", label: "Input" },
  { id: "about", label: "About" },
];

function SidePanel({
  algo,
  module: mod,
  slug,
  initialTab,
}: {
  algo: Algorithm;
  module: AlgorithmModule | undefined;
  slug: string;
  initialTab: TabId;
}): React.ReactElement {
  const [tab, setTab] = React.useState<TabId>(initialTab);
  const available = TABS.filter((t) => (mod ? true : t.id === "about"));

  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-hairline bg-card">
      <div role="tablist" aria-label="Algorithm details" className="flex gap-1 border-b border-hairline px-2 py-2">
        {available.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-lg px-3 py-1.5 font-mono text-xs uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
              tab === t.id ? "bg-tint text-primary" : "text-slate hover:text-ink",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        {tab === "code" && <CodePane />}
        {tab === "explain" && <ExplainPane />}
        {tab === "input" && mod && <InputPane module={mod} slug={slug} />}
        {tab === "about" && <AboutPane algo={algo} />}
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
  const step = useCurrentStep();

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
        <AppWorkspaceBar crumbs={["Explore", CATEGORY_META[algo.category].label, algo.name]} />
        <WorkspaceHeader algo={algo} shareUrl={shareUrl} />

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 px-6 py-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* LEFT — visual */}
          <section className="flex min-w-0 flex-col gap-4" aria-label="Visualization">
            {mod ? (
              <>
                <div className="flex min-h-[420px] items-center justify-center rounded-xl border border-hairline bg-card p-6">
                  {step ? (
                    <FrameView frame={step.frame} className="max-h-[420px]" />
                  ) : (
                    <p className="t-small text-slate">Preparing the visualization…</p>
                  )}
                </div>
                {step?.aux && step.aux.length > 0 && <AuxPanels aux={step.aux} />}
                <CounterStrip />
                <StepScrubber />
                <div className="sticky bottom-4 z-10">
                  <PlaybackBar />
                </div>
              </>
            ) : (
              <div className="rounded-xl border border-hairline bg-card">
                <EmptyState
                  icon={MonitorPlay}
                  title="Visualization coming soon"
                  description={`We are still building the step-by-step player for ${algo.name}. The About tab has everything else.`}
                />
              </div>
            )}
          </section>

          {/* RIGHT — tabs */}
          <SidePanel algo={algo} module={mod} slug={slug} initialTab={mod ? "code" : "about"} />
        </div>
      </main>
    </div>
  );
}

export default AlgorithmWorkspace;
