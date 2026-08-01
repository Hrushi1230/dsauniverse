import * as React from "react";
import { cn } from "@/lib/utils";
import type { Frame } from "@/engine/types";
import { ArrayView } from "@/components/viz/ArrayView";

export interface FrameViewProps {
  frame: Frame;
  className?: string;
}

export function FrameView({ frame, className }: FrameViewProps): React.ReactElement {
  switch (frame.kind) {
    case "array":
      return <ArrayView frame={frame} className={className} />;
    default:
      return (
        <div
          className={cn(
            "flex min-h-24 items-center justify-center rounded-lg bg-tint px-4 py-6 font-mono text-xs text-slate",
            className,
          )}
        >
          renderer: {frame.kind}
        </div>
      );
  }
}

export default FrameView;
