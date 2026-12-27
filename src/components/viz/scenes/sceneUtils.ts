import * as React from "react";

/** Monospace face for scene text, from the design tokens. */
export const MONO = "var(--font-mono)";

/** True from the second render on, so a thing that appears LATER can fade in while the first paint is still. */
export function useAfterFirstRender(): boolean {
  const seen = React.useRef(false);
  React.useEffect(() => {
    seen.current = true;
  }, []);
  return seen.current;
}
