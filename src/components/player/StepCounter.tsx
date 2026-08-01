import * as React from "react";
import { cn } from "@/lib/utils";
import { Chip } from "@/components/common/Chip";
import { usePlayerStore, useCurrentStep } from "@/stores/playerStore";

export interface StepCounterProps {
  className?: string;
}

export function StepCounter({ className }: StepCounterProps): React.ReactElement {
  const index = usePlayerStore((s) => s.index);
  const total = usePlayerStore((s) => s.run?.steps.length ?? 0);
  const step = useCurrentStep();

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <span className="whitespace-nowrap font-mono text-xs text-slate" aria-live="polite">
        step {total === 0 ? 0 : index + 1} / {total}
      </span>
      {step?.phase ? <Chip tone="accent">{step.phase}</Chip> : null}
    </div>
  );
}

export default StepCounter;
