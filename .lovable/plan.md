## Goal

Make the design system a single source of truth: every token you listed becomes a real Tailwind utility (`bg-paper`, `text-ink`, `text-slate`, `bg-tint`, `text-accent`, `border-hairline`, `shadow-2`, `bg-viz-active`, …), plus the `.t-*` type scale and a global reduced-motion rule. No page or component is touched.

## One deviation you should know about

Your prompt assumes Vite + react-router-dom + `tailwind.config.ts` + `src/styles/tokens.css`. This project is TanStack Start with **Tailwind CSS v4**, where there is no `tailwind.config.ts` at all — theme tokens are declared in CSS via `@theme`. Creating a config file would be silently ignored, and a second `tokens.css` would fragment the source of truth. So the tokens go into the existing `src/styles.css` (which already holds the current palette). Everything you asked for still works exactly the same at the class level. Router/stack untouched.

Fonts are already correct: Instrument Sans + JetBrains Mono are preconnected and loaded in the root head, and mapped to `font-sans` / `font-mono`.

## Changes

**1. `src/styles.css` — `:root` token block (extend, keep existing shadcn vars)**
- Brand: `--paper`, `--card`, `--hairline`, `--ink`, `--slate`, `--slate-soft`, `--accent`, `--accent-strong`, `--highlight`, `--tint`
- Semantic: `--warning`, `--warning-tint`, `--error`, `--error-tint`
- Radii: `--radius-sm 8px`, `--radius 12px`, `--radius-lg 16px`, `--radius-xl 24px`
- Shadows: `--shadow-1/2/3` exactly as specified
- Visualization states: all 14 `--viz-*` tokens (idle, active, visited, frontier, found, excluded, compare + their ink colors, edge, edge-active)

Existing shadcn variables (`--background`, `--primary`, `--border`, …) stay and are re-pointed at the new tokens where they already match, so current screens render identically.

**2. `src/styles.css` — `@theme inline` mapping**
- `--color-paper/card/hairline/ink/slate/slate-soft/accent/accent-strong/highlight/tint`
- `--color-warning`, `--color-warning-tint`, `--color-error`, `--color-error-tint`
- `--color-viz-*` for every visualization state
- `--radius-*` aligned to 8/12/16/24 and `--shadow-1/2/3` so `shadow-1`, `shadow-2`, `shadow-3`, `rounded-lg`, `rounded-xl` are real utilities

**3. Type scale utilities** (`@utility`, the v4 equivalent of `@layer components`)
- `.t-display` — clamp 2.5rem→4rem, 600, tracking-tight, text-balance
- `.t-h1` 2.25rem/600 · `.t-h2` 1.75rem/600 · `.t-h3` 1.25rem/600
- `.t-body` 1rem/400/leading-relaxed · `.t-small` 0.875rem
- `.t-mono-label` 0.75rem mono 500 uppercase tracking 0.08em, slate

**4. Reduced motion** — global `@media (prefers-reduced-motion: reduce)` collapsing all animation/transition durations to `0.01ms` and disabling scroll-behavior smoothing.

**5. Base layer** — body gets `bg-paper text-ink font-sans antialiased` with relaxed body leading; the `bg-paper` background is applied at the `html` element level too (this stack renders `<html>` from the root route, so it's set in the stylesheet rather than a hand-edited class attribute — same result, no route file edit).

## Acceptance

- App still renders every existing route unchanged (spot-check `/`, `/dashboard`, `/settings`).
- `bg-paper`, `text-accent`, `border-hairline`, `bg-viz-active`, `shadow-2`, `font-mono`, `.t-display` all produce correct output.
- No component or page file modified.
