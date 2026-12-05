# Algora — Animation Language (Phase 1)

Status: **design document. No code changed.** Part of [ui-animation-roadmap.md](./ui-animation-roadmap.md).

How to read the tags:
- **[source]** comes from a paper I read the abstract or summary of via search (cited below). I did not read the full texts.
- **[measured]** observed in Algora in Phase 0.
- **[decision]** my design choice. A choice, not a finding. Numbers marked *to tune* are starting values that Phase 3 must test with real playback, not facts.

## 1. What the research says (and what it does not)

1. **Watching is the weak part; doing is the strong part.** In Hundhausen, Douglas and Stasko's meta-study of algorithm-visualization experiments, how students *used* a visualization mattered more than what it showed. Of the studies where learners were actively engaged, 10 of 12 found a significant learning effect; of those that only had learners watch, 3 did. [source 1] *Consequence:* a smoother animation alone will not teach. The player needs prediction and interaction, not only prettier motion.
2. **Animation is not automatically better than static pictures.** Tversky, Morrison and Bétrancourt found that where animation beat static graphics, the animated version usually also carried more information or interactivity. [source 2] *Consequence:* every moving thing must carry information a still frame cannot, and every claimed benefit gets tested.
3. **Two design principles.** *Congruence:* the picture's structure should match the idea in the learner's head. *Apprehension:* it must be easy to perceive correctly. Animations commonly fail because they are too fast or too complex to perceive, and learner control over speed (view, review, stop, start, zoom) eases this. [source 2] *Consequence:* speed, step-back and pause are core features, not extras.
4. **Learners need a model of what the machine is doing.** Sorva's work on visual program simulation argues learners must build an explicit model of how a program executes and how data and control change over time, and that tools help when embedded in teaching and when learners interact. [source 3] *Consequence:* show the hidden state (stack, queue, table, distances) that is the actual model, and let the learner act as the machine.

Sources:
1. Hundhausen, Douglas, Stasko, "A Meta-Study of Algorithm Visualization Effectiveness", J. Visual Languages & Computing 13(3), 2002 — https://www.semanticscholar.org/paper/A-Meta-Study-of-Algorithm-Visualization-Hundhausen-Douglas/753e90a9827481e3eea3725ee47393813df14ce2
2. Tversky, Morrison, Bétrancourt, "Animation: can it facilitate?", Int. J. Human-Computer Studies 57, 2002 — https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf
3. Sorva, "Visual Program Simulation in Introductory Programming Education", Aalto, 2012 — http://lib.tkk.fi/Diss/2012/isbn9789526046266/

## 2. Principles for Algora [decision]

P1. **Motion means data movement.** If a thing moves, a value moved, a pointer moved, or a relationship changed. No decorative motion. Colour changes alone never represent a move.
P2. **One change per step, one sentence per change.** A step changes what the narration names and nothing else, so the eye and the sentence stay together (apprehension).
P3. **Show the hidden model.** Anything the algorithm keeps in memory (queue, stack, distance table, count array, call stack, hash buckets, DP table) is drawn in the layout, never hidden. [measured: today `keyvalue` and `log` panels are computed but never shown.]
P4. **Time belongs to the learner.** Pause, step forward/back, scrub and speed are always available on every device. Animation duration follows speed (P6).
P5. **Doing beats watching.** Each question gets a "predict the next step" mode before the reveal (Section 5).
P6. **Duration is a function of speed.** The animation of one step must finish before the next step starts, at every speed. [measured: at 4x steps arrive every about 229 ms against a 350 ms tween defined in code.]
P7. **Back is back.** Stepping back plays the reverse movement or jumps cleanly, never a forward-style tween into the past.
P8. **Same thing, same look.** One state vocabulary across every algorithm (Section 4). Existing eight cell states and edge states stay.
P9. **Information survives without motion.** With reduced motion on, every step still shows its full change (jumps with highlights and the narration). Reduced motion removes movement, not meaning.

## 3. Motion vocabulary: concept to movement [decision]

Each row says what must happen on screen and which Algora frame carries it. "Today" is from the code reading and Phase 0.

| Concept | Required movement | Carrier | Today |
|---|---|---|---|
| Compare two items | Both highlight in the compare state; a connector or shared label links them for the step | array/tree/graph cell state | colour only; works |
| Swap | The two cells travel along crossing paths and exchange places; nothing else moves | array, stable cell identity | **snaps** [measured] |
| Pointer move | Pointer glides to the new index; the arithmetic note updates | array pointers | works (real slide) |
| Range shrink / discard | Discarded cells deflate; kept range bracket contracts | array ranges | works, best part of the engine |
| Write into a buffer (merge, counting sort) | Value copies from source row to destination row; source stays | needs a second array row | **missing** |
| Insert / shift (insertion sort, array insert) | Cells slide one slot; gap opens and closes | array | snap |
| Enqueue / dequeue | Item slides into the back / out of the front of the queue | queue panel | fade only |
| Push / pop | Item rises onto / leaves the top of the stack | stack panel | fade only |
| Recursion call | A frame is added to a call-stack panel with its arguments; return pops it and shows the value | **new call-stack panel** | missing |
| Visit a node | Visit token moves along the edge to the node; the node switches to visited | tree/graph | colour only |
| Examine an edge | Edge strokes from source to target, then settles as tree, rejected or idle | tree/graph edge | colour only |
| Relax an edge (Dijkstra) | Old distance label is replaced by the new one with a visible old-to-new change; edge marked | graph + distance table | table hidden [measured] |
| Tree insert / rotate | New node appears at its parent, then settles; rotations move subtrees | tree, node position tween | pop-in |
| Linked-list relink | The `next` arrow detaches and re-attaches; pointer labels (prev, curr, next) move | **new linked-list frame** | missing |
| Hash insert | Key flows to its bucket; chain grows | **new bucket frame** | missing |
| Union / find | Parent pointer changes; path compression redraws links | graph + parent array | missing |
| DP cell fill | Dependency cells highlight and arrows point into the cell being computed, then the value appears | table frame | table renderer exists, no modules |
| Window grow / shrink | Window bracket expands or contracts around kept cells; running sum updates | array ranges | fixed-size only |

