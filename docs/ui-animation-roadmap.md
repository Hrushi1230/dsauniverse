# Algora — UI and Animation Redesign Roadmap

Status: **plan only. No code has been changed for this document.**

Evidence rule: every item is tagged
- **[code]** read from source at the cited path, not run in a browser, or
- **[measured]** observed by running something.

At the time of writing, **nothing here is [measured]**. Step 0 exists to change that. Where a claim is only [code], it is a hypothesis to confirm, not a fact.

---

## 1. Goal

A student on a 13" laptop, a 27" monitor, an iPad or a phone opens any practice question and sees an animation that teaches *that* question, where each movement means something (a comparison, a swap, a pointer move, a pop), at a speed they control, with code and explanation in sync.

Out of scope here: auth, billing, legal pages, grading (see `DEPLOYMENT-READINESS.md`).

## 2. What exists today (facts)

| Area | Finding | Evidence |
|---|---|---|
| Where animations live | Only `/algorithms/$slug`. The practice page has none. | [code] `practice.$slug.tsx` never mounts `VisualStage`; `visualizer.tsx` is a static marketing mock |
| Coverage | 13 of 26 algorithms have a module; 6 questions have their own module (binary-search family). Exact per-question totals are not yet reliable. | [code] `engine/registry.ts` |
| Wrong lesson | Many questions play the parent algorithm: islands play BFS on a letter graph; kth-largest plays full quicksort; top-k plays heap sort; four sliding-window questions play a fixed-size window; clone-graph plays plain DFS | [code] `registry.ts`, module inputs |
| Frames available | `array`, `tree`, `graph`, `grid`, `table`. Only `heapSort` emits `tree`; no module emits `grid` or `table`. | [code] `engine/types.ts`, grep of modules |
| Hidden data | `keyvalue` and `log` aux panels are produced but never drawn in the player (Dijkstra distances, heap backing array, window facts, visit order) | [code] `WorkspacePanels.tsx` ~645-775 |
| Motion | Framer-motion tweens pointers, ranges, cell colour, excluded-cell deflate. Tree/graph change colour only; grid has no transitions. | [code] `components/viz/*` |
| Swaps | Probably snap rather than travel (key `${value}#${i}`, `layoutId` only on the pre-swap frame) | [code] `ArrayView.tsx:322-326`, `bubbleSort.ts:160-173` |
| Speed | Tween fixed at 0.35 s; step interval is `900/speed` ms (225 ms at 4x) | [code] `tokens.ts:3`, `useAutoplay.ts:53` |
| Layout | Root `h-screen overflow-hidden`, only `lg:` breakpoints, no `ResizeObserver`; below 1024 px the right column is `w-full shrink-0` | [code] `algorithms.$slug.tsx` 350/525/530, `WorkspacePanels.tsx` |
| Touch | Speed dots 12 px, scrubber thumb 12 px, transport 36 px; Space on a focused button toggles playback | [code] `SpeedControl.tsx`, `StepScrubber.tsx`, `PlaybackBar.tsx`, `usePlayerKeys.ts` |
| Reduced motion | CSS honours the in-app toggle; framer-motion viz reads the OS setting only | [code] `useReducedMotion()` in viz vs `useIsReducedMotion` elsewhere |
| Real strengths | Pointer/range sliding with label collision handling; reserved canvas height; milestone scrubber; pure deterministic frames so back/seek is always correct | [code] |

## 2b. Phase 0 results — [measured]

Chromium via Playwright against `vite dev`, bubble-sort and bfs player pages and `/practice/two-sum`, at five viewports. The throwaway spec was deleted; screenshots were taken but are not kept in the repo.

**Coverage (counted from `problems.ts` + `registry.ts`):**
| | Count |
|---|---|
| Questions with their own module | 6 |
| Questions playing the parent algorithm's module | 15 |
| Questions with no animation ("coming soon") | 35 |
| Total | 56 |
| Algorithms with a module | 13 of 26 |

Of the 15 parent-played, 6 are a fair match (binary-search-classic, linear-search-find-target, bubble-sort-steps, insertion-sort-list, course-schedule, network-delay-time). **9 teach the wrong or a partial thing**: kth-largest-element, number-of-islands, top-k-frequent-elements, clone-graph, merge-sorted-arrays (partial), and the four sliding-window questions (max-consecutive-ones-iii, minimum-size-subarray-sum, longest-substring-without-repeating-characters, best-time-to-buy-and-sell-stock). That is the Phase 4 "fix first" list. "Fair match" is a code-reading judgement, not measured.

