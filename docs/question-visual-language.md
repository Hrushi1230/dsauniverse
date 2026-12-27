# Question visual language: a scene per question

Goal: every practice question gets an animation drawn in **its own visual language**, built from
the things the question is about (water in a tank, a chain of list nodes, a stack of plates, a
grid of dependencies), not one generic row of boxes with highlights. Drawn in SVG, laid out so
nothing overlaps *by construction*, and held to [visualizer-quality-bar.md](./visualizer-quality-bar.md).

This replaces "use the array view and recolour it" as the default. The array view stays where the
question really is an array scan (binary search, sorting, sliding window) and gets polish; every
other family gets a scene.

---

## 1. What the research says (and the rules it gives us)

| Finding | Source | Rule for scenes |
| --- | --- | --- |
| A picture helps only when its mapping to the concept is **accurate**; decorative images give no dual-coding benefit, and a visual that misrepresents a quantity creates misconceptions. | Paivio / Clark & Paivio 1991; dual-coding critiques | **S1.** Every visual quantity is *proportional* to the thing it stands for (water depth = min height, arrow direction = `next` pointer). No decorative objects. |
| Abstract ideas become learnable through concrete metaphors, then the metaphor is faded toward the abstract form ("concreteness fading"). | Dual coding in education; concreteness fading | **S2.** Each scene is a concrete picture (water, chain, stack) that always shows the abstract numbers beside it, and the numbers stay when the picture is simplified. |
| Learning from visualizations follows what the learner *does*, not how pretty it is. | Hundhausen et al. 2002; Naps et al. 2002 | **S3.** Every scene has presets (best / worst / edge) and the Example picker; prediction mode is the next engagement step. |
| Animation vanishes; learner pacing and segmenting fix it. | Ayres & Paas; learner-control paper | **S4.** One change per step; every step ends in a complete picture; step back and scrub always work. |
| Animate `transform` and `opacity` (compositor, no layout/paint); avoid animating `x`, `y`, `width`, `r`, `d`, or blur filters; set `transform-origin`; group objects and animate the group; keep the number of animated elements modest. | SVG animation performance guides | **S5.** Scenes animate transforms and opacity only. Water rises with `scaleY` from a fixed baseline, objects slide with `translate`, lines draw with `pathLength`. No `feGaussianBlur` glows. |
| Motion's `pathLength`, `layout`, variants and `stagger` cover line-drawing, reordering and sequencing. | Motion docs (react-svg-animation, react-motion-component) | **S6.** Use them: edges and arrows draw in, reorders slide, groups stagger. |
| Label placement that avoids collisions uses candidate positions, a first-free check against everything already placed, priorities, and hides a low-priority label rather than overlap. | Fast label overlap detection (UW IDL), Vega-Lite label layout, avoid-overlap | **S7.** All text goes through one shared `placeLabels` (candidates + priority + hide). Overlap is impossible by construction and *tested* as a property. |
| Duration 100-500 ms; shortest that is not jarring. | NN/g | **S8.** Existing timing model (min(400 ms, 70 % of step interval)) applies unchanged. |
| Reduced motion and non-colour cues (WCAG 2.3.3, 1.4.11). | W3C | **S9.** Every state has an icon or shape cue besides colour; reduced motion = jumps. |

