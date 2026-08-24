# Binary Search — animation upgrade plan

Everything below was verified by reading the code and by running the module.
No point here is a guess. File:line is given so you can check each one yourself.

Read it top to bottom. Each point is one idea.

---

## A. Bugs on the page right now

**Status: all fixed. `bun run verify` green.**

These are not "improvements". They are wrong things currently rendered on the
Binary Search screen. Fix these before any new animation work.

**A1. The page says "Graph view" on an array algorithm.**
`src/components/player/WorkspacePanels.tsx:713` — the label is a hardcoded
string, and the button has no `onClick`. It is a fake dropdown.

**A2. The legend describes BFS, not binary search.**
`WorkspacePanels.tsx:691-708` — hardcoded "Current / Visited / Discovered /
Unvisited". Binary search only ever produces the states `idle`, `excluded`,
`compare`, `found`. So all four legend rows match nothing on screen.
It should read: search window / discarded / mid / found.

**A3. "Dequeued: D — Visiting: D — Queue: [E, C, F]" is fake text.**
`WorkspacePanels.tsx:775, 791, 795` — those letters are literal JSX. Not from
step data. Binary search has no queue at all. This is the worst one: the page is
showing invented state to a learner.

**A4. The "Why?" and "Real-world analogy" cards are BFS text.**
`WorkspacePanels.tsx:233` — "BFS explores all neighbors level by level using a
queue (FIFO)." and `:253` — "Like exploring every room on the current floor".
Hardcoded, shown on every algorithm including this one.

**A5. The counters are computed and then thrown away.**
The engine bumps `iterations` and `comparisons` — the default preset finishes
with `{iterations: 3, comparisons: 3}`. `CounterStrip` is imported at
`WorkspacePanels.tsx:7` and **never rendered** (only `dev.engine.tsx` uses it).
So "3 comparisons instead of 10" — the single most convincing number in binary
search — is calculated and never shown.
(`iterations` was later removed in C3: it was identical to `comparisons` on
every step of every preset, and read by nothing.)

**A6. The "Reset" button actually copies code.**
`WorkspacePanels.tsx:97-102` — `onClick` is `onCopy`, and the label flips
between "Reset" and "Copied". Nothing resets.

**A7. JS/TS code highlight is off by one on the last step.**
The pseudocode is 12 lines, the JS/TS listing is 15. `codeLine: 12` is the
"not found" step; in Python line 12 is `return -1` (correct), but in JS/TS line
12 is `    }` — a closing brace. Only wrong on the final step, only in JS/TS.

**A8. Prediction Mode does nothing.**
`src/routes/algorithms.$slug.tsx:228` — `predictionMode` state is only read by
its own toggle. Nothing else in the app looks at it. Its help text also says
"Guess the next **node**" — node vocabulary on an array.

---

## B. The animation itself — what is weak

**Status: B1–B9 all fixed. `bun run verify` green.** Steps per preset went 7 → 10
and 12 → 17 (the probe/decide/narrow split, B6). Geometry re-measured across every
array frame of all 21 presets: 0px worst pointer-label overlap, 0 labels outside
the viewBox, values still at the full 15px.

Verified by running all 3 presets. Default preset = 7 steps, worst-case = 12.

**B1. The discard is instant, so the main idea is invisible.**
`ArrayView.tsx:164` — a discarded cell animates `fill` only, over 0.35s. Half
the array turns grey at once. The _feeling_ of "I just deleted 5 numbers" never
lands. This is the whole point of binary search and it currently reads as a
colour change.

**B2. `lo` and `hi` teleport.**
`ArrayView.tsx:240-246` — pointers animate `x`, which is good, but they jump the
full distance in one 0.35s move with no trail. A learner cannot see _which_
pointer moved or how far.

**B3. `mid` is computed with no visible arithmetic.**
Step narration says "We jump straight to the middle" — but `(lo + hi) / 2` is
never shown. The one line of maths in the algorithm is invisible.

**B4. There is no "before / after window size" signal.**
The `search window` bracket redraws at the new size. Nothing shows it _halved_.
No 10 → 5 → 2 → 1 count anywhere on screen.

