# Question animation catalog

One row per practice question (59). Each question gets **its own** animation, built to the rules in
[visualizer-quality-bar.md](./visualizer-quality-bar.md). A question that only plays its parent
algorithm teaches the parent, not the question.

**Status:** `done` has its own verified module. `parent-ok` plays its algorithm's module and that
is a fair match (code-reading judgement). `wrong` plays a module that teaches something else.
`none` shows "Visualization coming soon"
(no question or lesson is in this state since 2026-12-27).

**Frame needs** name what the engine must gain first (see section 2). Everything else uses
array / graph / tree / grid frames, the second output row (`ArrayFrame.buffer`), and the aux
panels that actually render: `queue`, `stack`, `cost`, and `keyvalue` labelled "Visited order".

Every row's last column is the *one thing a student must be able to see change*. If a step does
not show that, the module is wrong.

---

## 1. Questions

### Searching, sorting and heaps (16)
| # | Slug | Status | Must be visible every step | Frame needs |
| --- | --- | --- | --- | --- |
| 2 | binary-search-classic | own (done) | window [lo, hi], midpoint, half discarded | halving: each look is a new, shorter row under the last |
| 3 | first-bad-version | done | window shrinking toward the first `bad`; good side vs bad side | - |
| 16 | search-rotated-sorted-array | done | which half is in order, and why target is in or out of it | - |
| 17 | find-minimum-in-rotated-sorted-array | done | mid vs right end decides the side; the cut point | - |
| 18 | peak-index-in-mountain-array | done | mid vs mid+1 gives the slope; climb or descend | - |
| 41 | search-insert-position | done | slot where target would go, not a found/not-found | - |
| 42 | koko-eating-bananas | done | the *speed* axis, not the piles; hours needed vs budget | - |
| 12 | linear-search-find-target | own (done) | one cell at a time, stop at first match | cards: face down, turned over one at a time, yes or no under each |
| 13 | bubble-sort-steps | own (done) | the swap count; adjacent swap travels; sorted tail grows | bar swap: neighbours cross, a swap tally per pass |
| 14 | insertion-sort-list | own (done) | the key lifted out, larger values shifting right, key dropped in | cards: one lifted out of the hand, larger ones slide, it drops in |
| 4 | merge-sorted-arrays | done | in-place from the back: three pointers `p1`, `p2`, `write`; the larger tail value lands at `write` | - |
| 5 | kth-largest-element | done | quickselect: target slot `n-k`, partition, discard the side without it | - |
| 38 | top-k-frequent-elements | done | counts under each cell, then k highest picked, all cells of a winner lit | - |
| 57 | selection-sort-k-passes | own (done) | the tag "smallest" moving to each new smallest bar; one bar picked per pass; the run stops after k | pick bars: bars, a tag, and what every pass picked |
| 58 | count-smaller-numbers | own (done) | the blocks left of a column light up: they are the smaller numbers | columns: one block per number, a running total under each column |
| 59 | build-min-heap | own (done) | numbers leave the waiting row, join at the end and rise past larger parents | tree stage |

### Two pointers and sliding window (12)
| # | Slug | Status | Must be visible every step | Frame needs |
| --- | --- | --- | --- | --- |
| 1 | two-sum (Two Sum II, sorted input) | own (done) | `lo` + `hi` sum vs target; which pointer moves and why | strip: a bridge carries the sum between lo and hi |
| 44 | valid-palindrome | own (done) | ends moving inward, skipping non-letters, compared pair lit | strip: nested arcs join each mirrored pair |
| 45 | move-zeroes | own (done) | `write` boundary; non-zero copied forward; zeros filled after | tile row: value copied from read to write, free slots dashed |
| 46 | remove-duplicates-from-sorted-array | own (done) | `write` boundary; a duplicate skipped vs a new value copied | tile row: unique front, copy travels, last kept value marked |
| 15 | sort-colors | own (done) | three regions (0s, 1s, 2s) with `low`, `mid`, `high`; swap travels | tile row: fences 0s / 1s / ? / 2s, swapped tiles cross |
| 22 | container-with-most-water | done (first **scene**: water tank) | walls proportional to height; water between the pair up to the shorter wall; `width x level = area` gauge; best container as a dashed outline; the shorter wall's pointer steps inward | scene frame `water-tank` (built) |
| 23 | trapping-rain-water | own (done) | bars; water level per cell = min(left max, right max) - height; water fills | rain basin: water on a unit grid, wall lines from both sides |
| 47 | three-sum | own (done) | one fixed `i`, then `lo`/`hi`; duplicates skipped; triples collected | tile row: bracket joins i, lo, hi with the sum; triples collected |
| 19 | max-consecutive-ones-iii | done | variable window; zeros inside vs the allowance k; window grows/shrinks | - |
| 20 | minimum-size-subarray-sum | done | variable window; running sum vs target; shrink while sum still enough | - |
| 21 | longest-substring-without-repeating-characters | own (done) | variable window; set of letters inside; the repeat that forces a shrink | strip: window lens, clash arc, `seen` tray |
| 43 | best-time-to-buy-and-sell-stock | done (scene: price chart) | price line read day by day; level line from the cheapest day; bar height = profit; best trade kept dashed | scene frame `price-chart` (built) |

