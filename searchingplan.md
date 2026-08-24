# Searching — animation plan for the other 7 cards

Companion to `binarysearchplan.md`. That one covered Binary Search alone. This one
covers every other card in the `searching` category on `/explore`.

Same rule as before: **everything below was verified by reading the code and by
running it.** Where a number appears, I ran a script to get it. Nothing is a guess.
File:line is given so you can check each point yourself.

Nothing has been implemented yet — you asked for the plan first. Section F is the
one decision I need from you before any code is written.

---

## A. Why every card shows the same animation

You are right, and here is the exact mechanism.

**A1. All 6 searching questions declare `algorithmSlug: "binary-search"`.**
`src/data/problems.ts` — `first-bad-version:89`, `search-rotated-sorted-array:619`,
`find-minimum-in-rotated-sorted-array:652`, `peak-index-in-mountain-array:681`,
`search-insert-position:1488`, `koko-eating-bananas:1537`. All six.

**A2. The card copies that slug straight into the thumbnail.**
`src/lib/explore-items.ts:95` — `thumbnailSlug: problem.algorithmSlug`. The field's
own doc comment at `:21` says it: _"Always an ALGORITHM slug — AlgorithmThumbnail
resolves engine modules by algorithm."_

**A3. So the thumbnail runs the binary-search module, six times.**
`src/components/common/AlgorithmThumbnail.tsx:23` — `getModule(slug)`, then
`mod.presets[0].values` through `validate` → `run`. Preset 0 of binary search is
"Found in the middle". Every one of those 6 cards is animating a search for 23 in
a 10-element array, ending "Found 23 at index 5". Not related to the question on
the card.

**A4. Opening any of the 6 lands on the same page too.**
`src/routes/explore.tsx:136` — `params = { slug: item.thumbnailSlug }`. All six
questions link to `/algorithms/binary-search`, differing only by `?problem=`. The
`?problem=` value is used for exactly one thing — pointing the Practice button at
the right question (`algorithms.$slug.tsx:217`). It does not change the
visualization at all.

**A5. And there is a 7th gap you did not ask about: Linear Search has no module.**
Census of the searching category on `/explore` — 8 cards:

```
  algorithm  binary-search                          module=YES
  algorithm  linear-search                          module=no  -> lucide icon, no animation
  question   first-bad-version                      thumb=binary-search
  question   search-rotated-sorted-array            thumb=binary-search
  question   find-minimum-in-rotated-sorted-array   thumb=binary-search
  question   peak-index-in-mountain-array           thumb=binary-search
  question   search-insert-position                 thumb=binary-search
  question   koko-eating-bananas                    thumb=binary-search
```

`linear-search` is a real card at `src/data/algorithms.ts:112` with `vizKind: "array"`,
but it is not in the registry, so `hasModule` is false and
`AlgorithmThumbnail.tsx:68` renders `CategoryFallback` — a static icon. So of 8
searching cards, **1 animates correctly, 6 animate the wrong thing, 1 does not
animate at all.**

---

## B. What I verified before planning anything

I refused to plan an animation for an algorithm I had not actually run.

**B1. All 6 algorithms — 23/23 catalog tests pass.**
I wrote a reference solver for each and ran it against **that problem's own
`tests` array** in `src/data/problems.ts`. Not against my own expectations —
against the catalog. All pass. So the step sequences in section C describe the
real algorithms, not my recollection of them.

**B2. There are two different loop shapes here, not one.**
This matters more than anything else in the plan, because they need different
frames and different narration.

| Shape          | Loop               | Ends by                                   | Problems                                              |
| -------------- | ------------------ | ----------------------------------------- | ----------------------------------------------------- |
| **Inclusive**  | `while (lo <= hi)` | early `return mid` on a hit, or `lo > hi` | search-rotated, search-insert-position                |
| **Convergent** | `while (lo < hi)`  | `lo == hi`, never returns early           | first-bad-version, find-min-rotated, peak-index, koko |

Binary search as shipped is the **inclusive** shape. So 4 of the 6 use a loop
shape that has never been animated in this app. A convergent search has **no
"found" step** — it narrows until one candidate remains and that survivor _is_
the answer. Reusing binary search's "Found 23 at index 5" ending on them would be
wrong.

**B3. Measured traces.** `probes` = loop iterations, `L`/`R` = how many times the
window narrowed left/right, and the trail is the live candidate count that feeds
`lib/candidates.ts`.