Sources: see the list at the end of `visualizer-quality-bar.md`, plus MDN/Motion docs
(https://motion.dev/docs/react-svg-animation), the UW label-layout paper
(https://idl.cs.washington.edu/files/2021-FastLabels-VIS.pdf) and Vega-Lite's label layout
(https://arxiv.org/html/2405.10953v1), and Paivio's "Dual Coding Theory and Education".

---

## 2. Architecture: scenes, laid out first, drawn second

**Frame kind `scene`.** `Frame` gains `{ kind: "scene"; scene: <id>; ...data }`, a discriminated union
with one member per scene family (water tank, list chain, stack tower, ...). The engine module
emits plain data; it never draws.

**Renderers are pure** (`src/components/viz/scenes/<Name>Scene.tsx`): `(frame, size) => SVG`. No
stores, no registry, no router (AGENTS.md section 5). A single `SceneView` dispatches on `scene`.

**Layout is a pure function, tested for overlap** (`src/lib/scenes/<name>Layout.ts`):
`layout(data, {width, height}) -> { boxes, labels, scale }`. It returns every box the scene will draw
(objects, labels, gauges). A property test sweeps hundreds of inputs and asserts:
1. no two boxes intersect (labels included),
2. everything is inside the canvas,
3. text is >= 12 px after scaling.
So "no overlap" is a proven property of the layout, then confirmed by looking in the browser.

**Shared helpers** (`src/lib/scenes/`): `rect.ts` (overlap, union, inset), `placeLabels.ts`
(candidate positions, priorities, hide-if-impossible; generalises `lib/edgeLabels.ts`),
`fit.ts` (scale content to the measured canvas, never below the text floor).

**Shared primitives** (`src/components/viz/scenes/primitives/`): `Pointer`, `Token` (a value
that travels), `Arrow` (draws in with `pathLength`), `Gauge` (numeric readout with a
proportional bar), `Plate` (stack item). Each uses state colours + an icon (S9).

**Per-scene definition of done** = the quality bar, plus: layout property test, a screenshot at five
viewports read by the auditor, and the animation uses only transform/opacity/pathLength (S5).

---

## 3. The scene for every question

Columns: **Scene** (the visual world), **Looks like**, **Signature motion**, **Gauge** (the live
number that stays beside the picture).

### 3.1 Searching (already good: keep the band, polish)
| Question | Scene | Looks like | Signature motion | Gauge |
| --- | --- | --- | --- | --- |
| binary-search-classic, linear-search-find-target | Search band | cells in a row; the live window is a lit band, discarded cells fade | the band narrows; the probe cell lifts | window size |
| first-bad-version | Release timeline | versions as ticks on a line, good = solid, bad = hatched, boundary flag | the flag slides to the first bad | versions left |
| search-insert-position | Insertion gap | cells with the gaps between them as targets | a marker settles into a gap | slot index |
| search-rotated-sorted-array | Ring cut | the array drawn as a ring broken at the pivot, sorted half shaded | shading flips to the ordered half | half in order |
| find-minimum-in-rotated-sorted-array | Ring cut | same ring; the minimum is the seam | window closes in on the seam | candidate |
| peak-index-in-mountain-array | Mountain | values as a mountain profile with a hiker marker | the marker climbs the uphill side | slope up/down |
| koko-eating-bananas | Speed dial | candidate speeds as a dial; piles as stacks of bananas, hours as a progress bar | the dial narrows; piles drain per hour | hours vs budget |

### 3.2 Sorting and selection
| Question | Scene | Looks like | Signature motion | Gauge |
| --- | --- | --- | --- | --- |
| bubble-sort-steps | Bar race | bars by height; sorted tail locks | adjacent bars swap with an arc | swaps |
| insertion-sort-list | Card hand | a hand of cards; the key is lifted out | cards slide right, key drops in | shifts |
| merge-sorted-arrays | Two lanes + back-fill | nums1 lane with free slots, nums2 lane | the biggest tail value drops into the last slot | free slots |
| kth-largest-element | Quickselect lane | window over the array, target slot flag | pivot partitions, losing side fades | window size |
| top-k-frequent-elements | Tally board | input row with a tally under each value, then ranked podium | tallies grow; winners step onto a podium | k left |
| sort-colors | Flag lanes | three lanes (0s, 1s, 2s) with `low/mid/high` markers | a token slides to its lane | lane counts |

### 3.3 Two pointers and windows
| Question | Scene | Looks like | Signature motion | Gauge |
| --- | --- | --- | --- | --- |
| two-sum (sorted) | Pointer strip | cells with two arrows `lo/hi` and a sum bubble between them | arrows step inward, bubble recomputes | sum vs target |
| valid-palindrome | Mirror | the string folded on its midline, matched pairs light | the two ends step inward | pairs matched |
| move-zeroes, remove-duplicates | Write head | a read cursor and a write head over one strip | non-zero values slide to the write head | write index |
| three-sum | Anchor + pair | an anchor cell, then a pointer strip inside the rest | anchor steps; pair sweeps | triples found |
| container-with-most-water | **Water tank** | walls as bars; water between the two chosen walls up to the shorter one | water level scales (scaleY); the shorter wall hops inward | area |
| trapping-rain-water | **Rain basin** | terrain bars; rain fills basins to the level `min(maxL, maxR)` | water rises per cell, level lines draw in | water so far |
| max-consecutive-ones-iii | Window lens | a lens over the strip; flips shown as a bridge over each 0 | lens stretches right, shrinks left | flips used / k |
| minimum-size-subarray-sum | Window lens | lens with a sum gauge filling toward the target | gauge fills; lens shrinks while full | sum / target |
| longest-substring-without-repeating | Window lens | lens over letters with a "letters inside" tray | repeated letter pops out of the tray | length |
| best-time-to-buy-and-sell-stock | Price chart | a price line chart; buy flag at the running low, sell flag at the day | profit bar between the flags | best profit |

### 3.4 Linked lists
| Question | Scene | Looks like | Signature motion | Gauge |
| --- | --- | --- | --- | --- |
| reverse-linked-list | **Chain** | nodes with `next` arrows; `prev/curr/next` tags | each arrow flips direction (rotate 180 about the node) | reversed count |
| middle-of-linked-list | Runner track | chain with a slow and a fast runner | fast hops 2, slow hops 1 | steps |
| merge-two-sorted-lists | Zipper | two chains feeding one result chain | the smaller head links onto the tail | merged length |
| linked-list-cycle | Loop track | the chain bends back on itself; two runners | runners lap until they meet | gap |
| remove-nth-node-from-end | Gap ruler | a ruler of length n between two pointers | both advance; a link skips the target node | gap n |

### 3.5 Stacks, queues, hashing
| Question | Scene | Looks like | Signature motion | Gauge |
| --- | --- | --- | --- | --- |
| valid-parentheses | Bracket stack | the string above a tower of open brackets | push slides in, a matching pop draws an arc to its partner | stack depth |
| min-stack | Twin tower | each plate shows (value, min) | push/pop slide, the min column updates | current min |
| evaluate-reverse-polish-notation | Expression + operand tower | tokens in a row, numbers stack up | an operator takes two plates and returns one | stack top |
| daily-temperatures | Thermometers | day bars as thermometers; waiting days in a stack | a warmer day pops and measures waiting days | days waited |
| implement-queue-using-stacks | Two towers | in-tower and out-tower | transfer pours plates from in to out | sizes |
| two-sum-hash-map | Ledger | a ledger of seen values and their index | lookup of `target - x` lights a ledger line | seen count |
| group-anagrams | Sorting bins | words dropped into bins labelled by sorted key | a word's letters sort, then it falls into its bin | groups |

### 3.6 Trees
| Question | Scene | Looks like | Signature motion | Gauge |
| --- | --- | --- | --- | --- |
| binary-tree-level-order | Tree + queue lane | the tree with a queue beside it, level bands | a band sweeps level by level | level |
| maximum-depth-of-binary-tree | Depth ladder | the tree with a depth ruler at the side | recursion goes down, depths return up as badges | depth |
| invert-binary-tree | Mirror swap | the tree; each node's children trade places | subtrees slide across (translate) | nodes swapped |
| lowest-common-ancestor-bst | Path glow | the tree with the p and q paths drawn | both paths draw down until they split | LCA value |
| validate-binary-search-tree | Range bars | each node with its allowed (low, high) interval bar | the interval narrows as you descend | violations |
| diameter-of-binary-tree | Longest path | height badges and the longest path through a node | the path draws in; best updates | diameter |
| binary-tree-right-side-view | Eye view | the tree with an eye on the right and the visible nodes lit | level by level, the last node lights | view list |

### 3.7 Graphs and unions
| Question | Scene | Looks like | Signature motion | Gauge |
| --- | --- | --- | --- | --- |
| number-of-islands | Island map | grid map, land and water; each island gets a colour | flood fill spreads outward | islands |
| clone-graph | Twin graphs | the original and the copy side by side | copy nodes appear; links draw in | copies |
| course-schedule | Dependency layers | courses as a DAG with in-degree badges | zero in-degree nodes lift off into the order | in-degrees left |
| network-delay-time | Signal map | the network with a pulse spreading from the source | the pulse reaches nodes; times appear | max time |
| number-of-connected-components | Merging islands | nodes as blobs; a parent-array strip | `union` pulls two blobs into one colour | components |

### 3.8 Dynamic programming
| Question | Scene | Looks like | Signature motion | Gauge |
| --- | --- | --- | --- | --- |
| climbing-stairs | Staircase | stairs with the ways-count on each step | two arrows from the previous steps sum into this one | ways |
| house-robber | Street | houses with loot; rob/skip lanes | the better of two lanes flows into this house | best loot |
| coin-change | Coin lanes | amount strip; each coin is a lane that jumps back by its value | the best coin's jump arrow draws | min coins |
| longest-increasing-subsequence | Arc chain | sequence with arcs between increasing pairs | the best chain glows | LIS length |
| unique-paths | Route grid | grid; each cell = above + left | two arrows converge, number counts up | paths |
| longest-common-subsequence | Match grid | grid with both strings on the axes; matches on the diagonal | fills row by row, then traceback draws | LCS length |
| edit-distance | Edit grid | same grid with insert/delete/replace arrows | cheapest of three arrows lights; traceback | distance |

---

## 4. Order of execution

Each step is one scene family, built by `animation-builder`, verified by `animation-verifier`
(layout property test included), reviewed by `visualizer-ui-auditor` at five viewports, and fixed.

1. **Foundation (this commit):** `scene` frame kind, `SceneView` dispatcher, `rect`/`placeLabels`/`fit`
   helpers with property tests.
2. **Pilot: Water tank (container-with-most-water): DONE.** Proves the whole path end to end with a scene
   whose picture is the lesson.
3. Rain basin (trapping-rain-water) reuses tank primitives.
4. Chain (5 linked-list questions): the biggest unlock, then Stack tower (5), Tree stage (7),
   DP grids (7), Window lens (4, upgrading the generic window modules), the remaining one-offs.
5. Polish the existing array/graph modules to the same standard (search band, sort bars).

Open problems recorded, not hidden: phone controls below the fold, 20-value inputs on a phone, a
prediction ("what happens next?") mode.

---

### 4b. Why the scenes are 2D [research, 2026-12-26]

Search excerpts and abstracts only, not full papers:
- For data structures, one direct 3D-vs-2D result was found: a 45-student study by the authors of the 3D tool
  (IEEE 11502881). Too thin to justify a 3D library, occlusion and hard-to-read numbers.
- 3D does help in anatomy (meta-analysis of 39 RCTs, PMC11055294), where the subject itself is spatial.
- What learners do matters more than how it looks (Hundhausen et al. 2002). The next big gain is therefore a
  "what happens next?" mode, not depth.

Second scene built: **price chart** (`lib/scenes/priceChartLayout.ts`, `PriceChartScene.tsx`). Reusable idea: put
the numbers in a table lined up under the points, so no label ever has to dodge a zigzag line.

## 5. Pilot result: what to reuse (water tank, done)

Built: `engine/algorithms/containerWithMostWater.ts`, `lib/scenes/waterTankLayout.ts` (+ property test),
`components/viz/scenes/WaterTankScene.tsx` and `primitives.tsx`.

Worth extracting (already in `primitives.tsx` / `lib/scenes`): `SceneText` (text drawn centred in a layout box),
`HatchPattern` (shape cue for "left out"), `GaugeBar` (track + `scaleX` fill), `useAfterFirstRender` (fade in only
things that appear later), `textWidth`/`fontFor`/`FONT_FLOOR` (monospace width estimate, 12 px floor), and the
`placeLabels` + `fitScale` pair.

Lessons the next scenes should copy:
- The layout returns two lists, `boxes` (must be disjoint) and `overlays` (water, level line, dashed outline,
  gauge fills: allowed over submerged walls, never over text). The test names each allowed overlap.
- Fixed-slot text (gauge, tags, height labels) is placed by construction; only floating labels (the optional
  "shorter" text) go through `placeLabels`. Tags that can collide are spread by a forward/backward pass.
- Reserve everything for the whole run (gauge rows depend on width only), so the drawing never moves between steps.
- The biggest bug was vertical budget, not overlap: at 1280x720 the canvas has only about 200 px under the legend,
  and a fixed `min-h` slid the drawing under the sentence card. The root now stretches to its box (`self-stretch`,
  `lg:min-h-0`) and the layout compacts by height (one gauge row, no headroom line). Test short canvases (200-280 px).
- Frames carry the data the picture needs (`level`, `verdict`, `stage`, `pointers`), so the oracle reads the frame.
- Water: a `scaleY` rise from the baseline measured at 0 -> 35.9 px with the bottom edge fixed; reduced motion jumps.

### 5b. Round two (auditor findings on the pilot) and what it taught

Changes: the width is drawn (a dimension line between the two pointer tags, labelled "width N"), the water
depth has a tick and label, heights sit on top of the walls, positions are small muted numbers under the
ground, and pointer tags are plain `L`, `R`, `best` (a position can no longer be read as a height). The move
step keeps a ghost of the container just measured, hatches the dropped wall, draws an inward arrow
(pathLength) and one caption ("dropped wall can't do better"). The dashed best outline has its own
"best so far N" label, equal walls get one caption ("equal: both set the level") whose strip is always reserved,
and the final frame hatches only walls a pointer really moved past.

Reuse these in the next scenes:
- Frame data should say what the picture needs for the move: `drop {wall, to, ghost}` made the ghost and arrow
  trivial and testable, and let the oracle check them against the previous frame.
- Paint a state only while its meaning is true (`frontier` = "shorter wall" only while water is shown). A legend
  entry that is false in one phase is a bug even if the colour looks right.
- `place()` in the layout: one label at a time, a list of anchors to try (above the wall, above the level line,
  nudged sideways, in the free caption strip), first clear one wins; a required label may cross only a dashed line
  (drawn with a halo) as a last resort; an optional one is dropped. This replaced one big `placeLabels` call.
- Reserve a caption strip and a row for the tallest wall's label; keep the plot top fixed.
- Thin columns (phone, 16 walls): label only the pointer walls and every second wall, and make the "this wall
  sets the level" marker a badge wider than the wall.
- A short number next to a tick can be mistaken for a wall height: the short label is "lvl 6", never a bare "6".
- Text placed on translucent water is fine (a tint, not an object); text on walls, labels or lines is not.
- A label the sentence relies on needs a chain of fallbacks that ends somewhere legal, and a test that it is
  present whenever it physically fits ("text wider than the gap" is the only excuse). If it cannot be drawn,
  drop its marker too: a bare tick with no label is an unexplained mark.
- Every wall the step sentence names (pointers, and the dropped wall on a move) is a required label, even on
  thin columns.
- Plot height is the number to watch: at 1280x720 the canvas is about 279 px and the plot 140 px (it was 110);
  1366x768 gives 182, 1024x768 188, 1440x900 265, 390x844 147, 820x1180 229, 2560x1440 787.