**B5. Every step has the same weight.**
`isMilestone` is set on setup/probe/found/done but not on narrow-left /
narrow-right (`binarySearch.ts:194, 202` have no `isMilestone`). So the scrubber
ticks skip exactly the steps where the array shrinks.

**B6. One step does two things at once.**
At `binarySearch.ts:190` the narrow-right step moves `lo` to `mid+1` **and**
greys the left half in the same frame. Two events, one frame. Split them.

**B7. The last step of a failed search loses both pointers.**
Verified in the worst-case preset: step 10 and 11 render `ptr=-`, because
`frameFor` only emits pointers when `lo <= hi` (`binarySearch.ts:125`). So at
the exact moment the window collapses — the most interesting moment of a failed
search — the pointers vanish instead of crossing.

**B8. Nothing ever animates the array itself.**
`layoutId` is only set when `frame.swapPair` exists (`ArrayView.tsx:145`), and
binary search never sets `swapPair`. So the cells are static rectangles. Correct
for this algorithm — but it means 100% of the motion budget is fill + pointer x.

**B9. Bar mode never triggers here.**
`ArrayView.tsx:74` — bars need `n >= 12`. The 3 presets are 10, 10 and 16.
So preset 3 silently switches to a different visual language than presets 1 & 2.

---

## B — how each one was fixed

**B1** `ArrayView.tsx` — an `excluded` cell now animates `scale: 0.86` (bars:
`scaleX: 0.7`) and `opacity: 0.6` alongside its fill, and the collapse is
staggered by distance to the cut (`0.035s`/cell, capped at `0.18s`), so the
boundary falls away first and the wave travels outward. framer-motion sets
`transform-box: fill-box` on SVG transforms, so each plate deflates about its own
centre. The engine also lights the surviving half as `frontier` one step _before_
the cut, so the discard reads as a consequence.

**B2** Pointer groups are keyed by `name` and driven purely by `animate={{ x }}`,
so a pointer slides to its new cell instead of remounting there. When `lo`, `hi`
and `mid` converge on one index they fan apart by real label width; a cluster
that would hang off the canvas slides back inside as a unit. The bracket now
contracts too — left tick anchored, the rule's `x2` animated, right tick in its
own x-animated group — instead of remounting at the new size each step.

**B3** Probe detail prints the arithmetic with live numbers:
`mid = floor((lo + hi) / 2) = floor((0 + 15) / 2) = 7.`

**B4** The bracket caption carries both sides of the halving on the step it
happens — `search window · 16 → 8 candidates` — and the step detail repeats it as
`16 candidates → 8`.

**B5** The narrowing steps are `isMilestone` now, so scrubber ticks land on the
steps where the array actually shrinks.

**B6** Probe / compare / narrow are three steps instead of one. That is what took
the default preset from 7 steps to 10.

**B7** `frameFor` emits `lo` and `hi` even when `lo > hi`, so a failed search ends
on the pointers crossing rather than on an empty frame.

**B8** The array now moves: the discard collapse (B1) and the contracting bracket
(B2) mean motion is no longer just fill + pointer x, without inventing swaps that
binary search does not perform.

**B9** `cellW = min(46, available)` — cells shrink to fit instead of overflowing,
and bars take over only when a box can no longer hold its own digits
(`maxChars × 15 × 0.6 + 10`). Measured: every current preset renders as boxes,
n=16 at 44.4px exactly filling the 800px viewBox. This also fixed a latent bug —
bar-mode pointer labels were rendering below the viewBox (`bottomBand` was a
constant 34 against a baseline at 198).

---

## C. What "world class" would add

**Status: C1–C9 done. C10 dropped by your decision. `bun run verify` green
(0 errors, 527 tests).** C1, C5, C6 and C7 turned out to be already delivered by
the A and B work; each was re-read in the shipped code before being called done,
not assumed. Geometry re-measured across every array frame of all 22 presets:
0.00px worst pointer overlap, 0.00px worst caption overlap, 0.00px worst note
overlap, 0 elements outside the viewBox, 0 presets whose canvas height changes
mid-run, values still at the full 15px.

