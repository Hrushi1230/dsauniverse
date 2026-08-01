import * as React from "react";
import { Link } from "@tanstack/react-router";
import { Check, Copy, Dices, MonitorPlay, Play } from "lucide-react";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { CounterStrip } from "@/components/player/CounterStrip";
import { PlaybackBar } from "@/components/player/PlaybackBar";
import { StepScrubber } from "@/components/player/StepScrubber";
import { AuxPanels } from "@/components/viz/AuxPanels";
import { FrameView } from "@/components/viz/FrameView";
import { getAlgorithm } from "@/data/algorithms";
import type { Algorithm } from "@/data/types";
import type { AlgorithmModule, InputField } from "@/engine/types";
import { cn } from "@/lib/utils";
import { usePlayerStore, useCurrentStep } from "@/stores/playerStore";
import { usePrefsStore, type CodeLanguage } from "@/stores/prefsStore";

/* ---------------- code tab ---------------- */

const LANGS: { id: CodeLanguage; label: string }[] = [
  { id: "js", label: "JS" },
  { id: "ts", label: "TS" },
  { id: "py", label: "PY" },
];

export function CodePane({ maxHeightClass = "max-h-[52vh]" }: { maxHeightClass?: string }):
  | React.ReactElement
  | null {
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

      <div className={cn("overflow-auto px-2 py-3", maxHeightClass)}>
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

export function ExplainPane(): React.ReactElement {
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

export interface InputPaneProps {
  module: AlgorithmModule;
  slug: string;
  /** Called instead of the local player when the caller owns loading (compare mode). */
  onRun?: (values: Record<string, string>) => void;
}

export function InputPane({ module: mod, slug, onRun }: InputPaneProps): React.ReactElement {
  const rawInputs = usePlayerStore((s) => s.rawInputs);
  const error = usePlayerStore((s) => s.error);
  const load = usePlayerStore((s) => s.load);
  const [draft, setDraft] = React.useState<Record<string, string>>(rawInputs);

  React.useEffect(() => {
    setDraft(rawInputs);
  }, [rawInputs]);

  const run = React.useCallback(
    (values: Record<string, string>): void => {
      if (onRun) onRun(values);
      else load(slug, values);
    },
    [onRun, load, slug],
  );

  const setField = (name: string, value: string): void => setDraft((d) => ({ ...d, [name]: value }));

  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-wrap gap-2">
        {mod.presets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setDraft(preset.values);
              run(preset.values);
            }}
            className="rounded-full border border-hairline bg-card px-3 py-1 font-mono text-xs text-ink transition-colors hover:bg-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {mod.inputs.map((field) => {
          const id = `field-${slug}-${field.name}`;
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
              {"help" in field && field.help ? <p className="t-small text-slate">{field.help}</p> : null}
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
        <Button size="sm" leadingIcon={Play} onClick={() => run(draft)}>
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
            run(next);
          }}
        >
          Randomize
        </Button>
      </div>
    </div>
  );
}

/* ---------------- about tab ---------------- */

export function AboutPane({ algo }: { algo: Algorithm }): React.ReactElement {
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

export type TabId = "code" | "explain" | "input" | "about";

const TABS: { id: TabId; label: string }[] = [
  { id: "code", label: "Code" },
  { id: "explain", label: "Explain" },
  { id: "input", label: "Input" },
  { id: "about", label: "About" },
];

export interface SidePanelProps {
  algo: Algorithm;
  module: AlgorithmModule | undefined;
  slug: string;
  initialTab: TabId;
  onRun?: (values: Record<string, string>) => void;
  className?: string;
}

export function SidePanel({
  algo,
  module: mod,
  slug,
  initialTab,
  onRun,
  className,
}: SidePanelProps): React.ReactElement {
  const [tab, setTab] = React.useState<TabId>(initialTab);
  const available = TABS.filter((t) => (mod ? true : t.id === "about"));

  return (
    <div
      className={cn(
        "flex min-h-0 flex-col overflow-hidden rounded-xl border border-hairline bg-card",
        className,
      )}
    >
      <div role="tablist" aria-label="Algorithm details" className="flex gap-1 border-b border-hairline px-2 py-2">
        {available.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${slug}-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${slug}-${t.id}`}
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
        id={`panel-${slug}-${tab}`}
        aria-labelledby={`tab-${slug}-${tab}`}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        {tab === "code" && <CodePane />}
        {tab === "explain" && <ExplainPane />}
        {tab === "input" && mod && <InputPane module={mod} slug={slug} onRun={onRun} />}
        {tab === "about" && <AboutPane algo={algo} />}
      </div>
    </div>
  );
}

/* ---------------- visual column ---------------- */

export interface VisualStageProps {
  /** Undefined means this slug has no engine module yet. */
  module: AlgorithmModule | undefined;
  algoName: string;
  /** Hide the playback bar when a shared one drives both players. */
  showPlaybackBar?: boolean;
  showScrubber?: boolean;
  minHeightClass?: string;
  className?: string;
}

export function VisualStage({
  module: mod,
  algoName,
  showPlaybackBar = true,
  showScrubber = true,
  minHeightClass = "min-h-[420px]",
  className,
}: VisualStageProps): React.ReactElement {
  const step = useCurrentStep();

  if (!mod) {
    return (
      <div className="rounded-xl border border-hairline bg-card">
        <EmptyState
          icon={MonitorPlay}
          title="Visualization coming soon"
          description={`We are still building the step-by-step player for ${algoName}. The About tab has everything else.`}
        />
      </div>
    );
  }

  return (
    <div className={cn("flex min-w-0 flex-col gap-4", className)}>
      <div
        className={cn(
          "flex items-center justify-center rounded-xl border border-hairline bg-card p-6",
          minHeightClass,
        )}
      >
        {step ? (
          <FrameView frame={step.frame} className="max-h-[420px]" />
        ) : (
          <p className="t-small text-slate">Preparing the visualization…</p>
        )}
      </div>
      {step?.aux && step.aux.length > 0 && <AuxPanels aux={step.aux} />}
      <CounterStrip />
      {showScrubber && <StepScrubber />}
      {showPlaybackBar && (
        <div className="sticky bottom-4 z-10">
          <PlaybackBar />
        </div>
      )}
    </div>
  );
}
