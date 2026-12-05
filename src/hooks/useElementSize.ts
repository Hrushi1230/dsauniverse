import * as React from "react";

/**
 * Rendered size of an element, kept current with ResizeObserver. Starts at the
 * given fallback so server render and hydration agree.
 */
export function useElementSize<T extends Element>(
  fallback: { width: number; height: number } = { width: 400, height: 400 },
): [React.RefObject<T | null>, { width: number; height: number }] {
  const ref = React.useRef<T | null>(null);
  const [size, setSize] = React.useState(fallback);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (!r || r.width <= 0 || r.height <= 0) return;
      const next = { width: Math.round(r.width), height: Math.round(r.height) };
      setSize((prev) => (prev.width === next.width && prev.height === next.height ? prev : next));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}
