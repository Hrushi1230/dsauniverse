import * as React from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { ArrowRight, Bookmark, LayoutGrid, List, SearchX } from 'lucide-react';
import { AppSidebar, AppTopBar } from '@/components/app-shell';
import { AlgorithmThumbnail } from '@/components/common/AlgorithmThumbnail';
import { ComplexityTag, DifficultyBadge, EmptyState, RingProgress } from '@/components/common';
import { Chip } from '@/components/common/Chip';
import { CATEGORY_META, algorithms } from '@/data/algorithms';
import type { Algorithm, Category, Difficulty } from '@/data/types';
import { hasModule } from '@/engine/registry';
import { useCategoryMastery } from '@/hooks/useProgress';
import { sortRecommended } from '@/lib/recommend';
import { useProgressStore } from '@/stores/progressStore';

/* ---------------- search params ---------------- */

type StatusFilter = 'all' | 'not-started' | 'in-progress' | 'mastered';
type SortKey = 'recommended' | 'az' | 'difficulty' | 'shortest';
type ViewMode = 'grid' | 'list';

interface ExploreSearch {
  q?: string;
  category?: string[];
  difficulty?: string;
  status?: StatusFilter;
  sort?: SortKey;
  view?: ViewMode;
}

type ExploreSearchResolved = Required<ExploreSearch>;

const CATEGORY_KEYS = Object.keys(CATEGORY_META) as Category[];
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];
const STATUSES: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'not-started', label: 'Not started' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'mastered', label: 'Mastered' },
];
const SORTS: { value: SortKey; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'az', label: 'A-Z' },
  { value: 'difficulty', label: 'Difficulty' },
  { value: 'shortest', label: 'Shortest' },
];

const DEFAULTS: ExploreSearchResolved = {
  q: '',
  category: [],
  difficulty: 'all',
  status: 'all',
  sort: 'recommended',
  view: 'grid',
};

function asStringArray(value: unknown): string[] {
  const raw = Array.isArray(value)
    ? value
    : typeof value === 'string' && value.length > 0
      ? value.split(',')
      : [];
  return raw.filter(
    (v): v is string => typeof v === 'string' && (CATEGORY_KEYS as string[]).includes(v),
  );
}

