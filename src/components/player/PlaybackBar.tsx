import * as React from "react";
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/common/Tooltip";
import {
  usePlayerStore,
  useCanStepBack,
  useCanStepForward,
} from "@/stores/playerStore";
import { SpeedControl } from "@/components/player/SpeedControl";
import { StepCounter } from "@/components/player/StepCounter";

interface IconButtonProps {
  label: string;
  shortcut: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
}

function IconButton({
  label,
  shortcut,
  icon: Icon,
  onClick,
  disabled,
  active,
}: IconButtonProps): React.ReactElement {
  return (
    <Tooltip content={`${label} · ${shortcut}`}>
      <button
        type="button"
        aria-label={`${label} (${shortcut})`}
        aria-pressed={active}
        disabled={disabled}
        onClick={onClick}
        className={cn(
          "inline-flex size-9 items-center justify-center rounded-lg border border-transparent transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
          "disabled:pointer-events-none disabled:opacity-40",
          active ? "border-hairline bg-tint text-primary" : "text-ink hover:bg-tint",
        )}
      >
        <Icon size={20} strokeWidth={1.5} />
      </button>
    </Tooltip>
  );
}

export interface PlaybackBarProps {
  className?: string;
}

export function PlaybackBar({ className }: PlaybackBarProps): React.ReactElement {
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const loop = usePlayerStore((s) => s.loop);
  const toggle = usePlayerStore((s) => s.toggle);
  const next = usePlayerStore((s) => s.next);
  const prev = usePlayerStore((s) => s.prev);
  const first = usePlayerStore((s) => s.first);
  const last = usePlayerStore((s) => s.last);
  const reset = usePlayerStore((s) => s.reset);
  const toggleLoop = usePlayerStore((s) => s.toggleLoop);
  const stepToNextMilestone = usePlayerStore((s) => s.stepToNextMilestone);
  const stepToPrevMilestone = usePlayerStore((s) => s.stepToPrevMilestone);
  const total = usePlayerStore((s) => s.run?.steps.length ?? 0);

  const canBack = useCanStepBack();
  const canForward = useCanStepForward();

  return (
    <div
      className={cn(
        "sticky bottom-0 z-20 flex flex-wrap items-center gap-3 rounded-lg border border-hairline bg-card px-3 py-2",
        className,
      )}
    >
      <div className="flex items-center gap-1">
        <IconButton
          label="First step"
          shortcut="Home"
          icon={ChevronFirst}
          onClick={first}
          disabled={!canBack}
        />
        <IconButton
          label="Previous milestone"
          shortcut="Shift + ←"
          icon={SkipBack}
          onClick={stepToPrevMilestone}
          disabled={!canBack}
        />
        <IconButton
          label="Previous step"
          shortcut="←"
          icon={ChevronLeft}
          onClick={prev}
          disabled={!canBack}
        />

        <Tooltip content={`${isPlaying ? "Pause" : "Play"} · Space`}>
          <button
            type="button"
            aria-label={`${isPlaying ? "Pause" : "Play"} (Space)`}
            disabled={total === 0}
            onClick={toggle}
            className={cn(
              "mx-1 inline-flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity",
              "hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2",
              "disabled:pointer-events-none disabled:opacity-40",
            )}
          >
            {isPlaying ? (
              <Pause size={20} strokeWidth={1.5} />
            ) : (
              <Play size={20} strokeWidth={1.5} />
            )}
          </button>
        </Tooltip>

        <IconButton
          label="Next step"
          shortcut="→"
          icon={ChevronRight}
          onClick={next}
          disabled={!canForward}
        />
        <IconButton
          label="Next milestone"
          shortcut="Shift + →"
          icon={SkipForward}
          onClick={stepToNextMilestone}
          disabled={!canForward}
        />
        <IconButton
          label="Last step"
          shortcut="End"
          icon={ChevronLast}
          onClick={last}
          disabled={!canForward}
        />
      </div>

      <SpeedControl />

      <StepCounter className="ml-auto" />

      <div className="flex items-center gap-1">
        <IconButton
          label={loop ? "Turn looping off" : "Turn looping on"}
          shortcut="L"
          icon={Repeat}
          onClick={toggleLoop}
          active={loop}
        />
        <IconButton label="Reset" shortcut="R" icon={RotateCcw} onClick={reset} />
      </div>
    </div>
  );
}

export default PlaybackBar;