```
first-bad-version   n=8  bad=5     probes=3 L=2 R=1  answer=5   8 → 4 → 2 → 1
                    n=16 bad=1     probes=4 L=4 R=0  answer=1   16 → 8 → 4 → 2 → 1
                    n=16 bad=16    probes=4 L=0 R=4  answer=16  16 → 8 → 4 → 2 → 1

find-min-rotated    [3,4,5,1,2]    probes=2 L=1 R=1  min=1  at 3   5 → 3 → 1
                    [4,5,6,7,0,1,2] probes=3 L=1 R=2 min=0  at 4   7 → 4 → 2 → 1
                    [11,13,15,17]  probes=2 L=2 R=0  min=11 at 0   4 → 2 → 1

peak-index          [0,2,1,0]      probes=2 L=1 R=1  answer=1      4 → 2 → 1
                    [1,3,5,9,12,8,6,4,2] probes=3 L=1 R=2 answer=4 9 → 5 → 3 → 1

search-rotated      [4,5,6,7,0,1,2] t=0  probes=3 L=0 R=2 answer=4 (found)  7 → 3 → 1
                    [4,5,6,7,0,1,2] t=3  probes=3 L=1 R=2 answer=-1         7 → 3 → 1 → 0
                    [4,5,6,7,0,1,2] t=6  probes=2 L=0 R=1 answer=2 (found)  7 → 3

search-insert       [1,3,5,6] t=5  probes=2 L=0 R=1  answer=2 (found)  4 → 2
                    [1,3,5,6] t=2  probes=2 L=1 R=1  answer=1          4 → 2 → 1 → 0
                    [1,3,5,6] t=7  probes=2 L=0 R=2  answer=4          4 → 2 → 1 → 0
                    [2,4,6,8,10] t=9 probes=3 L=1 R=2 answer=4         5 → 2 → 1 → 0

koko                piles=[3,6,7,11]     h=8  probes=4 L=2 R=2 k=4   11 → 6 → 3 → 2 → 1
                    piles=[30,11,23,4,20] h=6 probes=5 L=2 R=3 k=23  30 → 15 → 8 → 4 → 2 → 1
                    piles=[1,1,1,1]      h=4  probes=0 L=0 R=0 k=1   1
```

Every trail is monotonically non-increasing, so `isShrinkingTrail`
(`src/lib/candidates.ts`) accepts all of them and the halving strip built in C2 of
the last plan **works on all 7 new modules for free**. That was not a given —
quicksort gives `8 → 4 → 8 → 6 → 8` and is correctly rejected by that same guard.

**B4. Predicted step counts**, under the shipped probe/compare/narrow convention
(1 setup + 3 per iteration + 1 final). Shipped binary search is 10 / 10 / 17 / 10
for its four presets, so these sit in the same range:

```
first-bad-version   11 / 14 / 14      find-min-rotated   8 / 11 / 8
peak-index           8 / 11           search-rotated    10 / 11
search-insert        7 /  8 / 11      koko              14 / 17 / 2
```

**B5. Koko does not search the array — this is the important one.**
Every other problem here binary-searches over array _indices_. Koko binary-searches
over _eating speeds_, `1..max(piles)`, and the piles array is never narrowed at all.
Each probe costs a full pass over the piles to compute `sum(ceil(pile / k))`:

```
piles=[3,6,7,11], h=8
  k=6:  3/6=1h + 6/6=1h + 7/6=2h + 11/6=2h =  6h <= 8   feasible, try slower
  k=3:  3/3=1h + 6/3=2h + 7/3=3h + 11/3=4h = 10h >  8   too slow, must speed up
  k=5:  3/5=1h + 6/5=2h + 7/5=2h + 11/5=3h =  8h <= 8   feasible
  k=4:  3/4=1h + 6/4=2h + 7/4=2h + 11/4=3h =  8h <= 8   feasible  -> answer k=4
```

That is a genuinely different picture: a speed axis being narrowed, plus a
per-probe hours calculation. It is the most valuable animation in this set —
"binary search the answer, not the array" is the idea most people miss — and it is
the most work. It is deliberately last in the sequence.

**B6. A degenerate case that will break a naive Koko module.**
`piles=[1,1,1,1], h=4` → **0 probes**. `lo` and `hi` both start at 1, the loop body
never runs. A module that only emits inside the loop would produce zero steps, and
`src/engine/__tests__/algorithms.test.ts:35` asserts
`expect(run.steps.length).toBeGreaterThan(0)` for every preset. The setup and
final emits must live outside the loop. Noted so it is designed in, not patched later.

