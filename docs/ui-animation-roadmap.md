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

**Status — part 5 done (learning layout: the animation is the biggest thing), [measured] on bubble, binary search, dijkstra, merge, heap sort and bfs at the five sizes:**
- Why: an audit at 1440x900 showed the array only about 250 px wide in a 760 px panel, graphs about 174 px tall, the Explanation panel's cards sliced in half, and the sentence explaining each step far from the animation.
- The current step's sentence is now a larger card directly under the animation (step number, "Why?" for the longer text, space reserved for two lines so the canvas does not jump). Practice shows the same card, with its "general walkthrough" notice beside the step number; its separate strip and side column are gone.
- The Explanation panel is removed from the right column, so the Code/Input/About panel takes the full height and nothing is cut. Its static "Why?" and "Where it is used" text already lives in About.
- Short array rows scale up to fill the panel (up to 2.2x, bounded by about a third of the screen height so controls stay in view). Bars are unchanged.
- Controls compacted: the "Auto play" text button was a duplicate of the big Play button and is gone; speed, transport and step caption share one row from 576 px of stage width. Properties strip and page spacing tightened.
- Measured, 6 visualizers x 5 sizes: 0 clipped controls, 0 drawn shapes under the sentence card or the stage header, no horizontal overflow. Graph canvas at 1440x900 went from 174 px to 348 px tall; array canvas from 198 to 273 px and the cells from 46 to about 74 px wide. At 2560x1440 the graph is 888 px tall.
- Known limits: at 1280x720 the transport row sits 24 to 60 px below the fold (the page scrolls slightly); graphs are bounded by canvas height, so on a wide stage they leave empty side space.
- Found while auditing: **merge sort wrote into the same row it was reading**, so after the first write the cells marked "comparing" no longer held the values the narration named. Fixed (below). Dijkstra's weight pills sitting on distance badges: fixed (below).