export const Route = createFileRoute('/explore')({
  component: ExplorePage,
  validateSearch: (search: Record<string, unknown>): ExploreSearch => {
    const difficulty =
      typeof search['difficulty'] === 'string' &&
      (DIFFICULTIES as string[]).includes(search['difficulty'])
        ? (search['difficulty'] as string)
        : DEFAULTS.difficulty;
    const status = STATUSES.some((s) => s.value === search['status'])
      ? (search['status'] as StatusFilter)
      : DEFAULTS.status;
    const sort = SORTS.some((s) => s.value === search['sort'])
      ? (search['sort'] as SortKey)
      : DEFAULTS.sort;
    const view = search['view'] === 'list' ? 'list' : 'grid';
    return {
      q: typeof search['q'] === 'string' ? search['q'].slice(0, 100) : DEFAULTS.q,
      category: asStringArray(search['category']),
      difficulty,
      status,
      sort,
      view,
    };
  },
  head: () => ({
    meta: [
      { title: 'Explore algorithms — Algora' },
      {
        name: 'description',
        content:
          'Browse interactive algorithm visualizers across data structures, graphs, sorting, searching, and dynamic programming.',
      },
      { property: 'og:title', content: 'Explore algorithms — Algora' },
      {
        property: 'og:description',
        content:
          'Filter and open step-through visualizers for BFS, Dijkstra, Quicksort, DP tables and more.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
});

function TealPeriod() {
  return <span className="ml-1 inline-block h-2.5 w-2.5 bg-primary align-baseline" />;
}

/* ---------------- filtering ---------------- */

const DIFFICULTY_RANK: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };

function fuzzyName(name: string, query: string): boolean {
  const target = name.toLowerCase();
  let i = 0;
  for (const ch of query.toLowerCase()) {
    const found = target.indexOf(ch, i);
    if (found === -1) return false;
    i = found + 1;
  }
  return true;
}

function matchesQuery(algo: Algorithm, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (fuzzyName(algo.name, q)) return true;
  if (algo.tags.some((t) => t.toLowerCase().includes(q))) return true;
  if (CATEGORY_META[algo.category].label.toLowerCase().includes(q)) return true;
  if (algo.category.toLowerCase().includes(q)) return true;
  return false;
}

function statusBucket(masteryPct: number): Exclude<StatusFilter, 'all'> {
  if (masteryPct >= 100) return 'mastered';
  if (masteryPct > 0) return 'in-progress';
  return 'not-started';
}

/* ---------------- card ---------------- */

function AlgoCard({ algo, view }: { algo: Algorithm; view: ViewMode }): React.ReactElement {
  const mastery = useProgressStore((s) => s.algorithms[algo.slug]?.masteryPct ?? 0);
  const bookmarked = useProgressStore((s) => s.bookmarks.includes(algo.slug));
  const toggleBookmark = useProgressStore((s) => s.toggleBookmark);
  const runnable = hasModule(algo.slug);

  return (
    <article className="relative flex flex-col rounded-2xl border border-hairline bg-card">
      <div className="absolute right-3 top-3 z-10">
        <button
          type="button"
          aria-label={bookmarked ? `Remove bookmark for ${algo.name}` : `Bookmark ${algo.name}`}
          aria-pressed={bookmarked}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleBookmark(algo.slug);
          }}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-hairline bg-card text-muted-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Bookmark
            size={16}
            strokeWidth={1.5}
            className={bookmarked ? 'fill-primary text-primary' : ''}
          />
        </button>
      </div>

      <Link
        to="/algorithms/$slug"
        params={{ slug: algo.slug }}
        className="flex flex-1 flex-col rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div
          className={
            view === 'list'
              ? 'flex flex-1 items-center gap-4 px-3.5 pt-3 pb-2.5'
              : 'flex flex-1 items-center gap-2 px-3.5 pt-3 pb-2.5'
          }
        >
          <div className="h-[80px] w-[128px] shrink-0">
            <AlgorithmThumbnail slug={algo.slug} animateOnHover className="h-full min-h-0" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 pr-9">
              <h3 className="truncate font-mono text-[15px] font-medium leading-tight text-foreground">
                {algo.name}
              </h3>
              <Chip tone="neutral" className="shrink-0">
                {CATEGORY_META[algo.category].label}
              </Chip>
            </div>
            <p className="mt-1.5 text-[12.5px] leading-[1.4] text-muted-foreground">
              {algo.oneLiner}
            </p>
            {!runnable && (
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">visual coming soon</p>
            )}
          </div>
          <RingProgress percent={mastery} size={44} strokeWidth={5} className="shrink-0" />
        </div>

        <div className="flex items-center gap-3 border-t border-hairline px-4 py-2.5">
          <DifficultyBadge difficulty={algo.difficulty} className="shrink-0" />
          <ComplexityTag notation={algo.timeAvg} className="shrink-0" />
          <span className="shrink-0 font-mono text-[11.5px] text-muted-foreground">
            {algo.estMinutes} min
          </span>
          <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 font-mono text-[12.5px] text-primary">
            Open <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.9} />
          </span>
        </div>
      </Link>
    </article>
  );
}

/* ---------------- page ---------------- */

