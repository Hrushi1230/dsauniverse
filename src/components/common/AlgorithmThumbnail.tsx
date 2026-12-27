import * as React from "react";
import * as Icons from "lucide-react";
import { FrameView } from "@/components/viz/FrameView";
import { CATEGORY_META, getAlgorithm } from "@/content/algorithms";
import type { AlgorithmRun, Frame } from "@/engine/types";
import { getModule, getModuleForProblem, hasModule, hasModuleForProblem } from "@/engine/registry";
import { cn } from "@/lib/utils";
import { useIsReducedMotion } from "@/hooks/useReducedMotionSync";

export interface AlgorithmThumbnailProps {
  slug: string;
  /**
   * Set on a question card. When this question owns a module, its own run is
   * animated instead of the parent algorithm's — six searching questions share
   * `binary-search` as their algorithm, and showing all six the same plain
   * binary-search animation described none of them.
   */
  problemSlug?: string;
  animateOnHover?: boolean;
  className?: string;
}

/** One computed run per cache key, shared by every card and preserved across remounts. */
const runCache = new Map<string, AlgorithmRun | null>();

function computeRun(slug: string, problemSlug?: string): AlgorithmRun | null {
  const mod = (problemSlug ? getModuleForProblem(problemSlug) : undefined) ?? getModule(slug);
  // Keyed by the module actually chosen, not by the card. The 40-odd questions
  // with no module of their own all fall back to the same parent algorithm, and
  // keying by card slug would recompute and store that one run once per card.
  const key = mod?.slug ?? `none:${problemSlug ?? slug}`;
  if (runCache.has(key)) return runCache.get(key) ?? null;
  let run: AlgorithmRun | null = null;
  try {
    if (mod) {
      const preset = mod.presets[0]?.values ?? {};
      const validated = mod.validate(preset);
      if (validated.ok) run = mod.run(validated.parsed);
    }
  } catch {
    run = null;
  }
  runCache.set(key, run);
  return run;
}

/** Width a frame is drawn at before being shrunk: the narrowest canvas renderers are built for. */
const STAGE_WIDTH = 340;
/** Scenes fill the box they are given, so they need one; other renderers set their own height. */
const SCENE_STAGE = { width: 420, height: 300 };

/**
 * Draws a frame at full size, then shrinks the finished picture to fit its box.
 * Letting a renderer lay itself out in a thumbnail-sized box instead makes its
 * labels collide and cuts off whatever does not fit.
 */
function FittedFrame({ frame }: { frame: Frame }): React.ReactElement {
  const boxRef = React.useRef<HTMLDivElement | null>(null);
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = React.useState<number | null>(null);
  const isScene = frame.kind === "scene";

  React.useEffect(() => {
    const box = boxRef.current;
    const stage = stageRef.current;
    if (!box || !stage) return;
    const fit = (): void => {
      if (stage.offsetHeight === 0) return;
      setScale(
        Math.min(1, box.clientWidth / stage.offsetWidth, box.clientHeight / stage.offsetHeight),
      );
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={boxRef} className="relative size-full overflow-hidden">
      <div
        ref={stageRef}
        className="absolute left-1/2 top-1/2"
        style={{
          ...(isScene ? SCENE_STAGE : { width: STAGE_WIDTH }),
          transform: `translate(-50%, -50%) scale(${scale ?? 0})`,
        }}
      >
        <FrameView frame={frame} className={isScene ? "size-full" : "w-full"} />
      </div>
    </div>
  );
}

/** At most three thumbnails may animate at once. */
let activeAnimations = 0;
const MAX_CONCURRENT = 3;
const STEP_MS = 450;
const MAX_STEPS = 6;

function CategoryFallback({ slug }: { slug: string }): React.ReactElement {
  const algo = getAlgorithm(slug);
  const iconName = algo ? CATEGORY_META[algo.category].icon : "Sparkles";
  const Icon =
    (Icons as unknown as Record<string, React.ComponentType<Icons.LucideProps>>)[iconName] ??
    Icons.Sparkles;
  return (
    <div className="flex size-full items-center justify-center rounded-lg bg-tint">
      <Icon size={24} strokeWidth={1.5} className="text-primary" aria-hidden />
    </div>
  );
}

export function AlgorithmThumbnail({
  slug,
  problemSlug,
  animateOnHover = false,
  className,
}: AlgorithmThumbnailProps): React.ReactElement {
  const reducedMotion = useIsReducedMotion();
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState(false);
  const [run, setRun] = React.useState<AlgorithmRun | null>(null);
  /* null = at rest */
  const [index, setIndex] = React.useState<number | null>(null);
  const rafRef = React.useRef<number | null>(null);
  const ownsSlotRef = React.useRef(false);

  const runnable = (problemSlug ? hasModuleForProblem(problemSlug) : false) || hasModule(slug);

  /* compute only once the card has been visible */
  React.useEffect(() => {
    const node = hostRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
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
      { rootMargin: "120px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    if (!visible || !runnable) return;
    setIndex(null);
    setRun(computeRun(slug, problemSlug));
  }, [visible, runnable, slug, problemSlug]);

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
    setIndex(null);
  }, [stop]);

  React.useEffect(() => stop, [stop]);

  /* At rest a card shows the middle of its run: many first steps are still empty (a stack before
     its first push), and an empty box says nothing about the lesson. */
  const last = Math.max(0, (run?.steps.length ?? 1) - 1);
  const frame = run?.steps[Math.min(index ?? Math.ceil(last / 2), last)]?.frame;

  return (
    <div
      ref={hostRef}
      aria-hidden
      onMouseEnter={start}
      onMouseLeave={reset}
      onFocus={start}
      onBlur={reset}
      className={cn(
        "relative aspect-[16/9] min-h-[120px] w-full overflow-hidden rounded-lg bg-card",
        className,
      )}
    >
      <div className="absolute inset-0 flex items-center justify-center p-2">
        {frame ? <FittedFrame frame={frame} /> : <CategoryFallback slug={slug} />}
      </div>
    </div>
  );
}

export default AlgorithmThumbnail;
