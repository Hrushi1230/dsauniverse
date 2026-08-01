import * as React from 'react';
import * as Icons from 'lucide-react';
import { FrameView } from '@/components/viz/FrameView';
import { CATEGORY_META, getAlgorithm } from '@/data/algorithms';
import type { AlgorithmRun } from '@/engine/types';
import { getModule, hasModule } from '@/engine/registry';
import { cn } from '@/lib/utils';
import { usePrefsStore } from '@/stores/prefsStore';

export interface AlgorithmThumbnailProps {
  slug: string;
  animateOnHover?: boolean;
  className?: string;
}

/** One computed run per slug, shared by every card and preserved across remounts. */
const runCache = new Map<string, AlgorithmRun | null>();

function computeRun(slug: string): AlgorithmRun | null {
  if (runCache.has(slug)) return runCache.get(slug) ?? null;
  let run: AlgorithmRun | null = null;
  try {
    const mod = getModule(slug);
    if (mod) {
      const preset = mod.presets[0]?.values ?? {};
      const validated = mod.validate(preset);
      if (validated.ok) run = mod.run(validated.values);
    }
  } catch {
    run = null;
  }
  runCache.set(slug, run);
  return run;
}

/** At most three thumbnails may animate at once. */
let activeAnimations = 0;
const MAX_CONCURRENT = 3;
const STEP_MS = 450;
const MAX_STEPS = 6;

function CategoryFallback({ slug }: { slug: string }): React.ReactElement {
  const algo = getAlgorithm(slug);
  const iconName = algo ? CATEGORY_META[algo.category].icon : 'Sparkles';
  const Icon =
    ((Icons as unknown as Record<string, React.ComponentType<Icons.LucideProps>>)[iconName]) ??
    Icons.Sparkles;
  return (
    <div className="flex size-full items-center justify-center rounded-lg bg-tint">
      <Icon size={24} strokeWidth={1.5} className="text-primary" aria-hidden />
    </div>
  );
}

export function AlgorithmThumbnail({
  slug,
  animateOnHover = false,
  className,
}: AlgorithmThumbnailProps): React.ReactElement {
  const reducedMotion = usePrefsStore((s) => s.reducedMotion);
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState(false);
  const [run, setRun] = React.useState<AlgorithmRun | null>(null);
  const [index, setIndex] = React.useState(0);
  const rafRef = React.useRef<number | null>(null);
  const ownsSlotRef = React.useRef(false);

  const runnable = hasModule(slug);

  /* compute only once the card has been visible */
  React.useEffect(() => {
    const node = hostRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '120px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    if (!visible || !runnable) return;
    setIndex(0);
    setRun(computeRun(slug));
  }, [visible, runnable, slug]);

  const stop = React.useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (ownsSlotRef.current) {
      activeAnimations = Math.max(0, activeAnimations - 1);
      ownsSlotRef.current = false;
    }
  }, []);

  const start = React.useCallback(() => {
    if (!animateOnHover || reducedMotion || !run || rafRef.current !== null) return;
    if (activeAnimations >= MAX_CONCURRENT) return;
    activeAnimations += 1;
    ownsSlotRef.current = true;
    const total = Math.min(MAX_STEPS, Math.max(0, run.steps.length - 1));
    const startedAt = performance.now();
    const tick = (now: number): void => {
      const target = Math.min(total, Math.floor((now - startedAt) / STEP_MS));
      setIndex(target);
      if (target >= total) {
        rafRef.current = null;
        if (ownsSlotRef.current) {
          activeAnimations = Math.max(0, activeAnimations - 1);
          ownsSlotRef.current = false;
        }
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [animateOnHover, reducedMotion, run]);

  const reset = React.useCallback(() => {
    stop();
    setIndex(0);
  }, [stop]);

  React.useEffect(() => stop, [stop]);

  const frame = run?.steps[Math.min(index, Math.max(0, run.steps.length - 1))]?.frame;

  return (
    <div
      ref={hostRef}
      aria-hidden
      onMouseEnter={start}
      onMouseLeave={reset}
      onFocus={start}
      onBlur={reset}
      className={cn(
        'relative aspect-[16/9] min-h-[120px] w-full overflow-hidden rounded-lg bg-card',
        className,
      )}
    >
      <div className="absolute inset-0 flex items-center justify-center p-2">
        {frame ? <FrameView frame={frame} className="max-h-full w-full" /> : <CategoryFallback slug={slug} />}
      </div>
    </div>
  );
}

export default AlgorithmThumbnail;