function ExplorePage(): React.ReactElement {
  const rawSearch = Route.useSearch();
  const search = React.useMemo<ExploreSearchResolved>(
    () => ({ ...DEFAULTS, ...rawSearch }),
    [rawSearch],
  );
  const navigate = useNavigate({ from: Route.fullPath });
  const progressEntries = useProgressStore((s) => s.algorithms);
  const progress = useProgressStore((s) => s);
  const categoryMastery = useCategoryMastery();

  const [queryInput, setQueryInput] = React.useState(search.q);
  const [debouncedQuery, setDebouncedQuery] = React.useState(search.q);

  /* keep the input in sync when the URL changes externally (back/forward, reload) */
  React.useEffect(() => {
    setQueryInput(search.q);
    setDebouncedQuery(search.q);
  }, [search.q]);

  /* 200ms debounce for filtering */
  React.useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(queryInput), 200);
    return () => window.clearTimeout(t);
  }, [queryInput]);

  /* ~300ms debounce for URL sync */
  React.useEffect(() => {
    if (debouncedQuery === search.q) return;
    const t = window.setTimeout(() => {
      void navigate({ search: (prev: ExploreSearchResolved) => ({ ...prev, q: debouncedQuery }), replace: true });
    }, 300);
    return () => window.clearTimeout(t);
  }, [debouncedQuery, search.q, navigate]);

  const patch = React.useCallback(
    (next: Partial<ExploreSearch>) => {
      void navigate({ search: (prev: ExploreSearchResolved) => ({ ...prev, ...next }), replace: true });
    },
    [navigate],
  );

  const toggleCategory = React.useCallback(
    (category: Category) => {
      const active = search.category.includes(category);
      patch({
        category: active
          ? search.category.filter((c: string) => c !== category)
          : [...search.category, category],
      });
    },
    [patch, search.category],
  );

  const clearAll = React.useCallback(() => {
    setQueryInput('');
    setDebouncedQuery('');
    void navigate({ search: { ...DEFAULTS, view: search.view }, replace: true });
  }, [navigate, search.view]);

  const categoryCounts = React.useMemo(() => {
    const counts = new Map<Category, number>();
    for (const a of algorithms) {
      if (!matchesQuery(a, debouncedQuery)) continue;
      if (search.difficulty !== 'all' && a.difficulty !== search.difficulty) continue;
      const bucket = statusBucket(progressEntries[a.slug]?.masteryPct ?? 0);
      if (search.status !== 'all' && bucket !== search.status) continue;
      counts.set(a.category, (counts.get(a.category) ?? 0) + 1);
    }
    return counts;
  }, [debouncedQuery, search.difficulty, search.status, progressEntries]);

  const results = React.useMemo(() => {
    const filtered = algorithms.filter((a) => {
      if (!matchesQuery(a, debouncedQuery)) return false;
      if (search.category.length > 0 && !search.category.includes(a.category)) return false;
      if (search.difficulty !== 'all' && a.difficulty !== search.difficulty) return false;
      if (search.status !== 'all') {
        if (statusBucket(progressEntries[a.slug]?.masteryPct ?? 0) !== search.status) return false;
      }
      return true;
    });

    if (search.sort === 'az') {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (search.sort === 'difficulty') {
      return [...filtered].sort(
        (a, b) =>
          DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty] ||
          a.name.localeCompare(b.name),
      );
    }
    if (search.sort === 'shortest') {
      return [...filtered].sort(
        (a, b) => a.estMinutes - b.estMinutes || a.name.localeCompare(b.name),
      );
    }
    const order = sortRecommended(
      filtered.map((a) => a.slug),
      progress,
    );
    const bySlug = new Map(filtered.map((a) => [a.slug, a]));
    return order.map((slug) => bySlug.get(slug)!).filter(Boolean);
  }, [
    debouncedQuery,
    search.category,
    search.difficulty,
    search.status,
    search.sort,
    progressEntries,
    progress,
  ]);

  const filtersActive =
    search.q !== '' ||
    search.category.length > 0 ||
    search.difficulty !== 'all' ||
    search.status !== 'all' ||
    search.sort !== 'recommended';

  return (
    <div className="flex h-screen overflow-hidden bg-paper text-foreground">
      <AppSidebar active="Explore" />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AppTopBar title="Explore" />

        <main className="flex-1 overflow-y-auto px-8 pt-4 pb-6">
          <h1 className="text-[30px] font-semibold leading-none tracking-[-0.025em] text-foreground">
            Explore algorithms
            <TealPeriod />
          </h1>
          <p className="mt-2 font-mono text-[13.5px] text-muted-foreground">
            {algorithms.length} interactive visualizers across data structures, graphs, and DP.
          </p>

          {/* Filter bar */}
          <div className="mt-3.5 rounded-2xl border border-hairline bg-card px-5 py-3">
            <div className="flex items-end gap-6">
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="explore-search"
                  className="mb-2 block font-mono text-[12px] text-muted-foreground"
                >
                  Search
                </label>
                <input
                  id="explore-search"
                  type="search"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="Search name, tag or category…"
                  className="h-9 w-full max-w-[340px] rounded-xl border border-hairline bg-card px-3 font-mono text-[12.5px] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <div className="shrink-0">
                <div className="mb-2 font-mono text-[12px] text-muted-foreground">Difficulty</div>
                <div
                  role="group"
                  aria-label="Difficulty"
                  className="flex items-center overflow-hidden rounded-xl border border-hairline"
                >
                  {(['all', ...DIFFICULTIES] as string[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={search.difficulty === d}
                      onClick={() => patch({ difficulty: d })}
                      className={[
                        'h-9 px-3 font-mono text-[12.5px] capitalize transition-colors',
                        search.difficulty === d
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-card text-foreground hover:bg-secondary',
                      ].join(' ')}
                    >
                      {d === 'all' ? 'All' : d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="shrink-0">
                <label
                  htmlFor="explore-status"
                  className="mb-2 block font-mono text-[12px] text-muted-foreground"
                >
                  Status
                </label>
                <select
                  id="explore-status"
                  value={search.status}
                  onChange={(e) => patch({ status: e.target.value as StatusFilter })}
                  className="h-9 w-[140px] rounded-xl border border-hairline bg-card px-3 font-mono text-[13px] text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="shrink-0">
                <label
                  htmlFor="explore-sort"
                  className="mb-2 block font-mono text-[12px] text-muted-foreground"
                >
                  Sort:
                </label>
                <select
                  id="explore-sort"
                  value={search.sort}
                  onChange={(e) => patch({ sort: e.target.value as SortKey })}
                  className="h-9 w-[164px] rounded-xl border border-hairline bg-card px-3.5 font-mono text-[13px] text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="shrink-0">
                <div className="mb-2 font-mono text-[12px] text-muted-foreground">View</div>
                <div
                  role="group"
                  aria-label="View mode"
                  className="flex items-center overflow-hidden rounded-xl border border-hairline"
                >
                  <button
                    type="button"
                    aria-label="Grid view"
                    aria-pressed={search.view === 'grid'}
                    onClick={() => patch({ view: 'grid' })}
                    className={[
                      'flex h-9 w-9 items-center justify-center transition-colors',
                      search.view === 'grid'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-card text-foreground hover:bg-secondary',
                    ].join(' ')}
                  >
                    <LayoutGrid size={16} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    aria-label="List view"
                    aria-pressed={search.view === 'list'}
                    onClick={() => patch({ view: 'list' })}
                    className={[
                      'flex h-9 w-9 items-center justify-center transition-colors',
                      search.view === 'list'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-card text-foreground hover:bg-secondary',
                    ].join(' ')}
                  >
                    <List size={16} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-3">
              <div className="mb-2 font-mono text-[12px] text-muted-foreground">Category</div>
              <div className="flex flex-wrap items-center gap-2">
                {CATEGORY_KEYS.map((c) => {
                  const active = search.category.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleCategory(c)}
                      className={[
                        'h-9 whitespace-nowrap rounded-xl px-3 font-mono text-[12.5px] transition-colors',
                        active
                          ? 'bg-primary text-primary-foreground'
                          : 'border border-hairline bg-card text-foreground hover:bg-secondary',
                      ].join(' ')}
                    >
                      {CATEGORY_META[c].label}
                      <span className="ml-1.5 opacity-70">{categoryCounts.get(c) ?? 0}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Results header */}
          <div className="mt-3.5 flex items-center gap-3">
            <span className="font-mono text-[12.5px] text-muted-foreground">
              {results.length} of {algorithms.length} algorithms
            </span>
            {filtersActive && (
              <button
                type="button"
                onClick={clearAll}
                className="font-mono text-[12.5px] text-primary underline-offset-2 hover:underline"
              >
                clear all filters
              </button>
            )}
          </div>

          <div className="mt-3.5 flex gap-6">
            {/* Left rail on xl+ */}
            <aside className="hidden w-[220px] shrink-0 xl:block">
              <div className="rounded-2xl border border-hairline bg-card px-4 py-3">
                <div className="mb-2 font-mono text-[12px] text-muted-foreground">
                  Category mastery
                </div>
                <ul className="space-y-2.5">
                  {CATEGORY_KEYS.map((c) => {
                    const pct = categoryMastery[c] ?? 0;
                    const active = search.category.includes(c);
                    return (
                      <li key={c}>
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleCategory(c)}
                          className="w-full text-left"
                        >
                          <span className="flex items-center justify-between font-mono text-[12px]">
                            <span className={active ? 'text-primary' : 'text-foreground'}>
                              {CATEGORY_META[c].label}
                            </span>
                            <span className="text-muted-foreground">{pct}%</span>
                          </span>
                          <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-secondary">
                            <span
                              className="block h-full rounded-full bg-primary"
                              style={{ width: `${pct}%` }}
                            />
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </aside>

            <div className="min-w-0 flex-1">
              {results.length === 0 ? (
                <div className="rounded-2xl border border-hairline bg-card">
                  <EmptyState
                    icon={SearchX}
                    title="No algorithms match these filters"
                    description="Try a different search term, or clear the filters to see everything."
                    action={{ label: 'Clear all filters', onClick: clearAll }}
                  />
                </div>
              ) : (
                <div
                  className={
                    search.view === 'list'
                      ? 'grid grid-cols-1 gap-3.5'
                      : 'grid grid-cols-1 gap-3.5 md:grid-cols-2 2xl:grid-cols-3'
                  }
                >
                  {results.map((algo) => (
                    <AlgoCard key={algo.slug} algo={algo} view={search.view} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