**Canvas, player page (`/algorithms/...`):**
| Viewport | Array canvas | Graph canvas | Smallest graph text | Result |
|---|---|---|---|---|
| 1280x720 | 659x102 | 659x186 | 4.5 px | works but cramped; BFS graph is about 150 px wide inside a 659 px canvas |
| 1440x900 | 760x118 | 760x386 | 9.3 px | usable |
| 2560x1440 | 1466x227 | 1466x926 | 22 px | works; text is huge relative to 13 px code |
| 820x1180 | **0x0** | **0x0** | n/a | stage has no size |
| 390x844 | **0x0** | **0x0** | n/a | stage has no size; page shows only code, explanation and properties |

- Confirmed: below 1024 px the visualizer disappears entirely (iPad portrait and phone). Screenshot at 390 px shows header, code, explanation and stats, no animation, and the header actions are cut off at the right edge.
- Page never scrolls at any size (`pageScrolls` false everywhere), so nothing off-screen can be reached. Controls found off-screen: 1 at 820 px, 5 at 390 px.
- The transport/speed/scrubber controls are below 44 px at every size (14 measured elements at desktop, 13 at tablet and phone).
- 4.5 px graph text at 1280x720 is below any readable size. A 720 px-tall screen is common for 13" laptops.

**Practice page (`/practice/two-sum`):** no animation canvas at any size (confirmed). At 390 px the 240 px sidebar takes more than half the screen and the problem text wraps one word per line; 10 controls are off-screen. At 820 px, 7 are off-screen.

**Swap motion (bubble-sort, step where 5 and 1 swap), sampled every animation frame (85 frames over about 1.3 s):**
- The value 5 moves from x=374 to x=423.4 and was observed at **2 distinct positions only, 0 intermediate**. A 350 ms tween at about 65 fps would show many intermediate positions. **Swaps snap.** Confirmed.
- The other swapped value (1) could not be measured: my text matcher also hit same-numbered index labels, so its series is invalid and is not used.

**Autoplay at 4x:** step changes arrive every about 229 ms (gaps 215 to 273 ms) against a 350 ms tween defined in code, so each animation is cut short by the next step. The 350 ms figure is from code, not measured; the 229 ms interval is measured.

**Not measured in Phase 0:** reduced-motion behaviour, touch gestures, keyboard Space-on-button, tree and DP views (no modules exist), real devices. These stay [code] claims.

**Corrections to Section 2:** the earlier "about 28 to 35 questions with no animation" is exactly 35; the layout-collapse and swap-snap hypotheses are now confirmed; no hypothesis was disproved.

## 3. Roadmap

Each phase ends with a report and waits for approval before the next. Phases 2 to 4 change layout, which AGENTS.md rule 1 forbids by default, so they need explicit approval.

### Phase 0 — Measure (no product changes)
Run the player in a real browser at 1280x720, 1440x900, 2560x1440, 820x1180, 390x844 and record: canvas height, smallest rendered font, clipped or unreachable controls, swap cell positions per frame, tween vs step interval at each speed. Recount per-question coverage.
**Done when:** every [code] row above is either confirmed [measured] or struck out.

### Phase 1 — Animation language (design doc only)
For each concept, define the allowed motion and what it must communicate: compare, swap, pointer move, range discard, edge traversal, relaxation, enqueue/dequeue, call-stack push/pop, DP cell fill with its dependencies. Rules to decide in writing: motion must show data movement; duration is a function of speed; forward and reverse differ; reduced motion keeps all information.
**Done when:** one reviewed doc, with a reference tool studied for each concept (VisuAlgo, Python Tutor, Algorithm Visualizer).
**Status:** draft written in [animation-language.md](./animation-language.md), grounded in three papers. The hands-on reference-tool comparison is not done yet (listed as an open item there).

### Phase 2 — Responsive player shell
Breakpoints beyond `lg`; stacked layout on small screens with page scroll; navigation that collapses; a maximum content width on large screens; a guaranteed minimum canvas height; text sized in pixels so it never renders below a set floor; hidden aux panels drawn in flow; touch targets of 44 px; visible shortcut list; the stage mounted on the practice page.
**Done when:** the Phase 0 measurements pass at all five viewports.
**Status — part 1 done (player page), [measured] in Chromium at the same five sizes:**
- Stage visible everywhere: 820 px and 390 px went from 0x0 to 754x754 and 356x356 (graph). No horizontal overflow at any size.
- Short screens (under 820 px tall) scroll instead of squeezing: at 1280x720 the graph canvas went from 659x186 to 659x659 and its smallest text from 4.5 px to 15.9 px. 1440x900 and 2560x1440 keep the fixed-height layout.
- Array text: viewBox now follows the container width (capped at 800), so on a phone the smallest label went from 4 px to 9 px.
- Aux panels and legend sit in the layout flow below 1024 px instead of floating over the canvas.
- Touch: on phones every transport and speed control is at least 44x44 px (speed dots via an enlarged hit area); scrubber 44 px tall; `onPointerCancel` added; Space on a focused button now activates the button instead of toggling playback.
- Checks: typecheck, content validation, lint (0 errors), 553 unit tests, and the 12 existing browser tests all pass.