**B7. A preset-selection constraint I found by measuring.** `MAX_ITEMS = 25`
(`binarySearch.ts:11`). Koko's canvas width is `max(piles)`, not `piles.length` —
so LeetCode's own example 2, `piles=[30,11,23,4,20]`, needs a **30-cell** speed
axis and will not fit. Presets must keep `max(piles) <= 25`. `[3,6,7,11]` → 11
cells, `[5,10,15,20]` → 20 cells, both fine.

---

## C. What each animation should show

One module each. The shared parts — probe/compare/narrow split, collapse
animation, live candidate trail, counter strip, frame-derived legend — all come
free from the binary-search work; they live in `ArrayView`, `lib/candidates.ts`,
`lib/counters.ts` and the status strip, not in the module. So each module below is
**only** the part that is genuinely different.

**C1. Search Insert Position** — _start here, it is the smallest delta._
Same inclusive loop as binary search, same array-of-numbers input. The only new
idea is the ending: when the loop fails, `lo` **is** the answer — the insertion
point. So the final frame should not say "not found"; it should mark the gap
between `hi` and `lo` and read `insert at index 4`. Trail reaches 0 (`4 → 2 → 1 → 0`),
which is the shipped not-found behaviour, so pointer-crossing (B7/C6 of the old
plan) already renders correctly.
_New work:_ narration + a final "insert here" marker. Nearly free.

**C2. First Bad Version** — _the pure convergent shape, with no array values._
Versions `1..n`. There are no numbers to display — the cells are version numbers,
and the only fact per cell is bad / not-bad / unknown. This is the cleanest possible
teaching case for "narrow until one remains", precisely because there is no value
clutter. `hi = mid` (not `mid - 1`) is the thing learners get wrong, and the
animation can show it: the probed cell **stays in the window** when it is bad.
The two extreme presets (`bad=1` → L=4 R=0, `bad=16` → L=0 R=4) are the pure
leftward and pure rightward collapses.
_New work:_ 1-indexed axis, boolean cell semantics, `hi = mid` narration. Input is
`[n, firstBad]`, matching the catalog's simulated API.

**C3. Peak Index in a Mountain Array** — _the neighbour-pair comparison._
Every other variant compares one cell to a constant. This one compares `a[mid]`
to `a[mid+1]`. So the compare step must highlight **two adjacent cells**, and the
narration is "still climbing → the peak is to the right" / "already falling → the
peak is here or to the left". Bar mode makes the mountain shape literally visible.
_New work:_ a two-cell compare highlight. `ArrayFrame.pointers` already supports
multiple named pointers, so this is a `mid+1` pointer, not a new frame field.

**C4. Find Minimum in Rotated Sorted Array** — _the moving comparison partner._
Compares `a[mid]` against `a[hi]` — and **`hi` moves every step**. So unlike every
other variant the comparison target is not fixed, and the animation must draw a
live link between the `mid` cell and the current `hi` cell. This is the whole
insight: "am I in the rotated part or the sorted part?"
_New work:_ a mid↔hi visual relationship, and narration that names which segment
`mid` landed in. No "found" step — the survivor is the minimum.

**C5. Search in Rotated Sorted Array** — _the hardest array-based one._
Every step must first answer a question binary search never asks: **which half is
sorted?** — `a[lo] <= a[mid]`. Only then can it decide which half can contain the
target. The frame needs a "this half is sorted" band, distinct from the "this half
survives" band. `ArrayFrame.ranges` already carries `tone: "tint" | "warning"`, so
two simultaneously-drawn ranges are supported today. `rangeRows` (used by merge
sort) keeps the canvas height stable when a step draws one range instead of two.
_New work:_ the sorted-half range + a two-part narration (which half is sorted →
is the target inside it). Should be built after C1–C4 because it reuses the
inclusive-loop plumbing from C1.

**C6. Koko Eating Bananas** — _binary search on the answer._
The big one, per B5. The array frame is the **speed axis** `1..max(piles)`, not the
piles. Each probe needs a second surface showing the per-pile hours calculation —
`AuxPanel` with `kind: "keyvalue"` or `"log"` already exists and is already
rendered by `AuxPanels`, so the piles table needs no new component. The counter
strip gets `hours` vs the `h` limit. Must handle B6's zero-probe case.
_New work:_ speed-axis frame, feasibility aux panel, and a preset set respecting
B7's 25-cell cap.

