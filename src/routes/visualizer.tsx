import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useStore } from "zustand";
import { ArrowLeftRight, MonitorPlay, Search, X } from "lucide-react";
import { AppSidebar } from "@/components/app-shell";
import { Button } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { DifficultyBadge } from "@/components/common/DifficultyBadge";
import { EmptyState } from "@/components/common/EmptyState";
import { PlaybackBar } from "@/components/player/PlaybackBar";
import { StepScrubber } from "@/components/player/StepScrubber";
import { CodePane, SidePanel, VisualStage } from "@/components/player/WorkspacePanels";
import { CATEGORY_META, getAlgorithm } from "@/data/algorithms";
import type { Algorithm, Category } from "@/data/types";
import { getModule, listModules } from "@/engine/registry";
import { useAutoplay } from "@/hooks/useAutoplay";
import { usePlayerKeys } from "@/hooks/usePlayerKeys";
import { useSession } from "@/hooks/useSession";
import { cn } from "@/lib/utils";
import {
  createPlayerStore,
  PlayerStoreProvider,
  type PlayerStoreApi,
} from "@/stores/playerStore";

export const Route = createFileRoute("/visualizer")({
  component: VisualizerPage,
  head: () => ({
    meta: [
      { title: "Visualizer — Algora" },
      {
        name: "description",
        content:
          "Watch every step. Understand every line. Algora's visualizer keeps the graph, the code, and the explanation in sync.",
      },
      { property: "og:title", content: "Visualizer — Algora" },
      {
        property: "og:description",
        content:
          "See state change in real time — the graph, the code, and the explanation always stay in sync.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const FREE_LIMIT = 3;

/* ---------------- left rail ---------------- */

interface RailItem {
  slug: string;
  algo: Algorithm;
}

function useRunnableAlgorithms(): Record<string, RailItem[]> {
  return React.useMemo(() => {
    const grouped: Record<string, RailItem[]> = {};
    for (const mod of listModules()) {
      const algo = getAlgorithm(mod.slug);
      if (!algo) continue;
      (grouped[algo.category] ??= []).push({ slug: mod.slug, algo });
    }
    return grouped;
  }, []);
}

function AlgorithmRail({
  activeSlug,
  onPick,
}: {
  activeSlug: string;
  onPick: (slug: string) => void;
}): React.ReactElement {
  const grouped = useRunnableAlgorithms();
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();

  const categories = (Object.keys(grouped) as Category[]).filter((c) =>
    (grouped[c] ?? []).some((i) => i.algo.name.toLowerCase().includes(q)),
  );

  return (
    <aside
      aria-label="Algorithm picker"
      className="hidden w-[240px] shrink-0 flex-col border-r border-hairline bg-card lg:flex"
    >
      <div className="border-b border-hairline p-3">
        <label htmlFor="algo-search" className="t-mono-label mb-1.5 block">
          Search
        </label>
        <div className="relative">
          <Search
            size={16}
            strokeWidth={1.5}
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate"
          />
          <input
            id="algo-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="filter algorithms"
            className="h-10 w-full rounded-lg border border-hairline bg-paper pl-9 pr-3 font-mono text-xs text-ink placeholder:text-slate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          />
        </div>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto p-3">
        {categories.length === 0 ? (
          <p className="t-small text-slate">No algorithm matches “{query}”.</p>
        ) : (
          categories.map((category) => (
            <div key={category} className="mb-4">
              <h2 className="t-mono-label mb-1.5">{CATEGORY_META[category].label}</h2>
              <ul className="space-y-0.5">
                {(grouped[category] ?? [])
                  .filter((i) => i.algo.name.toLowerCase().includes(q))
                  .map((item) => {
                    const isActive = item.slug === activeSlug;
                    return (
                      <li key={item.slug}>
                        <button
                          type="button"
                          aria-current={isActive ? "true" : undefined}
                          onClick={() => onPick(item.slug)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                            isActive ? "bg-tint text-primary" : "text-ink hover:bg-tint",
                          )}
                        >
                          <span className="truncate">{item.algo.name}</span>
                          <span className="font-mono text-[10px] text-slate">
                            {item.algo.timeAvg}
                          </span>
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))
        )}
      </nav>
    </aside>
  );
}

/* ---------------- per-instance hosts ---------------- */

/** Mounts the rAF autoplay loop for the instance provided above it. */
function AutoplayHost(): null {
  useAutoplay();
  return null;
}

/** Mounts keyboard shortcuts for the primary instance only. */
function KeysHost(): null {
  usePlayerKeys();
  return null;
}

const EMPTY_COUNTERS: Record<string, number> = {};

function useInstanceCounters(store: PlayerStoreApi): Record<string, number> {
  return useStore(store, (s) => (s.run ? s.run.steps[s.index]?.counters ?? EMPTY_COUNTERS : EMPTY_COUNTERS));
}

/** Records time, steps watched and completion XP for the primary instance. */
function SessionHost({ store, slug }: { store: PlayerStoreApi; slug: string }): null {
  const index = useStore(store, (s) => s.index);
  const totalSteps = useStore(store, (s) => s.run?.steps.length ?? 0);
  useSession({ slug, index, totalSteps, enabled: totalSteps > 0 });
  return null;
}


/* ---------------- compare summary ---------------- */

function CompareSummary({
  a,
  b,
  slugA,
  slugB,
}: {
  a: PlayerStoreApi;
  b: PlayerStoreApi;
  slugA: string;
  slugB: string;
}): React.ReactElement | null {
  const countersA = useInstanceCounters(a);
  const countersB = useInstanceCounters(b);
  const nameA = getAlgorithm(slugA)?.name ?? slugA;
  const nameB = getAlgorithm(slugB)?.name ?? slugB;

  const keys = Array.from(new Set([...Object.keys(countersA), ...Object.keys(countersB)]));
  if (keys.length === 0) return null;
  const primaryKey = keys.find((k) => k.toLowerCase().includes("compar")) ?? keys[0]!;

  return (
    <p
      aria-live="polite"
      className="rounded-lg border border-hairline bg-card px-4 py-2 font-mono text-xs text-ink"
    >
      {nameA.toLowerCase()}: {countersA[primaryKey] ?? 0} {primaryKey}
      <span className="mx-2 text-slate" aria-hidden>
        ·
      </span>
      {nameB.toLowerCase()}: {countersB[primaryKey] ?? 0}
    </p>
  );
}

/* ---------------- free-tier gate ---------------- */

function FreeTierCard({ onDismiss }: { onDismiss: () => void }): React.ReactElement {
  return (
    <div className="relative rounded-xl border border-hairline bg-tint px-4 py-3.5">
      <div className="flex flex-wrap items-center gap-3 pr-8">
        <p className="t-body text-ink">
          Create a free account to unlock all 12 + save progress
        </p>
        <a
          href="/auth"
          className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2"
        >
          Create free account
        </a>
      </div>
      <button
        type="button"
        aria-label="Dismiss account suggestion"
        onClick={onDismiss}
        className="absolute right-3 top-3 inline-flex size-8 items-center justify-center rounded-lg text-slate transition-colors hover:bg-card hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
      >
        <X size={16} strokeWidth={1.5} aria-hidden />
      </button>
    </div>
  );
}

/* ---------------- page ---------------- */

function VisualizerPage(): React.ReactElement {
  const [primarySlug, setPrimarySlug] = React.useState("bubble-sort");
  const [secondarySlug, setSecondarySlug] = React.useState("quicksort");
  const [compare, setCompare] = React.useState(false);
  const [shareScrubber, setShareScrubber] = React.useState(true);
  const [visited, setVisited] = React.useState<string[]>(["bubble-sort"]);
  const [gateDismissed, setGateDismissed] = React.useState(false);

  const storeA = React.useMemo(() => createPlayerStore(), []);
  const storeB = React.useMemo(() => createPlayerStore(), []);

  const algoA = getAlgorithm(primarySlug);
  const modA = getModule(primarySlug);
  const modB = getModule(secondarySlug);

  const runnable = React.useMemo(
    () =>
      listModules()
        .map((m) => ({ slug: m.slug, name: getAlgorithm(m.slug)?.name ?? m.slug }))
        .sort((x, y) => x.name.localeCompare(y.name)),
    [],
  );

  /** Load both instances on the same raw inputs. */
  const runBoth = React.useCallback(
    (values?: Record<string, string>) => {
      const base = values ?? modA?.presets[0]?.values;
      storeA.getState().load(primarySlug, base);
      if (compare && modB) storeB.getState().load(secondarySlug, base);
    },
    [storeA, storeB, primarySlug, secondarySlug, compare, modA, modB],
  );

  React.useEffect(() => {
    runBoth();
  }, [runBoth]);

  /** Track distinct algorithms opened this session for the soft gate. */
  React.useEffect(() => {
    setVisited((v) => (v.includes(primarySlug) ? v : [...v, primarySlug]));
  }, [primarySlug]);
  React.useEffect(() => {
    if (!compare) return;
    setVisited((v) => (v.includes(secondarySlug) ? v : [...v, secondarySlug]));
  }, [compare, secondarySlug]);

  /** Shared scrubber: mirror instance A's index and play state onto B. */
  React.useEffect(() => {
    if (!compare || !shareScrubber) return;
    const sync = (): void => {
      const a = storeA.getState();
      const b = storeB.getState();
      b.seek(a.index);
      if (a.isPlaying !== b.isPlaying) {
        if (a.isPlaying) b.play();
        else b.pause();
      }
    };
    sync();
    return storeA.subscribe(sync);
  }, [compare, shareScrubber, storeA, storeB]);

  const showGate = visited.length >= FREE_LIMIT && !gateDismissed;

  if (!algoA) {
    return (
      <div className="flex min-h-screen bg-paper">
        <AppSidebar active="Explore" />
        <main className="flex flex-1 items-center justify-center">
          <EmptyState icon={MonitorPlay} title="Algorithm not found" description={primarySlug} />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-paper">
      <AppSidebar active="Explore" />
      <SessionHost store={storeA} slug={primarySlug} />
      <AlgorithmRail activeSlug={primarySlug} onPick={setPrimarySlug} />

      <main className="flex min-w-0 flex-1 flex-col">
        {/* header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline bg-card px-6 py-4">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <h1 className="t-h2 text-ink">{algoA.name}</h1>
            <DifficultyBadge difficulty={algoA.difficulty} />
            <Chip>{CATEGORY_META[algoA.category].label}</Chip>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {compare && (
              <>
                <label htmlFor="compare-with" className="t-mono-label">
                  compare with
                </label>
                <select
                  id="compare-with"
                  value={secondarySlug}
                  onChange={(e) => setSecondarySlug(e.target.value)}
                  className="h-9 rounded-lg border border-hairline bg-card px-2.5 font-mono text-xs text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                >
                  {runnable
                    .filter((r) => r.slug !== primarySlug)
                    .map((r) => (
                      <option key={r.slug} value={r.slug}>
                        {r.name}
                      </option>
                    ))}
                </select>
                <label className="inline-flex items-center gap-2 font-mono text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={shareScrubber}
                    onChange={(e) => setShareScrubber(e.target.checked)}
                    className="size-4 rounded border-hairline text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                  />
                  share one scrubber
                </label>
              </>
            )}
            <Button
              variant={compare ? "primary" : "secondary"}
              size="sm"
              leadingIcon={ArrowLeftRight}
              aria-pressed={compare}
              onClick={() => setCompare((c) => !c)}
            >
              Compare
            </Button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-5 px-6 py-6">
          {showGate && <FreeTierCard onDismiss={() => setGateDismissed(true)} />}

          {compare ? (
            <div className="flex min-w-0 flex-col gap-4">
              <CompareSummary a={storeA} b={storeB} slugA={primarySlug} slugB={secondarySlug} />

              <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-2">
                <PlayerStoreProvider store={storeA}>
                  <AutoplayHost />
                  <KeysHost />
                  <section className="flex min-w-0 flex-col gap-4" aria-label={`${algoA.name} player`}>
                    <p className="t-mono-label">{primarySlug}</p>
                    <VisualStage
                      module={modA}
                      algoName={algoA.name}
                      minHeightClass="min-h-[320px]"
                      showScrubber={!shareScrubber}
                      showPlaybackBar={!shareScrubber}
                    />
                    <div className="overflow-hidden rounded-xl border border-hairline bg-card">
                      <CodePane maxHeightClass="max-h-[280px]" />
                    </div>
                  </section>
                </PlayerStoreProvider>

                <PlayerStoreProvider store={storeB}>
                  <AutoplayHost />
                  <section
                    className="flex min-w-0 flex-col gap-4"
                    aria-label={`${getAlgorithm(secondarySlug)?.name ?? secondarySlug} player`}
                  >
                    <p className="t-mono-label">{secondarySlug}</p>
                    <VisualStage
                      module={modB}
                      algoName={getAlgorithm(secondarySlug)?.name ?? secondarySlug}
                      minHeightClass="min-h-[320px]"
                      showScrubber={!shareScrubber}
                      showPlaybackBar={!shareScrubber}
                    />
                    <div className="overflow-hidden rounded-xl border border-hairline bg-card">
                      <CodePane maxHeightClass="max-h-[280px]" />
                    </div>
                  </section>
                </PlayerStoreProvider>
              </div>

              {shareScrubber && (
                <PlayerStoreProvider store={storeA}>
                  <div className="flex flex-col gap-3">
                    <StepScrubber />
                    <div className="sticky bottom-4 z-10">
                      <PlaybackBar />
                    </div>
                  </div>
                </PlayerStoreProvider>
              )}
            </div>
          ) : (
            <PlayerStoreProvider store={storeA}>
              <AutoplayHost />
              <KeysHost />
              <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
                <section className="flex min-w-0 flex-col" aria-label="Visualization">
                  <VisualStage module={modA} algoName={algoA.name} />
                </section>
                <SidePanel
                  algo={algoA}
                  module={modA}
                  slug={primarySlug}
                  initialTab={modA ? "code" : "about"}
                  onRun={(values) => runBoth(values)}
                />
              </div>
            </PlayerStoreProvider>
          )}
        </div>
      </main>
    </div>
  );
}

export default VisualizerPage;