**Status — part 2 done (practice page), [measured] in Chromium at the same five sizes:**
- New **Visualize** tab beside Description/Hints/Solutions, with its own player store, keyboard shortcuts and explanation. Stepping verified in the browser at all five sizes. Questions with only a parent-algorithm animation show a notice that it is the general technique, not this exact question; questions with none show "Visualization coming soon".
- No horizontal overflow and no off-screen controls at any size. Below 1024 px the page stacks (problem, editor, tests, Run/Submit) and scrolls.
- Sidebar becomes a drawer below 1024 px on the 8 pages that use the collapsible sidebar (practice, practice index/results, leagues, achievements, notifications, mastery map); the menu button opens it, Escape, the backdrop or a link closes it. On 1024 px and up the dead menu button is now hidden; the sidebar is unchanged. Only the shell changed on the other 7 pages, not their content layout.
- Workspace bar: earlier breadcrumbs, timer and XP chip hide on narrow screens; the last crumb truncates.
- Test-case rows wrap on phones; the test list scrolls on desktop instead of pushing Run/Submit off-screen.
- Stage layout reacts to its own width (container queries).

**Status — part 3 done (Visualize tab full width, nothing overlaps), [measured] in Chromium at 1280x720, 1440x900, 2560x1440, 820x1180 and 390x844 on koko-eating-bananas, kth-largest-element, network-delay-time and /algorithms/bfs:**
- Why: the first embed was cramped. The canvas was 418 px wide, the queue panel covered graph nodes, "Auto play" wrapped onto the back arrow, and on Koko the lo/hi labels ran into the status strip.
- On desktop the Visualize tab takes the full width (the code editor hides; your code is kept). Below 1536 px the step narration sits in one card above the stage, with the long explanation behind a "Why?" toggle. From 1536 px it sits in a 340 px reading column beside the stage.
- Aux panels (queue, cost, visited order) sit in a 256 px column beside the canvas from 576 px of stage width, and in a row above it below that. They never float over the drawing. The legend moved into the header row beside the view label.
- Playback bar uses three columns only from 768 px of stage width; below that it stacks, so the controls can't collide.
- Counter labels are split from camelCase ("edgesRelaxed" now reads "edges relaxed").
- Measured at all 20 page×size combinations:
  - 0 controls clipped
  - 0 panels or legend overlapping a drawn cell or node
  - 0 SVG labels outside the canvas
  - no horizontal overflow
  - the practice pane never needs scrolling
- Practice canvas width at 1280x720 went from 336 px to 668 px.

**Status — part 4 done (graph and tree text sized in real pixels), [measured] in Chromium at the five sizes on practice network-delay-time and /algorithms bfs, dijkstra, topological-sort, heap-sort (tree):**
- GraphView and TreeView measure their rendered size. One factor `k` scales each node's glyph (circle, label, state icon, badge, weight pill, stroke) while the layout stays put. The math is in `src/lib/nodeScale.ts` (unit tested) and the measuring in `src/hooks/useElementSize.ts`. The shared glyph is `src/components/viz/NodeGlyph.tsx`.
- Target node label is 14 px, growing to at most 18 px on large canvases. `k` is capped so neighbouring circles always keep a gap, and the viewbox margin grows with `k` so edge nodes are never cut off.
- Node label size, before and after:
  - smallest went from 6 px to 12.1 px (network-delay, 1280x720)
  - largest went from 32 px to 18 px (2560x1440)
  - every other page and size is 14–16.6 px
- Smallest text of any kind is 9.7 px (a badge at 1280x720 on a 207 px-tall canvas, where the spacing cap wins); everywhere else it is ≥11.2 px.
- 0 touching nodes and 0 shapes drawn outside the SVG at all 25 combinations.
- Dijkstra drew every distance twice (badge and a label under the node; same `fmt(d)`). GraphView now skips the label under the node when it repeats the badge. That copy was the one colliding with weight pills on short canvases.

**Still open in Phase 2:**
- At 1280x720 the practice graph canvas is only about 207 px tall, so the network-delay labels stop at 12 px, held there by node spacing. More height would need a smaller header or tabs.
- No maximum content width on very large screens.

### Phase 3 — Motion engine
Stable element identity so swaps travel; node and edge motion for tree/graph; duration tied to speed; direction-aware back-step; one reduced-motion source.
**Done when:** a browser test shows cells moving continuously across a swap and the toggle disables them.

Split into three steps, each reported before the next:
1. Swaps travel, plus one reduced-motion source (done, below).
2. Duration tied to speed; scrub and multi-step jumps snap.
3. Tree and graph motion: heap-sort nodes trade places, edges draw in.