**Status — ten questions done in one batch (2026-12-26, at the owner's request):**
- Three new scenes. **Strip** (`stripLayout.ts`, `StripScene.tsx`): longest-substring, two-sum, valid-palindrome, valid-parentheses. **Rain basin**: trapping-rain-water. **Chain** (`chainLayout.ts`, `ChainScene.tsx`): reverse-linked-list, middle-of-linked-list, merge-two-sorted-lists, linked-list-cycle, remove-nth-node-from-end.
- longest-substring was playing the wrong lesson (fixed-size window); the other nine had no animation.
- Checked: independent oracles compare every frame, sentence and readout with the input (`stripQuestions`, `trappingRainWater`, `listQuestions`, `sceneQuestions` tests); every JavaScript listing is run against the question's own tests; `questionSceneLayouts` proves nothing overlaps on 12 canvas sizes. 25 bugs were planted in copies: 24 caught at once, the last (a tie announced as a new best) led to a stricter test.
- Found by looking, not by tests: "ruled out" and "still possible" were the same grey (now dashed, in the key too); rain water and settled ground were too alike (ground is now hatched).
- Input limits so text stays at 12 px or more on a 290 px canvas: 12 letters, 10 numbers, 16 palindrome characters (so "A man, a plan, a canal: Panama" cannot be played), 12 brackets, 12 columns, 6 or 7 list nodes.
- A module can now state its own `cost`, shown in the properties strip instead of the parent's. Set for valid-parentheses, best-time-to-buy-and-sell-stock, max-consecutive-ones-iii and minimum-size-subarray-sum; the other question modules have not been reviewed for this.
- Not checked: real touch devices, a screen reader.

**Status — module 6 done, max-consecutive-ones-iii (own module, variable window with a flip allowance):**
- Was playing the parent sliding-window module (a fixed-size window of size k), which teaches a different idea. Now the real algorithm: pointer R adds one cell per step; the window may hold at most k zeros; when it would hold more, L leaves one cell per step until it is legal again; then a separate "record" step compares the window with the best so far. Cells show a 1 in the window (green), a 0 in the window (yellow, "needs a flip"), cells L has left behind (grey) and cells not reached yet (white); the last frame lights the longest window. Beside the array a "Flip allowance" panel shows window length, best so far and "zeros in window" against "allowed" (turns red with a cross while over). Counters: expansions, shrinks, windows checked. Inputs: up to 20 zeros and ones, and k from 0 to n. Five presets (textbook, the statement's longer example, k = 0, k = n, all zeros).
- Verified against an independent oracle (prefix sums of zeros, then every window [i, j] with at most k zeros): every binary array of length 1 to 8 with every k (4,096 runs) plus 500 random arrays of length 9 to 20 (4,596 runs, 46 s); both statement examples (6 and 10). Per frame the window is read back out of the cell colours and checked against a recount: zeros in the panel, the length, the L and R pointers and the bracket all agree; each step changes exactly one thing (R +1, or L +1 only while the window was illegal); L stops as soon as the window is legal (one cell further left would not be); the best bracket is a legal window that never passes R, only moves on a record step that really improves it, and equals the brute-force best of everything seen so far; narration cell numbers, values, counts and allowances are the real ones; code lines resolve in js, ts and py. Branch counters assert the sweep really hit over-allowance, shrink, improve, keep and empty-window cases. `src/engine/__tests__/maxConsecutiveOnesIII.test.ts`.
- Mutation checks, each caught: allowance off by one, best updated on a tie, a zero drawn as a 1, L pointer one cell off, best bracket one cell short, shrink code line swapped, R pointer one cell behind, budget shown as k + 1 (the last three on the first version, the first five re-run on the final code). One more mutation (a leaving zero not lowering the count) loops forever; a run that hangs is not a caught run, so it is not counted.
- Found by looking: (1) with two brackets the lower bracket's caption "window" sat on the upper bracket's line, so the window bracket is unlabelled while a best bracket is shown (the L and R pointers mark it) and labelled only when it is alone; (2) on a phone the pointers "left" and "right" on neighbouring cells overlapped, so they are now "L" and "R", introduced in the first sentence. Measured at 1440x900, 1280x720 and 390x844 (steps 5, 13, 41 and the last): 0 overlaps, 0 under the sentence card, no clipped controls, smallest text 15 / 12 / 12 px, cells 58 / 47 / 21 px wide (11 values), no page errors.
- Known limits, not fixed here because they are shared UI: the player footer prints the unlabelled bracket as "range: n" and truncates on a phone; at 390 px a 19 to 20 value input has cells about 10 to 14 px wide.
- A shared `src/lib` helper was deliberately not created: the only thing the next three window questions would share is a two-line bracket builder, and their states and panels differ; extract it when a second module needs the same lines.

**Status — audit round on minimum-size-subarray-sum (module 7), [measured]:**
- Process: builder agent, then a separate verifier agent, then a UI auditor agent (about 40 screenshots at five sizes and four presets). Verifier: about 1.78M inputs against its own O(n^2) oracle (every array of 1..4 up to length 8 with every target, plus random up to 16 and extremes), no wrong answer; 8 of its own mutations, 7 caught by the builder's committed test. The builder's swapped-in local `expect` was read and proven to throw.
- Defects found and fixed: (1) on the last frame every cell outside the shortest window was painted "left behind by L", which was false (cells to the right were never passed; when no window reaches the target it claimed all cells); those cells are now plain and the legend entry is "Outside the window"; (2) the never-reached final frame showed a leftover window in the panel while the drawing showed none; the panel now says "window length: none, shortest window: 0, all cells together 8 / target 11"; (3) the verifier's surviving mutation, a "shrinks" counter bumped twice, was not caught; the test now asserts each counter moves by exactly 1 and only in its own phase (mutation re-run: caught); (4) the side panel's total showed red with a cross on most steps (a sum below the target is normal progress); the cost panel total has an optional `progress` mode (neutral until reached, then green with a tick), used only by this module, plus a screen-reader sentence ("still below the target").
- Layout fixes (shared): the footer range text may wrap instead of being cut off (820 px); the sentence card has a small top margin so the side panel no longer sits 5 px above it at 1280x720; the Example select no longer pokes out of the card on a phone; the side-panel column fades at its bottom edge only when it really overflows (measured, not CSS-guessed; my first CSS-only version dimmed a panel that fit).
- Re-audited at 1280x720 after the shared changes: koko-eating-bananas, max-consecutive-ones-iii, top-k-frequent-elements, clone-graph, kth-largest-element, merge-sorted-arrays: 0 shapes under the sentence card, 0 footer overlaps, drawing top edge stable. This module: top edge constant at all five sizes, cells 81 / 57 / 43 / 129 / 58 px.
- Still open: phone controls below the fold (Next at about y=1120 on 844 px for this module); a 10-value input at 390 px becomes a bar chart whose bracket sits detached above the bars and whose digits are about 9 px; the "reached target" cells carry the global magnifier icon (icons are per state, not per question); the stage keeps spare vertical space at 1440x900 (drawing not vertically centred); Koko and Clone Graph panels need scrolling at 1280x720 (the fade shows it).

**Status — audit round on max-consecutive-ones-iii (shared fixes, [measured] at five sizes plus five other modules):**
- Process: builder agent built it, a separate verifier agent re-checked it with its own oracle (about 24,600 runs, 7 new deliberate bugs caught), and a UI auditor agent read 20 screenshots. The auditor found issues no automated check had.
- Fixed in the module: cells left behind use `visited` instead of `excluded` (which stopped a meaningless "CANDIDATES" ribbon); the zero that pushes the window over the allowance turns red until L fixes it; the last frame keeps the same side-panel rows so the drawing does not jump; a blank k is now an error.
- Fixed in shared code: the legend lists the run's whole vocabulary and dims what is not on screen (stable height; `runLegendRows`, unit tested); the "Array view" pill is gone (screen-reader text only) which gave the legend a full row; side-panel text 11 to 12 px; counters wrap instead of overlapping; unlabelled ranges no longer print "range: n" in the footer; arrays are sized to the real canvas area as well as the screen height; practice-page graphs are bounded by their stage; the side-panel column fades at its bottom edge when it scrolls; the practice Visualize tab has an "Example" dropdown in the sentence card (no extra height) so a student can try the textbook, worst and edge presets.
- Measured: drawing top edge stable across steps at all five sizes; footer overlaps 0; shapes under the sentence card 0 at 1280x720 for six modules; array cells 47 px (this module), 45 (top-k), 39 (merge-sorted-arrays), 65 (kth) at 1280x720.
- Still open (recorded, not hidden): on a phone the playback controls are below the fold for tall stacks (needs sticky controls); 20-value inputs give about 14 px cells at 390 px (needs a scrolling or two-row array); at 1280x720 Clone Graph's second side panel needs scrolling (it fades to show that); the stage keeps spare vertical space at 1440x900 (drawing not vertically centred); the in-window zero's icon is a magnifier (icons are global per state).

**Status — module 7 done, minimum-size-subarray-sum (own module, variable window over a running sum):**
- Was playing the parent fixed-size sliding window. Now the real algorithm: R adds one cell per step; while the window sum is at least the target, a "record" step compares the window length with the shortest so far, then a "shrink" step has L drop one cell; when the sum is short again R moves on. The window's colour is the verdict on its sum (green while short, yellow once it reaches the target), left-behind cells are `visited`, the last frame lights the shortest window. A "Window sum" panel shows window length, shortest so far and window sum against target, with the same rows on every frame (including the last). Two brackets (shortest so far, and the window, labelled only while it is alone). Counters: expansions, windows checked, shrinks. Inputs: up to 16 whole numbers 1 to 99, target 1 to 9999. Five presets (textbook, shrinks several times, needs every cell, one cell is enough, never reached).
- One small shared change: the cost panel's total accepts an optional `budgetLabel` (default "allowed", so every other module is unchanged); here it says "target", because "allowed 7" would be false for a sum that must reach 7. Re-audited at 1280x720: koko-eating-bananas, max-consecutive-ones-iii, kth-largest-element, top-k-frequent-elements, merge-sorted-arrays: 0 clipped, 0 under the sentence card, no overflow. Pre-existing and untouched: kth-largest's drawing top edge moves 42 px between steps; merge-sorted-arrays' smallest text is 10 px.
- Verified against an independent oracle (prefix sums, every window [i, j]): every array of values 1 to 4 up to length 7 with every target from 1 to sum+1 (386,434 runs incl. 500 random arrays of 8 to 16 values; about 4 minutes; the committed test defaults to length 6 for speed, `SWEEP_LEN=7` for the full one). Per frame the window is read back out of the cell colours: sum, length, L, R, brackets, panel and the narration's cell numbers and values all agree; L shrinks only while the sum is enough and each expand starts from a window below target; best only changes on a strictly shorter record; branch counters (improved, kept, ties, shrinks still enough or short, expands short or enough) show every branch ran. `src/engine/__tests__/minimumSizeSubarraySum.test.ts`. The sweep uses a tiny local `expect` because vitest's costs hours at this size.
- Mutation checks, each caught (7): `sum > target` in the loop, a tie replacing the best, window colour using `>`, L pointer one cell off, narrated sum off by one, best bracket one cell short, shrink code line wrong.
- Found by looking (1440x900, 1280x720, 390x844, 2560x1440, 820x1180, steps 3, 8 and last): drawing top edge constant at all five sizes; 0 overlaps; cells 81 / 57 / 43 / 129 / 58 px; smallest text 21 / 14 / 12 / 34 / 15 px. Not fixed (shared or inherent): the "reached target" yellow cells carry the global magnifier icon; the window sum shows red with a cross whenever it is below target, which is most steps; on the last frame "window length" and "shortest window" show the same number; at 1280x720 the legend wraps to two rows and the cells are 57 px wide.

**Status — module 5 done, merge-sorted-arrays (own module, in-place merge from the back):**
- Was playing the parent merge sort (two halves into a buffer), which is a different algorithm from this question. Now the real one: nums1 sits in the top row exactly as it is in memory (spare slots shown as the zeros they are, dimmed "free to overwrite"; slots already finished marked final), nums2 sits underneath, and `p1`, `write` and nums2's `p2` move from the back. Each step either compares the last unmerged values or writes the bigger one (ties take nums2) into the last free slot. The setup detail explains why going backwards never overwrites an unread value. Counters: comparisons, writes. Inputs are two sorted lists (each up to 8, either may be empty).
- Verified against an independent oracle (concatenate and sort): every pair of sorted arrays over the values 0 to 3 with up to 4 elements each (4,899 runs) plus 200 random pairs; the test asserts the tie branch really ran. Per frame: the unread part of nums1 is never overwritten (the property the question is about), the free slots always equal the unread nums2 values, everything after `write` already equals the final merged value for its slot, the value written is the bigger one with ties going to nums2, the highlighted source cell matches the sentence, nums2 itself never changes, and counters and code lines are valid. `writes` is checked against `m + n - (nums1 values <= nums2's smallest)`, derived from sorted order. `src/engine/__tests__/mergeSortedArrays.test.ts`.
- Mutation checks, each caught: ties taking nums1, p1 skipping a value, write never moving, free slots drawn as unread, a wrong value written. (A sixth, p1 never moving, makes the algorithm loop forever; a deliberate-bug run that hangs is a failed run.) My first expectation for `writes` was wrong (it counted only nums2 moves); the oracle was corrected from sorted-order reasoning rather than from the module.
- Found by looking: the top row had no label, so a student saw an unlabelled row above "nums2". It now carries a "nums1" bracket. Measured at 1440x900, 1280x720 and 390x844 (steps 1, 3, 9): 0 overlaps, 0 under the sentence card, smallest text 12 px, cells 61 / 48 / 43 px wide, no page errors. The legend now also reads the second row's colours (shared change, with a unit test), and I confirmed merge sort's and top-k's legends stay true.
- Note on process: the project's new builder/verifier/auditor agents are not visible to a session that started before they were created, so this module was built by following the same skill directly.

**Status — module 4 done, clone-graph (own module, DFS with a copy map):**
- Was playing a plain DFS visit with no copying. Now the real algorithm: each node is cloned once and recorded in a map before its neighbours are visited; reaching an already-copied node hands the existing copy back (flashes green, "Copy already exists, reused"), which is what stops a cycle going round forever; each copy's neighbour list grows as calls return. Beside the graph, a "Copies built so far" panel shows every original-to-copy pair with its neighbour list, and a "clone(...) calls waiting" panel shows the recursion path. A node is yellow while its copy exists but is still linking, green once finished; an edge turns solid when both copies list each other. Counters: copies, reuses, links. Input: an undirected edge list and a start node (weights, self-loops and unknown starts are rejected).
- Verified against an independent iterative deep clone: every graph on 2 to 5 nodes (all edge subsets, which includes disconnected ones) with every start node, over 3,000 runs. Per frame: a node is badged with its copy exactly when the map holds it, copies are only added (one per create step) and lists only grow, no node is on the call stack twice, each link step adds exactly one real neighbour and the narration names it, an edge is drawn solid exactly when both lists hold it, counters equal the true number of copies, links and reuses (links = sum of degrees, reuses = sum of degrees minus copies plus one), and the finished neighbour lists equal the original's, in order. `src/engine/__tests__/cloneGraph.test.ts`.
- Mutation checks, each caught: a link adding the wrong node, finished nodes never turning green, an edge drawn solid after one side, a doubled link counter, the start node cloned twice; the edge and link mutations were re-run after the test was revised.
- Found by looking, not by the sweep: the call-stack chips overflowed (`clone(1)` is wider than a chip), half-linked and finished edges looked identical, and the reuse flash was red (reads as an error when it is the good case). Fixed: chips carry just the node, the stack panel is titled clone(...) calls waiting, only finished edges are solid, and reuse is green.

**Status — module 3 done, top-k-frequent-elements (own module, count then pick):**
- Was playing heap sort on the input, which neither counts nor ranks by frequency. Now: the input row stays on screen the whole time. Counting fills a second row underneath, one number per cell (the occurrence number so far), with a "Count of each value" panel beside it; then every cell shows its value's total, and k rounds each scan the remaining counts for the highest, lighting up every cell of the winning value. Ties go to the value that appeared first. The detail text names the heap and bucket alternatives. Inputs: up to 16 whole numbers and k (k above the number of different values is rejected).
- Reuses the output-row frame from the merge sort fix, so no new renderer.
- Verified against an independent tally (plain object, sort by count then first appearance): every list over 4 values up to length 6 with every valid k (over 5,000 runs) plus 200 random lists up to 16. Per frame: the input row never changes, the number under each counted cell is that value's true occurrence number, the panel equals a recount of the prefix, totals are the real totals, a winning value is lit on every one of its cells and stays a winner, every winner's count is at least every non-winner's, narration counts are the real counts, counters only rise, code lines valid in all three languages. `src/engine/__tests__/topKFrequent.test.ts`.
- Four mutation checks, each caught: picking the lowest count, ties going to the later value, an off-by-one occurrence number, winners lit on only the first cell. (An early version of one assertion was a no-op; it was replaced with the real invariant before the mutations were run.)
- Found by looking: the legend said "Not counted yet" while picking; now "Not used yet". The height bound on zoomed arrays is 0.31 of the screen for two-row drawings (0.28 for one row), which measured clear of the sentence card at 1440x900, 1280x720 and 390x844.

**Status — module 2 done, kth-largest-element (own module, quickselect):**
- Was playing a full quicksort that sorts everything. Now quickselect: the answer's slot is `n - k` (a red "target" marker shows the arithmetic); each round partitions around the last value, then throws away (greys out) the side that cannot contain the target slot, until the pivot lands exactly on it or one cell is left. The window label shows how many cells remain. Counters: partitions, comparisons, swaps. Inputs: up to 16 numbers and k (repeats allowed; k above the count is rejected with a plain message).
- Verified against an independent full sort: every permutation of 1 to 5 values with every k, plus 300 random lists with many repeats. Per frame: always a permutation of the input, the target slot is never thrown away, the window only shrinks, thrown-away cells never change, a cell drawn "in its final slot" really holds that sorted slot's value, the pivot's left side is strictly smaller and its right side not smaller, the narration names the right value, slot and direction, counters only rise, code lines valid in all three languages. The test is `src/engine/__tests__/kthLargest.test.ts`.
- Mutation checks, each caught by the test: partition using `<=`, keeping the wrong side, an off-by-one target slot. The test itself caught a real inconsistency while being written (the pivot was drawn as active after being thrown out of the window).
- Found by looking: the range bracket's ticks ran through the index numbers of every array visualizer. The bracket sits 4 units higher with shorter ticks (all array views; measured 0 bracket-on-digit overlaps at 1440x900 and 1280x720). Zoom height bound lowered from 0.32 to 0.28 of the screen so the "target" note clears the sentence card on a 720 px screen.

**Status — Dijkstra label overlap fixed, [measured]:**
- Cause: each weight pill sat at the exact midpoint of its edge, so on a short edge (B-D, 24 layout units) it landed on a node's distance badge.
- Fix: `src/lib/edgeLabels.ts` (pure, unit tested) slides each pill along its edge to the nearest spot clear of every node circle, badge and other pill; when no spot on the line is clear it sits just beside the line, on the side away from the badges. Obstacles assume the worst case for every node, so a pill never moves between steps. The small state icon is a soft obstacle (it is drawn on top and the digits stay readable).
- Measured by stepping every Dijkstra preset at 1440x900 and 1280x720 (144 frames): pill-on-badge collisions went from 54 to 0, and screenshots at both sizes show the "10" and "14" apart. BFS, DFS and topological sort have no weight pills, so were not affected.
- Limit: on the shortest edges at the largest glyph sizes there is less clear space than a pill needs, so a pill can graze a node's state icon.

**Status — merge sort fixed (dual-row frame), [measured by execution]:**
- New optional `ArrayFrame.buffer` (an output row under the main one; each value knows the main-row cell it came from) and `reserveBuffer` (so the canvas does not grow when the first output value appears). During a merge the main row is left alone, so both runs stay readable, with `i` and `j` marking the two fronts; each step copies the smaller front into the output, and the value travels down from its source cell. When the output is complete it is copied back over the run.
- Verified against an independent merge: all permutations of 1 to 6 values plus 300 random lists with many duplicates. Per frame: the main row is untouched while merging, every output value equals the value in the cell it names as its source, the output equals the true merge so far, the source cell on a tie is the left run's (stability), the narration names the values really in the taken and compared cells, counters only rise, code lines valid in all three languages. The test is in `src/engine/__tests__/mergeSort.test.ts`.
- The test first passed under a deliberate bug (a tie going to the right run) because its reference never ran on merge frames; that was fixed and the bug is now caught, which is how the check was proven.
- Browser, 1440x900 / 1280x720 / 390x844: nothing drawn under the sentence card, smallest text 12 px or more, no runtime errors.

**Status - scene pilot done, container-with-most-water (first scene-style animation, water tank), [measured]:**
- Was: no animation. Now: own module (3n-2 steps: setup, then measure / record / move per round, then done), walls proportional to height, water to the shorter wall, `width x level = area` gauge, dashed best outline, tie rule "move L".
- Proof: 97,650 exhaustive arrays (values 1..5, length 2..7) plus 1,500 random up to 16 against a brute-force all-pairs oracle, per-frame sentence/screen checks; 8 mutations caught (max for min, taller wall moves, tie to the right, ties replace best, width off by one, counter, state swap, first not recorded). Layout property sweep over 12 widths x 5-8 heights x n=2..16 (over 20,000 layouts): 0 overlaps, 0 escapes, text >= 12 px; 5 layout mutations caught.
- Found by looking: the sentence card covered the drawing at 1280x720 (fixed min-height); gauge floated off the plot; tablet drawing too flat. Five viewports read, drawing top edge stable across steps at all of them.
- Not verified: real touch devices; screen-reader output of the SVG label.
- Round two after the independent audit: width and level are drawn on the tank (dimension line + tick, labels via placeLabels), heights above walls and positions muted under the ground, plain L/R/best tags, ghost + arrow + caption on the move step, "best so far N" label, equal-heights caption, thin-wall rule for phones, final frame hatches only dropped walls, legend wording shortened. Plot height at 1280x720 went 110 -> 140 px. 11 layout and 12 engine mutations caught.
- Round three (my own check after the stopped verifier), [measured]:
  - Independent oracle again: 99,650 arrays, 0 failures. Layout at seven app-sized canvases (3,259 layouts each): 0 overlaps, 0 escapes, text 12-17 px, pointer heights never missing.
  - Fixed: the level label was missing on 30% of frames with water at 1280x720 (70% on phone). It is now tried above the water, then in the water beside the tick, then centred on the tick (the renderer breaks the tick around it), then across the dashed outline with a halo. Missing now only where even "lvl N" is wider than the gap between two walls (e.g. the textbook at 1024x768 and on phone); there the tick is not drawn and the level reads from the gauge formula and the shorter wall's badge.
  - Fixed: on a move step the sentence names the dropped wall's height ("L's wall (height 22)...") but phones did not draw it. The dropped wall is now always labelled.
  - Fixed in the test: an `else` had attached to the wrong `if`, so the ghost/arrow checks were silently skipped.
  - Mutations caught: 4 new layout (each fallback, the dropped-wall label) + engine tie rule. Two fallbacks were redundant with each other (one survived alone); the redundant one was removed.
  - Screenshots read at 1280x720, 1366x768, 1024x768, 1440x900, 390x844, 820x1180, 2560x1440 (measure, move, mid record, done, 16-wall move).
  - Open: on /algorithms at 1280x720 the canvas measured about 625 px wide in the screenshot, not the 924 px used in the size list (that number may come from the practice page; not re-measured). Height labels lifted above the dashed outline can sit far above their wall (wall 4's "5" in the textbook mid-run). Final frame: walls where L and R met stay "wall of the pair" colour with no L/R tags.

**Status - best-time-to-buy-and-sell-stock (second scene, price chart), [measured]:**
- Was playing a fixed-size sliding window. Now: price line drawn day by day, level line from the cheapest day, bar
  whose height is the profit, best trade kept as a dashed copy, prices in a table under the points.
- Proof: 19,530 lists (0..4, up to 6 days) and 1,500 random ones against an all-pairs oracle, every frame, sentence
  number and colour checked; over 20,000 layouts with 0 overlaps; 9 deliberate bugs caught.
- Found on the way: 290 px phone overlap (profit label on the next point); the sentence card was 6 px taller on
  steps with "Why?", so every drawing twitched at 1440x900 (row now has a fixed minimum height).
- Open: the page's properties strip shows the parent algorithm's space cost, O(k); this question needs O(1).

**Status — second batch of ten (2026-12-26): seven tree questions and three tables:**
- Trees (`tree-stage` scene): level order, maximum depth, invert, lowest common ancestor in a BST, validate BST, diameter, right side view. Column = in-order place, row = level, so nodes cannot collide and edges cannot cross a node.
- Tables (`dp-grid` scene): unique paths, longest common subsequence, edit distance. Arrows live in the gutters between cells, so they never cover a number.
- Verified by execution: every tree shape up to 5 nodes plus random larger ones, all 49 grid sizes, and 260 word pairs per string question, each frame compared with an answer computed another way; 0 failures. 25 planted bugs: 23 caught, 2 led to new checks (the listed edits, edge ends) and are now caught. Layout swept on 12 canvas sizes.
- Found by looking: code lines cut off, row groups touching, `p`/`q` coloured "still possible" at the end, drawings too small at 2560x1440.
- Shared player fix: in short, wide windows (1280x720) a long code listing stretched the whole player and pushed the controls down. The code pane now scrolls there.
- Limits: trees hold 9 nodes (8 with a queue) and 5 levels; grids 7x7; words 6 and 8 letters.
- Not verified: real touch devices, screen readers.

**Status — third batch of ten (2026-12-26): pointers, stacks and hashing:**
- Five scenes on one shared painter (`Board`): `tile-row` (move zeroes, remove duplicates, sort colors, 3Sum), `towers` (min stack, reverse Polish notation, queue from two stacks), `thermo` (daily temperatures), `ledger` (two sum with a hash map), `bins` (group anagrams).
- Verified by execution: over 4,000 random inputs, each step compared with an answer computed another way; 0 failures. Layout swept on 12 canvas sizes. JavaScript listings solve every test case; Python listings ran on 3,000 extra inputs; TypeScript listings typecheck under strict.
- 38 planted bugs: 35 caught first time, 1 changes nothing (sorted input), 2 exposed gaps in the checks. Closing them found a real bug (the "oldest" readout during a pour), now fixed; both are caught.
- Found by looking: drawings too small, group anagrams hugging the left edge, call names off-centre, the look-up line passing the number row diagonally, code lines cut off at 1280x720.
- Limits: rows hold 10 values (3Sum 8, two sum 7), 8 calls with 5 stored values, 9 tokens, 8 days, 6 words of 5 letters.
- Not verified: real touch devices, screen readers.

**Status — last five questions without an animation (2026-12-26):**
- Three scenes: `stairs` (climbing stairs), `dp-row` (house robber, coin change, longest increasing subsequence) and `groups` (number of connected components). Every question now has an animation: 50 of their own, 6 play the parent algorithm.
- Verified by execution: about 2,160 inputs, each step compared with an answer computed another way; 0 failures. Layout swept on 12 canvas sizes. JavaScript and Python listings ran on 750 inputs; TypeScript listings typecheck under strict.
- Planted bugs: 24 of 25 caught first time; the miss (two hop lines crossing) led to a new check and is now caught. 6 more in the coin piles, added later, were all caught.
- Found by looking: coin change never showed a coin (now the real pile stands above each amount), the current house was not in the legend's colour, group nodes too small, coins stretched into ovals on a phone, a legend label untrue on the last step.
- Limits: 10 stairs, 8 houses, 8 bars, 4 coins and amount 12, 8 nodes and 8 edges. Larger question tests are refused with a message.
- Not verified: real touch devices, screen readers.

**Status — the six questions that played their parent algorithm (2026-12-27):**
- Four scenes: `halving` (binary search), `cards` (linear search, insertion sort), `bar-swap` (bubble sort swap count) and `ring` (course schedule, network delay time). All 56 questions now have their own animation.
- Verified by execution: about 4,100 inputs, each step compared with an answer computed another way; 0 failures. Layout swept on 12 canvas sizes. All three listings ran on 150 inputs per question.
- 27 planted bugs: 25 caught first time. One exposed a gap (swaps counted in the wrong pass), now closed and caught. One changes nothing (a circle always leaves at least two courses); a stronger version of it is caught.
- Found by looking: rows of finished looks still coloured as current, cells too flat on a phone, unreadable marks, lines touching numbers.
- Corrected the bubble-sort example's explanation in `problems.ts`: 3, 2 and 1 swaps, not 4 and 2.
- Limits: 12, 10, 7 and 8 values; 6 courses with 9 pairs; 6 nodes with 8 links. Larger tests are refused with a message.
- Not verified: real touch devices, screen readers.

**Status — launch blockers (2026-12-27):**
- Grader: a question can carry a `judge` note (class calls, in-place answers, free order, first bad version) and a `graph` codec. The function or class named in the starter code is graded, so helpers may come first. All 56 questions accept a correct answer (`grader-catalog.test.ts`).
- Hidden tests: every question has at least 4 (`src/data/hiddenTests.ts`), each expected value computed twice, independently.
- The editor opens in JavaScript. Python is marked "write only", gives a clear message and costs no attempt.
- Phone: the play buttons stay at the bottom of the screen while the player is in view (`PlaybackBar docked`).
- Not enforced: time and space limits (for example a linear scan still passes binary search). Python does not run. Two tree questions still take an array on purpose.

**Status — the 13 lessons without an animation (2026-12-27):**
- Four new scenes: `queue-loop`, `count-rows`, `buckets`, `forest`. The other nine reuse `tile-row`, `towers`, `chain`, `tree-stage`, `dp-row` and `dp-grid`. All 26 lessons and 56 questions now have an animation.
- Verified by execution (`lessonModules.test.ts`): each step compared with an answer computed another way; 0 failures. Layout swept on 12 canvas sizes.
- 14 planted bugs: 12 caught first time. Two were missed because random inputs rarely reached them; fixed inputs were added and both are caught.
- Browser, every step, five viewports: no overlap, clipping, text under 12 px, sideways scroll or console error. Movement ends within about 400 ms; under reduced motion there are no in-between positions.
- Found by looking: a counter sentence that was untrue when no equal value was left, a repeated number in the heap sentence, an indented readout, and Explore cards showing an empty stack. A card at rest now shows the middle of its run.
- Limits: 8 values for counting sort (0 to 7), 4 stored in the queue, 3 to 6 buckets with chains of 4, tables up to 4 by 5. Larger inputs are refused with a message.
- Not verified: real touch devices, screen readers.

**Status — questions for the three lessons that had none (2026-12-27):**
- `selection-sort-k-passes`, `count-smaller-numbers` and `build-min-heap`, each with its own animation. All 26 lessons now lead to a practice question; there are 59 questions.
- Verified by execution: 1,500 inputs, each step compared with an answer computed another way; 12 of 12 planted bugs caught. JavaScript, TypeScript and Python listings give the right answer on every test case. Correct answers accepted through the real page.
- Browser, every step, five viewports: no overlap, clipping, small text, sideways scroll or console error. Found by looking: blocks too small with an empty band in the middle, now sized to the space.
- Randomize fixed (`src/lib/random-input.ts`): it was refused more than one time in ten on 30 of 82 animations and never changed anything on 22. It now always gives new input that the animation accepts, tested on every module.
- Limits: 7, 8 (values 0 to 9) and 7 numbers. Larger inputs are refused with a message.
- Not verified: real touch devices, screen readers.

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

**Fix-first list (the 9 wrong ones), one module per step, reported before the next:**
1. number-of-islands: done (below).
2. kth-largest-element: done (below). 3. top-k-frequent-elements: done (below). 4. clone-graph: done (below). 5. merge-sorted-arrays: done (below), 6. max-consecutive-ones-iii: done (below), 7. minimum-size-subarray-sum: done (below), 8-9. the other two sliding-window questions: not started.

**Status — module 1 done, number-of-islands (own module, grid flood fill):**
- Was playing BFS on a letter graph. Now a row-by-row scan that counts an island at each unclaimed land cell and flood-fills it (recursive DFS in the listings; the "Cells waiting" stack panel is the recursion path). Cells show water (grey, struck through), unvisited land (yellow), the cell being flooded, and claimed land (green with its island number). Backtrack steps are drawn, so the recursion unwinding is visible.
- Verified by execution against an independent union-find count: every grid up to 3x4 plus 4 more shapes (8,802 grids) and 4,000 random grids up to 6x8; 0 failures. Per frame: water is always water, at most one active cell, counters only rise, stack empty between islands, codeLine valid in js/ts/py. A trimmed version stays in `src/engine/__tests__/numberOfIslands.test.ts`.
- Found by looking in the browser, not by the sweep: GridView sized by width only, so a tall grid ran under the counters and controls. It is now capped to about a third of the viewport height; measured grid bottom is above the counters at 1280x720, 1440x900 and 390x844. (GridView had never been shown before; no other module emits a grid.)
- Input: rows of 1/0 separated by "/", up to 6 rows x 8 columns.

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
