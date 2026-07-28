
## Goal

Build the "algora" DSA learning platform landing page as a single, pixel-perfect **desktop-only** page (optimized for medium+large desktop widths, 1280px centered grid) that faithfully reproduces the uploaded mockup — light theme, teal accent, Instrument Sans + JetBrains Mono, hairline borders, warm off-white background.

Scope is UI only (frontend/presentation). No backend, no auth, no interactive logic beyond static visuals.

## Design tokens (added to `src/styles.css`)

- `--background`: `#F7F9F8` (warm paper)
- `--card`: `#FFFFFF`
- `--border`: `#E4E9E7` (hairline)
- `--foreground`: `#0E1513` (ink)
- `--muted-foreground`: `#5B6763` (slate)
- `--primary`: `#0E9C86` (teal)
- `--primary-glow`: `#14B8A6`
- `--primary-tint`: pale teal for badge/CTA band backgrounds
- Radius: 12–16px
- Fonts loaded via `<link>` in `__root.tsx` head: **Instrument Sans** (headlines) + **JetBrains Mono** (code, mono labels)

All colors go through semantic tokens — no hardcoded hex in components.

## Page structure (single route: `src/routes/index.tsx`)

Rebuild the placeholder index into the full landing page. Head metadata: title "Algora — See the algorithm think.", matching description/og tags.

Sections stacked in order, 1280px max centered container:

1. **Sticky top nav** (white, hairline bottom border): teal 2-node graph glyph + "algora" mono wordmark · center links `Learn · Visualizer · Paths · Compete · Pricing` with teal dot separators · right ghost "Log in" + solid teal "Start free".

2. **Hero** (two-column grid):
   - Left: teal pill badge "◆ ALGORITHM MASTERY, GAMIFIED", huge Instrument Sans headline "See the algorithm think." with teal square period, slate subhead, teal solid + ghost outline CTAs, mono trust row "120k+ students · 480 lessons · 4.9★".
   - Right: **Visualizer card** (white, hairline border) containing:
     - Header "Step 4 / 11" + legend (Current/Visited/Unvisited)
     - Binary tree of 8 nodes rendered in **SVG** — node 1 solid teal, nodes 2 & 4 pale teal, rest white with gray border; edges as hairlines
     - Playback bar (pause/play/step icons) + teal speed slider "1.0x"
     - Code editor pane: line numbers, JetBrains Mono Python BFS snippet, line 7 highlighted pale-teal, "Python ▾" selector
     - Explanation card (pale surface) with plain-English dequeue text

3. **Social proof strip**: centered slate mono "Trusted by students at" + row of 5 monochrome university wordmarks (MIT, Stanford, Berkeley, Carnegie Mellon, Waterloo) rendered as styled text/SVG (no image files).

4. **Gamification — "Progress you can feel"**: 4 white cards in a row:
   - Mastery Map (mini SVG skill tree, teal checks / gray locks)
   - XP & Levels (SVG teal progress ring around "Lvl 12", "+40 XP" chip)
   - Streak (teal flame icon, "23-day streak", M–S week row of teal checks)
   - Leagues (mini leaderboard with teal-highlighted "You" row)
   Each card ends with a teal `Link →`.

5. **Feature row**: 3 columns separated by thin vertical rules, each with a 24px teal line icon (Lucide) — "Synced code + visuals", "Step-through debugger", "Spaced-repetition review" + teal "Learn more →".

6. **CTA band**: pale-teal tinted panel, small decorative SVG glyphs left/right, ink headline "Start your first traversal today", solid teal "Create free account", mono slate microcopy.

7. **Footer**: hairline top border, left = glyph + "algora" + "© 2026 Algora", right = 4 mono-labeled link columns (PRODUCT, LEARN, COMPANY, LEGAL) with the exact link lists from the mockup.

## Implementation notes

- Desktop-only fidelity: base styles target ≥1024px. Mobile is not a priority — layout will simply stack without breaking, but no mobile-specific redesign.
- All illustrations (tree, skill tree, progress ring, flame, university logos, glyphs, CTA band decorations) rendered as **inline SVG** for pixel-perfect crispness — no generated bitmap images needed.
- Icons: Lucide (`Play`, `Pause`, `SkipForward`, `Lock`, `Check`, `Flame`, `Code2`, `SlidersHorizontal`, `CalendarCheck`, `ArrowRight`, `ChevronDown`, `Diamond`).
- Componentize per section under `src/components/landing/` (Nav, Hero, VisualizerCard, SocialProof, Gamification, Features, CtaBand, Footer) to keep `index.tsx` clean.
- Buttons use shadcn `Button` with a new `teal` variant mapped to the primary token; ghost/outline variants for secondaries.
- Verify at 1280px and 1440px viewports via Playwright screenshot after build; iterate on spacing/alignment until it matches the mockup.

## Deliverables

- Updated `src/styles.css` (tokens + fonts family names)
- Updated `src/routes/__root.tsx` (font `<link>` tags)
- New `src/routes/index.tsx` composing the sections
- New section components under `src/components/landing/`
- Screenshot verification pass at desktop widths
