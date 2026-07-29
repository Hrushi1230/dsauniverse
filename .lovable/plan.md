## Goal

Add a new pixel-perfect desktop `/visualizer` page matching the uploaded mockup — a deep dive into Algora's visualizer product with a Quicksort hero demo, three feature detail rows, an algorithm grid, a stats strip, CTA band, and footer. Desktop-only (≥1280px), same light theme and design tokens as the landing page.

## New route

Create `src/routes/visualizer.tsx` with its own `head()` (unique title/description/og). Wire the nav "Visualizer" link on `/` to `<Link to="/visualizer">`.

## Page structure (top → bottom)

1. **Nav** — reuse the existing sticky nav (extract to `src/components/site-nav.tsx` and `site-footer.tsx` so both routes share them). Active link "Visualizer" gets teal underline.

2. **Hero (centered)**
   - Pill badge `◆ THE VISUALIZER` (teal on tint).
   - Ink headline `Watch every step.` / `Understand every line.` with teal square period.
   - Slate subhead: "See state change in real time — the graph, the code, and the explanation always stay in sync."
   - Buttons: solid teal `Try the demo` + ghost `See supported algorithms`.

3. **Big demo card** (white, hairline border, ~1180px wide) with 3 callout labels floating above (`current comparison`, `step 6 / 14`, `active line`) connected by dashed guides.
   - Left panel: **Quicksort (Lomuto Partition)** bar chart — 9 vertical bars with values `8,3,7,4,2,6,1,5`, teal-filled bars at indices 3 and 6, a `Pivot (index 8) 5` chip top-right, curly `swap` bracket over the two teal bars.
   - Center panel: **Code (Python) ▾** editor — 11 lines of `partition()` function with line 8 highlighted (pale teal row + teal arrow marker).
   - Right panel: **Explanation** — plain-English paragraph about the swap.
   - Bottom strip inside card: transport controls (`⏮ ◀ ⏸ ⏭`), teal step timeline with nodes `1 4 6 8 10 14` (6 active), Speed slider `1.0x`.

4. **Three feature rows** (each: icon left, text middle, visual right OR text left, visual right — alternating). Thin hairline divider between.
   - **Step, rewind, and replay** — arrow icon; visual = transport controls + timeline.
   - **Code stays in sync** — visual left (mini BFS tree + code snippet), text right.
   - **Explain-as-you-go** — chat-bubble icon; visual = an Explanation card with BFS text.

5. **Every algorithm, visualized** — centered heading + 2×5 grid of white cards with teal line icons and labels: BFS, DFS, Dijkstra, **Quicksort** (Featured chip), **Merge Sort** (Featured), Binary Search, DP Table (Pro), Union-Find (Pro), Heap, And more.

6. **Stats strip** — one pill-shaped card, three columns divided by hairlines: `</> 60+ algorithms`, `📖 480 lessons`, `★ 4.9 average rating` (icons as teal line SVGs, no emoji).

7. **CTA band** — pale teal panel: left decorative browser-mockup icon, center `See it move. Start free.` + teal `Create free account` + mono line `No credit card. Reduced-motion friendly.`, right a dashed flag/path illustration.

8. **Footer** — reuse existing footer.

## Implementation notes

- All illustrations are hand-authored inline SVG using `currentColor` and design tokens (`text-primary`, `text-muted-foreground`, `border-hairline`). No image files, no emojis.
- Container: `max-w-[1280px] mx-auto px-8`. Section vertical rhythm: `py-24` between major sections, `py-16` inside cards.
- Typography: Instrument Sans for headings (`text-[64px] leading-[1.05] tracking-[-0.02em]` for hero), JetBrains Mono for labels/badges/code/stats.
- Callout guides above the demo card: absolutely-positioned rounded pill labels with `border-hairline`, connected via 1px dashed vertical lines to the target panels.
- Bar-chart heights derived from values, teal fill for indices 3 & 6, gray-100 fill for others, mono index labels below and value labels inside bars.
- Code editor: reuse the syntax-highlight pattern from `index.tsx` (`Kw`, `Fn` helpers) — extract to `src/components/code-block.tsx` to share.
- Timeline component: reusable `<StepTimeline nodes={[1,4,6,8,10,14]} active={6} />` used in the hero card and the "Step, rewind, and replay" row.
- Desktop-first — no responsive breakpoints below `lg`; matches the landing-page approach.

## Verification

- Build + typecheck run automatically.
- Playwright screenshot at 1440×2400; compare against the uploaded mockup for: hero copy, three floating callouts positioned over the demo card, bars/pivot chip, code line-8 highlight, feature rows, algorithm grid with Featured/Pro chips, stats strip, CTA band, footer.

## Out of scope

- Any interactive playback logic — the visualizer is a static, pixel-accurate composition (same approach as the landing hero).
- Mobile/tablet layouts.
- Backend, data, or auth.