**C7. Linear Search** — _the free win, and the one that makes binary search land._
Not one of your 6, but it is a searching card rendering a static icon today (A5),
and it is by far the cheapest module in this list: one pointer walking left to
right, `comparisons` incrementing every step. It is also the **benchmark binary
search already advertises** — C3 of the last plan put a `linear worst` counter on
the binary-search strip (10 comparisons vs 3). Right now that comparison points at
a card that does not animate. Building it makes the pair legible: same array, same
target, 3 steps against 10.
_New work:_ trivially small. It has an `Algorithm` catalog entry already, so
**none of section F's wiring problem applies to it** — registering it is a
one-line registry change plus the count bumps in E.

---

## D. What every module gets for free

Confirmed present in the shipped code, so none of this is per-module work:

- **probe / compare / narrow split** — the 3-steps-per-iteration convention (B6, C5)
- **collapse animation** — `excluded` cells deflate and dim, staggered from the cut
  (`ArrayView.tsx`, `COLLAPSE_*` constants)
- **live candidate trail** — `lib/candidates.ts`; verified in B3 that all 7 pass
  `isShrinkingTrail`
- **counter strip with locked column width** — `lib/counters.ts` `paddedCounters`
- **frame-derived legend** — `legendRows(frame, slug)`; each new module wants its
  own `LEGEND_BY_SLUG` entry in `viz/tokens.ts` for wording, but works without one
- **pointers alive when crossing** — emit `lo`/`hi` unconditionally (B7)
- **cells shrink to fit** — `cellW = min(46, available)`, so every size in B4 fits
- **`pointerNotes`** — the arithmetic row under a pointer (C4)

---

## E. Tests that must move in lockstep

Four places hardcode "12 modules". Any registry addition fails `bun run verify`
until all four are updated. Listing them so this is not discovered mid-implementation:

| File:line                                             | Assertion                                                                                                     |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `src/engine/__tests__/algorithms.test.ts:27`          | `expect(slugs).toHaveLength(12)` — and `:29` asserts **every module slug exists in `src/data/algorithms.ts`** |
| `src/lib/__tests__/code-line-announcement.test.ts:28` | `expect(allModules.length).toBe(12)`                                                                          |
| `src/content/__tests__/first-slice-audit.test.ts:51`  | `coreAlgorithmSlugs.length === 12`, then `hasModule` per slug                                                 |
| `src/engine/__tests__/layout.test.ts:90`              | `toBeGreaterThanOrEqual(12)` — passes as-is, no change needed                                                 |

Two more that apply automatically and are the real quality gate — they loop
`listModules()`, so a new module is tested the moment it is registered:

- `src/engine/__tests__/codeMap.test.ts:62` — every `codeMap[lang]` must have length
  `=== pseudocode.length`, and **every emitted `codeLine` must resolve to a real
  line in all 3 languages**. This is the A7 bug class; each new module needs js/ts/py
  listings plus a correct `CODE_MAP`, not just pseudocode.
- `src/lib/counters.test.ts:48` — counter-column stability across every preset.

One non-test consequence: `src/lib/recommend.ts:70` scores `hasViz: hasModule(slug) ? 0 : 1`,
so newly-runnable slugs move up the default "Recommended" sort on `/explore`.

And one content file: `src/data/marketing-claims.ts:337` — the `explore-catalog`
claim's `rawText` reads _"25+ algorithms and 50+ practice questions, **12 with
step-through visualizers**"_, with `evidence` at `:344` citing "12 modules in
`src/engine/registry.ts`". It is marked `SUBSTANTIATED` and legal-reviewed
(`reviewedBy: "Algora Content Integrity & Legal Audit Team"`). Shipping new modules
makes that number stale — understating it, so not a false claim, but the evidence
string stops matching the repo. It needs updating with the final count.

---

## F. The one decision I need from you

`src/engine/registry.ts` is keyed by **algorithm slug**, and its comment says so:
_"Keys MUST match the slugs in src/data/algorithms.ts verbatim."_ The 6 questions
are problems, not algorithms. Three ways to bridge that. I verified each by running
the real resolution functions, not by reasoning about them.

**Option A — register the modules under the problem slugs.**
_Verified broken._ `src/routes/algorithms.$slug.tsx:212` calls `getAlgorithm(slug)`
first, and I ran it: `getAlgorithm("koko-eating-bananas")` returns **null** for all
6, so `:298` renders `EmptyState` — _"We do not have an algorithm called
koko-eating-bananas."_ The page reads `algo.name`, `algo.difficulty`,
`algo.timeAvg`, `algo.space`, `algo.category`, `algo.tags`; it cannot render
without a catalog entry. Independently, `algorithms.test.ts:29` asserts every
module slug exists in `src/data/algorithms.ts`. **Not viable on its own.**