## 4. State vocabulary [decision, mostly existing]

Keep the eight cell states already in `engine/types.ts`: `idle`, `active`, `visited`, `frontier`, `found`, `excluded`, `compare`, `sorted`; edge states `idle`, `active`, `tree`, `rejected`. Colour is never the only signal: the existing state icons stay. Phase 0 found no state problem; the gaps are in movement and hidden panels, not in colour.

## 5. Interaction model [decision]

- **Predict mode (opt-in per step).** Before a pointer move, branch choice or swap decision, the learner picks the outcome (for example "go left / go right / found"). The step then reveals, and the result is recorded. Supported by source 1 (active engagement) and source 3 (learner as the machine). Tracked outcomes feed the existing XP/review systems only after a separate decision.
- **Tweak the input.** The input panel stays; changing the input re-runs the same animation, so the learner can test a guess.
- **Narration stays one sentence** (already in the engine contract: `Step.narration`), with the optional `detail` for depth.
- **Decided: prediction is optional practice.** It never blocks stepping, autoplay or scrubbing. A learner can ignore it and still watch every step.

## 6. Timing model [decision, to tune]

- Step interval = base interval / speed (already `900/speed` ms).
- Animation duration per step = min(own natural duration, 70 % of the step interval). *To tune.* At 4x (about 225 ms) the movement shortens rather than overlapping the next step. At 4x and above, small moves may drop to a direct jump with highlight.
- Speeds: keep 0.25x to 4x; show the current value as text next to the control.
- Pause always shows the finished state of the step, never a half-moved frame.
- Back and scrub jump to the finished state of the target step. A reverse tween is optional and only for single-step back. *To tune.*

## 7. Reduced motion [decision]

One source of truth: the in-app setting OR the OS setting, read through the existing `useIsReducedMotion` and applied to all viz components. [measured gap: the viz components read the OS setting only.] With it on: no autoplay, no tween, steps are jumps; highlights, icons, narration and panels carry the full change.

## 8. Acceptance tests (what "done" means)

Automated, in a real browser:
- Swap: each swapped cell is observed at several intermediate positions between start and end (Phase 0 saw zero).
- Timing: at every speed the animation finishes before the next step.
- Panels: every aux panel an algorithm produces is visible in the layout at 390, 820, 1280 and 2560 px.
- Reduced motion on: positions jump, no intermediate frames, every panel and narration still updates.

Manual:
- Each module's animation is reviewed step by step against its narration by someone who is not its author. Not "looks good": each step must show exactly the change the sentence names.

## 9. Modern implementation direction [decision, with sources]

Decided: **no competitor comparison.** The target is the best modern animation for learning DSA on Algora, not a copy of an older tool. (A short VisuAlgo probe was run and discarded: it sampled only 20 frames in a throttled pane and proves nothing.)

- **Use what is already installed.** `framer-motion` 12 (Motion for React) is a dependency and already drives pointers and ranges. Its `layout` prop animates position changes with transforms, and `layoutId` links two elements across a change. [source 4] That is the route for swaps: give each array element a stable identity (its original index, not `value#index`), and a swap becomes a real travel. Keep `layoutId` components outside `AnimatePresence`, since combining them can look broken. [source 4]
- **Curved paths for swaps.** Motion supports an `arc()` path for layout transitions [source 4], which lets two swapping cells pass over and under each other instead of through each other. Needs a prototype to confirm it looks right.
- **Duration range.** NN/g's guidance: most UI animation runs 100 to 500 ms, 100 to 400 ms in most cases, simple feedback about 100 ms, larger movements 200 to 300 ms; use the shortest time that is not jarring. [source 5] Section 6 therefore caps one step's movement at 400 ms at 1x and shrinks it with speed.
- **Springs vs tweens.** One blog suggests a layout spring around `duration 0.55, bounce 0.1` as a default [source 4]; that is one author's suggestion, so test against fixed-duration tweens in Phase 3 rather than adopting it.

Sources:
4. Motion docs, Layout Animation — https://motion.dev/docs/react-layout-animations
5. Nielsen Norman Group, "Executing UX Animations: Duration and Motion Characteristics" — https://www.nngroup.com/articles/animation-duration/

## 10. Open items before Phase 3

1. (Removed: reference-tool comparison, see Section 9.)
2. ~~Prediction optional or gating~~ — decided: optional (Section 5).
3. Decide timing numbers by playing back the first rebuilt module at real speeds (Section 6).
