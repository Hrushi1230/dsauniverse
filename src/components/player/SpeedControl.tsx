import * as React from "react";
import { cn } from "@/lib/utils";
import { usePrefsStore } from "@/stores/prefsStore";

const SPEEDS: number[] = [0.25, 0.5, 1, 1.5, 2, 4];

export interface SpeedControlProps {
  className?: string;
}

export function SpeedControl({ className }: SpeedControlProps): React.ReactElement {
  const speed = usePrefsStore((s) => s.playbackSpeed);
  const setPlaybackSpeed = usePrefsStore((s) => s.setPlaybackSpeed);

  return (
    <div
      role="radiogroup"
      aria-label="Playback speed"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-lg border border-hairline bg-paper p-0.5",
        className,
      )}
    >
      {SPEEDS.map((value) => {
        const active = Math.abs(value - speed) < 0.001;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`Speed ${value}x`}
            onClick={() => setPlaybackSpeed(value)}
            className={cn(
              "t-mono-label rounded-md px-2 py-1 transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
              active ? "bg-primary text-primary-foreground" : "text-slate hover:bg-tint",
            )}
          >
            {value}x
          </button>
        );
      })}
    </div>
  );
}

export default SpeedControl;