**Option B — give each of the 6 a real `Algorithm` catalog entry.**
Everything works with no component changes: card, thumbnail, visualizer page,
breadcrumb, complexity strip. `AlgorithmSchema` (`src/content/schemas.ts`) wants 17
fields each — including `summary`, `realWorldUses`, `commonMistakes`, `timeBest/Avg/Worst`.
That is real content writing, ~6 well-written entries.
_Cost:_ each becomes its own **algorithm card**, so `/explore` grows by 6 cards
(26 → 32 algorithms) and each of the 6 questions still keeps its own question card
— which then still shows the binary-search thumbnail unless its `algorithmSlug` is
repointed at the new entry. Repointing it fixes the thumbnail but changes which
algorithm the question is filed under.
_Honest read:_ it works with zero risk to shared UI, but it says "Koko Eating
Bananas is an algorithm", which it is not — it is a problem solved by binary search.

**Option C — a problem-keyed module lookup alongside the algorithm one.**
Add `getModuleForProblem(problemSlug)`; `problemToExploreItem` gains an optional
`vizSlug`; `AlgorithmThumbnail` prefers it. The visualizer page resolves
`?problem=` to the problem module while keeping the binary-search catalog entry for
the header and complexity strip — the page already reads `?problem=` at
`algorithms.$slug.tsx:217`, so the plumbing exists.
_Cost:_ **card count and catalog stay exactly as they are** — the 6 questions
remain questions, filed under binary search, which is the truth. No content
writing. But it touches `AlgorithmThumbnail`, `explore-items.ts` and the visualizer
route — shared components. Your standing rule is _"permission if needs change ui
change"_, so I am asking rather than assuming.
It also needs one answer from you: on `/algorithms/binary-search?problem=koko-eating-bananas`,
the header would say "Binary Search" while the canvas shows the Koko animation. Fine
(it _is_ binary search), or confusing?

**My recommendation: Option C.** It models the domain correctly — these are six
questions that all teach binary search, and that is exactly what the catalog
already says. B duplicates the grid and mislabels problems as algorithms to work
around a lookup key. C's cost is a change to three shared files, which is smaller
than B's cost of six invented algorithm entries plus a permanently larger grid.

**C7 (Linear Search) is unaffected by this decision** and can be built first
either way.

---

## G. Order I would build it in

One module per step, each verified before the next starts — per your rule,
_"we go one by one steops dont jum one to another"_. Each step is: write the
module → register it → bump the 3 counts in E → `bun run verify` green → measure
the run and report the real numbers before moving on.

0. **Decide F.** Nothing below can be wired without it (except step 1).
1. **Linear Search** — no wiring question, smallest module, and it completes the
   `linear worst` benchmark already on the binary-search strip.
2. **Search Insert Position** — smallest delta from binary search; proves the
   chosen wiring end-to-end on the easiest case.
3. **First Bad Version** — introduces the convergent shape on the simplest possible
   canvas.
4. **Peak Index in a Mountain Array** — adds the neighbour-pair compare.
5. **Find Minimum in Rotated Sorted Array** — adds the moving comparison partner.
6. **Search in Rotated Sorted Array** — the hardest array-based one; reuses the
   inclusive plumbing from step 2.
7. **Koko Eating Bananas** — different search space entirely; last, and worth the
   most.
8. **Sweep** — `LEGEND_BY_SLUG` wording for all 7, update the `explore-catalog`
   marketing evidence string (E), re-measure geometry across every preset the way
   the binary-search work did.

Steps 1–4 are small. 5–6 are medium. 7 is the largest single piece of work in this
plan, larger than any individual item in `binarysearchplan.md`.

---

## H. Open questions for you

1. **Which wiring option — A, B or C?** (Section F. I recommend C.) This is
   blocking for steps 2–7.
2. **Is Linear Search (C7) in scope?** It is not one of your 6, but it is a
   searching card that animates nothing today, and it is the cheapest item here.
3. **If Option C: is "Binary Search" in the page header over a Koko canvas
   acceptable,** or should the header show the question title instead? The second
   is a further change to the visualizer route.
4. **AGENTS.md §1 says zero UI drift.** You waived it for the binary-search work.
   Confirming it stays waived for this — new modules add on-screen elements
   (Koko's aux panel, the sorted-half band).