### Linked lists (5)
| # | Slug | Status | Must be visible every step | Frame needs |
| --- | --- | --- | --- | --- |
| 6 | reverse-linked-list | own (done) | `prev`, `curr`, `next`; each arrow flipping direction | chain: each arrow turns around |
| 24 | middle-of-linked-list | own (done) | slow moves 1, fast moves 2; slow is the middle when fast ends | chain: slow and fast tags |
| 25 | merge-two-sorted-lists | own (done) | two lists; the smaller head attached to the tail of the result | chain, 3 rows: nodes slide down into the merged row |
| 26 | linked-list-cycle | own (done) | slow/fast pointers; they meet inside the loop | chain with a back arrow; gap readout |
| 27 | remove-nth-node-from-end | own (done) | fast starts n ahead; both move; the link skips the target | chain: fixed-gap ruler, then an arrow under the removed node |

### Stacks and queues (5)
| # | Slug | Status | Must be visible every step | Frame needs |
| --- | --- | --- | --- | --- |
| 7 | valid-parentheses | own (done) | chars scanned; opener pushed; closer must match the top | strip + stack tray: an arc joins each closed pair |
| 28 | min-stack | own (done) | stack of (value, minimum so far); pop restores the old minimum | towers: values and mins side by side |
| 29 | evaluate-reverse-polish-notation | own (done) | number pushed; operator pops two and pushes the result | towers: one stack and a workbench for `a op b` |
| 30 | daily-temperatures | own (done) | monotonic stack of indices; a warmer day resolves waiting days | thermometers: measured wait, row of waiting days |
| 31 | implement-queue-using-stacks | own (done) | in-stack and out-stack; transfer happens only when out is empty | towers: plates poured one by one from in to out |

### Hashing (2)
| # | Slug | Status | Must be visible every step | Frame needs |
| --- | --- | --- | --- | --- |
| 32 | two-sum-hash-map | own (done) | for each x: is `target - x` already in the map? then store x | ledger: value to index, one look-up line |
| 33 | group-anagrams | own (done) | each word's sorted key; word dropped into that key's group | bins: letters slide into key order, word drops into its bin |

### Trees (7)
| # | Slug | Status | Must be visible every step | Frame needs |
| --- | --- | --- | --- | --- |
| 8 | binary-tree-level-order | own (done) | queue of nodes; one level processed at a time; output rows | tree stage: level band, queue row, answer grouped by level |
| 35 | maximum-depth-of-binary-tree | own (done) | recursion down, depth returned up; max of children + 1 | tree stage: level ladder, returned depth beside each node |
| 36 | invert-binary-tree | own (done) | each node's children swap places (nodes travel) | tree stage: subtrees travel, edges stay attached |
| 37 | lowest-common-ancestor-bst | own (done) | compare p, q to the node: both smaller go left, both larger go right, else it is the LCA | tree stage: p and q marks, path lights up, dead branches dashed |
| 34 | validate-binary-search-tree | own (done) | each node's allowed (low, high) range narrowing as you descend | tree stage: number line with the allowed stretch |
| 48 | diameter-of-binary-tree | own (done) | height returned up; at each node left height + right height tracks the best | tree stage: heights and the path that turns at each node |
| 49 | binary-tree-right-side-view | own (done) | level by level; the last node of each level is picked | tree stage: an eye with a line of sight |

### Graphs (5)
| # | Slug | Status | Must be visible every step | Frame needs |
| --- | --- | --- | --- | --- |
| 9 | number-of-islands | done | scan, count, flood fill with recursion stack | - |
| 39 | clone-graph | done | copy map, reuse breaks cycles, neighbour lists fill | - |
| 10 | course-schedule | own (done) | in-degree counts; zero in-degree taken; cycle if some remain | ring: arrows vanish when a course is taken; a circle stays lit |
| 11 | network-delay-time | own (done) | distances relaxing; the answer is the largest settled distance | ring: a dot carries the signal along each arrow; times fill in below |
| 40 | number-of-connected-components | own (done) | union-find: parent row, `find` path, `union` merging two groups; component count | groups: every group in its own box under its root, joined by edges; parent row beneath |