Ordered by impact per hour of work. C1–C3 are the ones that change how it feels.

**C1. Animate the discard as a physical collapse.**
Discarded cells shrink toward the surviving window instead of fading grey — or
the window bracket sweeps across and the excluded half slides out. Use
`framer-motion` `layout`, which `ArrayView` already imports.
_Why it matters:_ it turns "half the data is gone" from a fact into a feeling.

**C2. Show the halving count, live.**
A single line: `10 → 5 → 2 → 1 candidates left`. It is already derivable —
`hi - lo + 1` per step. This is the number that makes O(log n) obvious.

**C3. Render the counters that already exist.**
`{comparisons: 3}` next to a "linear search would take 6" comparison. Zero
engine work — `CounterStrip` exists and is already imported into
`WorkspacePanels.tsx`. Just render it.

**C4. Show the mid arithmetic in the frame.**
`mid = (0 + 9) / 2 = 4` above the mid pointer, with the numbers substituted
live. One `<text>` element.

**C5. Split the probe step into compare-then-narrow.**
Point B6. Frame N: mid lights up, "is 16 the target?" Frame N+1: the answer,
then the discard. Doubles the step count but each step becomes one idea.

**C6. Keep the pointers alive when they cross.**
Fix B7 by emitting `lo` and `hi` even when `lo > hi`, so the failed search ends
with the two pointers visibly crossing — which _is_ the termination condition.

**C7. Make the legend algorithm-driven.**
Derive the legend from the states actually present in the current frame instead
of hardcoding four BFS labels. Fixes A2 permanently, for every algorithm, not
just this one.

**C8. Replace the fake status strip with real data.**
The strip at `WorkspacePanels.tsx:760-797` currently holds A3's fake text. It is
prime screen real estate directly under the array. Put the window size, the
comparison count, and the current mid value there.

**C9. Give binary search a fourth preset: target at index 0.**
The 3 presets cover found-middle, unsorted, and not-found. There is no preset
where the answer is the first element — the case that shows the window
collapsing leftward. One line of data.

**C10. Prediction mode, actually wired.**
The toggle already exists (A8). For binary search the question writes itself:
"left half or right half?" before each narrow step. The `isMilestone` flag was
built for exactly this — the type comment at `engine/types.ts:98` says
"scrubber tick marks + quiz anchor points".

> **Premise no longer holds — dropped by your decision (2026-08-10).** This item
> was written assuming A8 would _wire_ the existing toggle. A8 **deleted** it
> instead, which was the right fix for a control that did nothing. `predictionMode`
> now appears nowhere in `src/` (grepped), and there is no quiz component in
> `src/components/` either — the only survivors are the `"predict-step"` string
> in `data/types.ts:59` and `content/schemas.ts:132`, which belong to the lesson
> content system, not the player. So C10 is no longer "connect two existing
> things"; it is a new feature: a pref, a gate in the autoplay loop, a question
> UI, an answer-checking rule, and a decision about whether a wrong guess costs
> XP via `progressStore`. That is a bigger change than anything else in C and it
> touches the shared player. Asked, and you chose to stop at C9 rather than take
> it on — so nothing was built. If it is ever revived, the three scopes on the
> table were: binary search only with no XP; shared across all algorithms (needs
> every engine module to declare its own choice points); or shared plus scoring
> persisted through `progressStore`.

---

## C — how each one was fixed

**C1** Already delivered by B1 — verified in `ArrayView.tsx`: discarded cells
animate `scale` to `COLLAPSE_SCALE` and dim to `COLLAPSE_OPACITY`, staggered by
distance from the cut (`excludedDistances`) so the wave travels outward from the
boundary. Not re-implemented.

**C2** `lib/candidates.ts` + `player/CandidateTrail.tsx` — the live halving,
`16 → 8 → 4 → 2 → 1 → 0`. Gated on `isShrinkingTrail`, because measuring the
other modules showed quicksort gives `8 → 4 → 8 → 6 → 8` and sliding-window
`11 → 10 → 11 → 10`: their `excluded` means "outside the current partition/window",
which grows back. Rendering those as a halving trail would state something false.
Width is reserved from `fullCandidateTrail` so the strip cannot grow mid-run.