**Status — step 1 done, [measured] by `e2e/swap-motion.spec.ts` (kept in the suite):**
- Why swaps snapped: cells were keyed `value#index`, so a swap unmounted both cells and mounted new ones. `layoutId` sat only on the frame before the swap, and Motion's `layout` animations target HTML, not SVG groups.
- Fix:
  - `src/lib/arrayIdentity.ts` (unit tested) walks a run once and gives every element a stable id. A slot keeps its id when its value stays; otherwise the value takes the id of the nearest unclaimed equal value. VisualStage passes the ids down as a prop.
  - Each ArrayView cell group tweens its own `x`. A moving value arcs: rightward over the top, leftward underneath.
  - Slot index labels stay put while values move between them.
- Measured on bubble-sort's first swap:
  - each swapped cell passes 20 distinct x positions (Phase 0 saw 0)
  - one cell rises about 30 px and the other dips about 30 px
  - only those two cells move
- Reduced motion has one source. The in-app toggle or the OS setting feeds a root `MotionConfig`, and the viz components read `useReducedMotionConfig()`; before, they read the OS setting only. With either setting on, the same swap shows 0 intermediate positions and no arc (both paths tested).
- Sweep of insertion, selection, quick, merge, bubble, sliding window, linear search and heap sort over 40 steps each: no console errors, no duplicate-key warnings, constant cell count.

**Status — step 2 done, [measured] by `e2e/swap-motion.spec.ts`:**
- Rules live in `src/lib/motionTiming.ts` (unit tested): a step's movement takes min(400 ms, 70 % of the autoplay interval); autoplay uses the same interval function, so the two cannot drift. Viz components read the budget from a context (`viz/vizTiming.ts`), staying store-free; VisualStage fills it from the speed setting.
- Measured on a bubble-sort swap: movement ends inside 400 ms at 1x, 315 ms at 2x and 158 ms at 4x (60 ms sampling slack allowed); it still passes through at least 3 positions at every speed.
- Only a single step forward or back animates. Scrub, First/Last, Replay and a new run jump to the finished state. Proven by disabling the rule: the scrub test then fails with 22 intermediate positions.
- The range-discard deflate (binary search) used a fixed 0.18 s stagger; it now staggers inside the step budget.
- Graph, tree, table and aux-panel animations use the same budget and jump rule.

**Status — step 3 done, [measured] by `e2e/swap-motion.spec.ts`:**
- Heap-sort tree: circles stay at their slots; each value is a label token with a stable id (same `arrayIdentity` pass, fed tree labels) that slides between nodes. Measured on the first swap: exactly two values move, each through at least 6 distinct positions.
- Edges (graph and tree, shared `EdgeLine`): the idle line always shows; an edge that turns active, tree or rejected draws its colour from `from` towards `to` (path length 0 to 1, fading in so a directed arrowhead does not appear early). Measured on bfs: overlays seen partway drawn at 3 or more different lengths. Back-step and jumps retract it instantly.
- Not done: nodes appearing or disappearing (no module creates them yet) and the relax "distance counts down" motion; both wait for the Phase 4 modules that need them.

### Phase 4 — Right animation per question
Order by wrongness and teaching value: (1) questions that show a misleading animation, (2) new frame types (linked-list nodes, hash buckets, call stack, dual-array row), (3) trees, DP tables, two-pointers, stacks/queues, linked lists, hashing, union-find.
Each module must be verified against an independent reference over a wide input sweep, and in a browser, before it counts as done.

## 4. Decisions needed from you
1. Approve changing layout (rule 1 in AGENTS.md) for Phases 2 to 4?
2. Phone support: a full learning experience, or "view the animation, practise on desktop"?
3. Should the practice page embed the player, or keep animation on its own page?
4. Which question families come first in Phase 4?
   **Decided: fix the wrong ones first** (islands, kth-largest, top-k, the four sliding-window questions, clone-graph), then new frame types, then the uncovered families.

1. **Decided: approved.** Phases 2 to 4 may change layout, overriding AGENTS.md rule 1 for this work only. Each phase still needs its own go-ahead.

2. **Decided: full experience on phones.** Animation, code, explanation and practice must all work at 390 px. Phase 2's acceptance check at 390x844 covers the whole learning flow, not just viewing.

3. **Decided: embed the player on the practice page** (a "Visualize" tab beside the problem), so each question shows its own animation without leaving practice.

All four decisions are made. Next action: Phase 0 (measure), which needs your go-ahead to start.

## 5. Risks
- Redesign breaks the marketing page's design parity with `docs/desgin.md`.
- Per-question modules are the largest cost; the count of questions needing one is not yet firm.
- Hidden tests and animations ship in the client bundle; this is acceptable for learning, not for rankings.