### Dynamic programming (7)
| # | Slug | Status | Must be visible every step | Frame needs |
| --- | --- | --- | --- | --- |
| 50 | climbing-stairs | own (done) | `dp[i] = dp[i-1] + dp[i-2]`; the two source cells lit | stairs: a real staircase, two hops land on the current step |
| 51 | house-robber | own (done) | `dp[i] = max(dp[i-1], dp[i-2] + house)`; which option won | dp row under houses; "skip it" and "rob it" cards with both totals |
| 52 | coin-change | own (done) | `dp[amount]` from `dp[amount - coin] + 1` per coin; best coin kept | dp row with the real coin pile above every amount; each coin's offer on its card |
| 53 | longest-increasing-subsequence | own (done) | for each i, scan earlier smaller values; best chain length | dp row under bars ranked by value; arrow from the run it extends |
| 54 | unique-paths | own (done) | grid cell = above + left; both sources lit | table: two arrows add up |
| 55 | longest-common-subsequence | own (done) | match: diagonal + 1; mismatch: max(up, left); the traced-back path at the end | table: diagonal on a match, route read back at the end |
| 56 | edit-distance | own (done) | insert / delete / replace sources lit; the cheapest chosen; traceback | table: three arrows, cheapest thick, route read back |

Counts (from the registry, 2026-12-27): own module 56, parent module 0, none 0 (56 total). Question 1 is "Two Sum II (sorted
input)" in the data (slug `two-sum`); `two-sum-hash-map` is the unsorted hash version.

### Lessons that had no animation (13, built 2026-12-27)

| Lesson | Status | Scene | What must be seen to change |
| --- | --- | --- | --- |
| counting-sort | done | `count-rows` | Equal values (3a, 3b) keep their order because the output fills from the back |
| two-pointers | done | `tile-row` | Both ends swap and step inwards until they meet |
| stack-basics | done | `towers` | Only the top can be read or removed |
| queue-basics | done | `queue-loop` | Head and tail go round the end of a fixed array |
| linked-list-reversal | done | `chain` | One arrow turns at a time; `next` keeps the rest from being lost |
| bst-insert | done | `tree-stage` | Each comparison rules out one side until a place is free |
| bst-traversals | done | `tree-stage` | The same walk; only the moment of writing changes the order |
| level-order | done | `tree-stage` | The queue holds exactly the nodes to visit next |
| heap-insert | done | `tree-stage` | Tree and array change together as the value rises |
| hash-table-chaining | done | `buckets` | key mod buckets picks the chain; only that chain is searched |
| union-find | done | `forest` | The small tree hangs under the large one; a find flattens its path |
| dp-1d | done | `dp-row` | Start a new run or extend the last one |
| dp-2d | done | `dp-grid` | Each cell takes the cheaper of above and left |

---

## 2. Engine capabilities needed first (build once, reuse)

Build these before the families that need them, in this order of payoff:

1. **List frame** - nodes in a row, `next` arrows that can flip, named pointers under nodes, an
   optional back-arrow for cycles, a second row for merge. Unlocks 5 linked-list questions.
2. **Tree builder** - parse a level-order list (`1,2,3,null,4`) into a `TreeFrame` with stable node
   ids, plus a recursion stack panel. `TreeFrame` and its renderer already exist (heap sort uses
   them); only the builder and traversal helpers are missing. Unlocks 7 tree questions.
3. **Large DP grid** - the current `GridView` is sized for flood-fill (cells ~70 px). DP needs
   labelled axes, a value in every cell, and a *dependency highlight* (which 1-3 cells this one
   was computed from) plus a traceback path. Unlocks 3 grid DP questions.
4. **DP row** - reuse `ArrayFrame.buffer` as the `dp[]` row under the input, with a
   `sources`-style highlight of the cells the current value depends on. Unlocks 4 DP questions.
5. **Bar mode with overlays** - bars exist; add a water fill and an "area" readout. Unlocks
   container-with-most-water and trapping-rain-water.
6. **Bucket frame** - for group-anagrams and a hash-table view: keyed groups that fill.

Each new capability ships with: renderer, unit test for its data shape, an overlap/clipping audit at
five sizes, and one real question using it. No capability is added without a question that needs it.

---

## 3. Order of work

1. The `wrong` ones: all done.
2. Pure two-pointer questions: all done (strip and tile-row scenes).
3. Stacks and queues: done (towers and thermometer scenes).
4. List frame, then the 5 linked-list questions: done (the chain scene).
5. Tree builder, then the 7 tree questions: done (tree-stage scene).
6. DP row, then 1D DP; large DP grid, then 2D DP: done (stairs, dp-row and dp-grid scenes).
7. Union-find, hashing, bucket frame, bars with overlays: done (groups, ledger, bins and water scenes).
8. The 6 questions that played their parent algorithm: done (halving, cards, bar-swap and ring scenes).

One question per step. Each step ends with the definition-of-done evidence from the quality bar.