**C3** `binarySearch.ts` bumps `linear worst` = `values.length` _before the first
emit_, so the benchmark is on every step and `comparisons` visibly climbs towards
it (3 vs 10; 5 vs 16). Two bugs found while doing it, both by measurement:

- `iterations` was a second name for `comparisons` — identical on every step of
  every preset, and referenced nowhere else in the repo. Removed.
- A counter does not exist on a step until its first `bump`, so the strip started
  one column wide and _grew_ as the run played, shoving the rest of the row
  sideways. That broke the "left and right side stay fixed" requirement. Fixed
  with `lib/counters.ts` `paddedCounters`, which pads from `run.totalCounters`.
  Measured: **36 of 36 presets** had shifting counter columns before, **0** after.

**C4** `ArrayFrame.pointers[].note` (new, optional) carries `(lo + hi) / 2 = mid`
with this step's numbers, rendered on its own row under the pointer so it can
never collide with a neighbour's label. Set only on the three frames where that
sum is still live — once the window narrows, `lo`/`hi` have moved while `mid`
has not, and the same expression would print numbers that no longer add up.
`pointerNotes: true` on every frame reserves the row for the whole run.

**C5** Already delivered by B6 — verified: probe (codeLine 5), compare
(codeLine 6/8/10) and narrow (codeLine 9/11) are three separate emits.

**C6** Already delivered by B7 — verified: `frameFor` pushes `lo` and `hi`
unconditionally, so a failed search ends on the pointers visibly crossed.

**C7** Already delivered by A2 — the legend is derived from the states present in
the current frame.

**C8** The status strip is now a fixed three-column grid
(`minmax(0,1fr) auto minmax(0,1fr)`) instead of `justify-between`, so the left
and right edges are pinned and the middle cannot push them around. Left: pointers
and range summary. Middle: the candidate trail. Right: the counters. Ranges print
size rather than index extent (`rangeSummary`), except when the label already
carries its own numbers — binary search's `search window · 10 → 5 candidates`
would otherwise read `…candidates: 5`. A census confirmed ranges are worth
keeping: merge-sort has 86 frames with a range but no pointers.

**C9** Fourth preset, "Target at the very front" (target 2, index 0). Verified by
running it: `narrow-left ×2, narrow-right ×0` — the only preset that collapses
purely leftward. The other three are 1L/1R, 0L/2R and 0L/5R.

---

## D. Order I would do it in

1. **A3, A2, A4** — delete the fake BFS text. It is actively misleading and it
   is pure deletion, no new code.
2. **A5 / C3** — render `CounterStrip`. Highest value per line of code in the
   whole list.
3. **A1, A6** — fix the two lying buttons ("Graph view", "Reset").
4. **B7 / C6** — pointer fix in the engine. Small, and it repairs the ending.
5. **C2** — the candidates-left counter.
6. **C1** — the collapse animation. The big one; do it once the surrounding
   text is no longer wrong.
7. **C5, C4** — step splitting and the mid arithmetic.
8. **C7** — generalise the legend, which pays off across all 12 modules.
9. **C10** — prediction mode.

---

## E. Open questions for you

1. **A1–A4 are shared components.** Fixing them changes _every_ algorithm page,
   not just Binary Search. Is that in scope, or do you want Binary Search
   handled in isolation first? → **Resolved by you:** "i am gives permission if
   needs change ui change" (section B) and "you can change ui but left and right
   side will fix" (section C). Shared-component changes went ahead.
2. **C5 doubles the step count** (7 → ~12 for the default preset). Better
   pedagogy, longer playback. Which do you want? → **Resolved by you:**
   "we go one by one steops dont jum one to another" — the split went ahead.
   Default preset is now 10 steps, worst case 17.
3. **AGENTS.md §1 says zero UI drift.** C1, C2 and C8 all add or move on-screen
   elements. Do you want to treat that as approved for this work?
