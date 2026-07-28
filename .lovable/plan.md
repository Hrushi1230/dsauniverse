## Scope

Frontend-only fixes to `src/routes/index.tsx` so the desktop hero and social-proof strip match the uploaded mockup pixel-for-pixel at ≥1280px viewports. No logic, no backend, no mobile changes.

## Issues observed vs. the mockup

1. **Hero headline overlap / oversize.** `See the algorithm think.` is set at 92px, which forces "algorithm" to wrap awkwardly and visually overlaps the visualizer card at 1280–1490px viewports. The mockup uses a smaller, tighter display size (~72px) with clean 3-line stacking and a small teal square period.
2. **University row shows only text wordmarks.** The current row prints "MIT / STANFORD / BERKELEY / CARNEGIE MELLON / WATERLOO" in mono text. The mockup shows the actual institutional lockups (MIT seal + "Massachusetts Institute of Technology", "Stanford University", "Berkeley UNIVERSITY OF CALIFORNIA", "Carnegie Mellon University" with the shield, "UNIVERSITY OF WATERLOO" with the shield) in monochrome grayscale.
3. **Hero column ratio** favors the right card too heavily (`1fr / 1.05fr`) which starves the headline column and contributes to the wrap/overlap. Mockup is closer to `1.05fr / 1fr` (text column slightly wider or equal).

## Fixes

### A. Hero (`Hero` component, ~lines 271–312)
- Column ratio: change grid to `grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-16`.
- Headline size: `text-[72px] leading-[0.98] tracking-[-0.025em]`, keep three explicit lines (`See the` / `algorithm` / `think.`).
- Period square: keep teal `bg-primary`, size `h-3.5 w-3.5`, aligned to the baseline of "think".
- Subhead: cap at `max-w-[420px]`, size unchanged.
- Left column top padding reduced to `pt-2` so the badge aligns with the top of the visualizer card.

### B. Social-proof logos (`SocialProof` component, ~lines 315–334)
- Replace the text wordmark array with 5 inline monochrome SVG lockups sitting on the paper background (no card, no box), rendered in `text-muted-foreground` with `opacity-70` and `h-9`:
  - MIT: the three-bar seal + "Massachusetts Institute of Technology" stacked wordmark.
  - Stanford: serif "Stanford" over mono "University".
  - Berkeley: script "Berkeley" over "UNIVERSITY OF CALIFORNIA".
  - Carnegie Mellon: shield + "Carnegie Mellon University".
  - Waterloo: shield + "UNIVERSITY OF WATERLOO".
- All SVGs are hand-authored (no external assets, no image files), using `currentColor` so they inherit the muted slate tone.
- Row: `flex items-center justify-center gap-16`, caption "Trusted by students at" unchanged.

### C. No other section touched
Visualizer card, gamification, feature row, CTA band, footer are already correct against the mockup and stay unchanged.

## Verification

- HMR reload.
- Playwright screenshot at 1440×2400 desktop viewport; compare against the uploaded mockup for: (i) headline no longer overlapping the visualizer, (ii) five university lockups visible and evenly spaced with recognizable shapes.

## Not in scope

- Mobile / tablet layouts.
- Any content, copy, or interaction change outside items A and B.
- Switching to real logo image assets (kept as inline SVG lockups to stay license-safe and pixel-crisp).
