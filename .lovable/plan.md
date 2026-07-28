
## Scope

Frontend/presentation only. No logic, no backend. Target ≥1024px desktop, no mobile redesign. Change only what visibly differs from the uploaded mockup.

## Fixes

### 1. Social-proof university wordmarks
File: `src/components/landing/SocialProof.tsx`

- Replace long institution names with short wordmarks matching the mockup:
  - `MIT`
  - `STANFORD`
  - `BERKELEY`
  - `CARNEGIE MELLON`
  - `WATERLOO`
- Render each as a single-line JetBrains Mono uppercase label with `tracking-[0.18em] text-muted-foreground/70 text-sm whitespace-nowrap`.
- Keep the 5-column flex row centered under the "Trusted by students at" caption; increase horizontal gap to `gap-14`.

### 2. Feature row vertical dividers
File: `src/components/landing/Features.tsx`

- Wrap the 3 feature columns in a `grid grid-cols-3 divide-x divide-border` container so hairline rules appear between (not around) the columns.
- Add `px-10` inside each column so the icon/text doesn't touch the rules; first column gets `pl-0`, last gets `pr-0`.

### 3. Nav logo graph edge
File: `src/components/landing/Nav.tsx` (logo SVG)

- Add a 1px teal (`stroke-primary`) line segment between the two dots of the algora glyph so it reads as a 2-node graph edge, matching the mockup.
- Keep dot radii and overall glyph size unchanged.

### 4. Hero trust row spacing
File: `src/components/landing/Hero.tsx`

- Tighten the trust row: change gap between `120k+ students`, `480 lessons`, `4.9★` from current spacing to `gap-x-5`, and reduce the teal dot separator size to `size-1`.

## Verification

- Restart-free: HMR picks up the changes.
- Run a Playwright screenshot at `1440x2400` and diff visually against the two uploaded hero mockups. Iterate only if a listed item is still visibly off.

## Not in scope

- Any responsive/mobile work.
- Content, links, or copy changes outside item 1.
- Any changes to hero headline, visualizer card, gamification cards, CTA band, or footer.

## Note to user

Switch the preview device to **Desktop** (button above the preview) — at your current 833px width the hero stacks by design, which accounts for most of the "different from browser" impression.
