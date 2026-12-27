# Algora visualizer quality bar

The standard every algorithm animation must meet before anyone (human or agent) calls it done.
It exists because "the numbers are right" and "a student learns from it" are different claims,
and the first one is the only one automated tests can prove. Everything here is either backed by
a cited source or by a defect we actually shipped and measured in this repo.

Status legend used below: **[research]** comes from a cited source, **[measured]** comes from a
defect found in this project, **[decision]** is a choice we made.

---

## 1. What the research says, in one page

1. **Engagement beats prettiness.** In the experiments reviewed (sources count 21 or 24), 10 of 12 that varied what the
   learner *did* showed a significant learning effect; only 3 of 9 that varied just how the
   algorithm was *drawn* did (Hundhausen, Douglas & Stasko 2002). Naps et al. (ITiCSE 2002) order engagement:
   viewing, responding (answering questions about it), changing (editing the input),
   constructing, presenting. [research]
   *Consequence:* a beautiful passive animation is not enough. Every module needs custom input
   and presets that show the best, worst and edge cases; "predict the next step" is the planned
   responding mode.
2. **Animation vanishes; the learner must be able to catch up.** The transient-information effect
   (Ayres & Paas 2007): information that disappears before it is processed costs learning.
   Pace control (pause, step back, scrub) and segmenting are the standard remedies; in one study
   (the learner-control paper in the sources), an animation with no learner control did no better
   than having no animation. [research]
   *Consequence:* step forward and back must always work, and a step must end in a readable,
   complete picture, never a half-moved frame.
3. **Mayer's multimedia principles** (200+ experiments): *coherence* (cut anything that does not
   teach), *signaling* (cue what matters: arrows, highlights), *spatial contiguity* (words next
   to the thing they describe), *temporal contiguity* (words and picture at the same moment),
   *segmenting* (learner-paced chunks), *redundancy* (do not say the same thing in three places).
   [research]
   *Consequence:* the sentence for a step sits directly under the drawing; one change per step;
   no decorative motion; do not repeat the same number in a badge, a label and the sentence.
4. **Congruence and apprehension (Tversky et al. 2002).** Motion should match the meaning
   (something moves because data moves) and be slow and clear enough to perceive. Many "animation
   helps" results turn out to come from extra information or interactivity, not the motion. [research]
5. **Motion accessibility.** WCAG 2.3.3 (AAA): non-essential motion triggered by interaction must
   be disable-able; 2.2.2 (A): auto-starting motion over 5 s needs pause/stop; 1.4.11 (AA): icons and
   control borders need 3:1 contrast. Colour fades and opacity changes are not "motion animation"
   under 2.3.3. [research]
6. **Duration.** UI animation runs 100-500 ms, mostly 100-400 ms; use the shortest that is not
   jarring (NN/g). [research]

---

## 2. Rules, each with a gate

Every rule has a check a person can run. "It looks fine to me" is not a check.

### A. Truth (the screen says what the sentence says)
- **A1.** Every value named in a narration sentence is the value in the cell/node the frame
  highlights. Gate: the module's sweep asserts this per frame.
- **A2.** The picture is the algorithm's real state. If the code overwrites a row, the drawing may
  not keep showing the old values (merge sort did this; fixed with a second row). Gate: sweep
  compares the frame against an independent re-computation of that step.
- **A3.** Counters only rise; the final frame equals the independent answer. Gate: sweep.
- **A4.** Code line highlighted exists in JS, TS and Python for every step. Gate: sweep via
  `resolveCodeLine`.

### B. Clarity (one idea per step)
- **B1.** One change per step. A step that moves a pointer *and* swaps *and* discards is three steps.
- **B2.** State is never carried by colour alone: every state has an icon and a legend label.
  Legend wording is keyed by slug in `tokens.ts` and must describe *this* question, not a generic
  state ("Thrown away", not "Excluded").
- **B3.** Colour meaning must not contradict feeling: red is used for "being compared" in the
  shared palette, so a *good* event (a cycle being stopped, an answer found) must not use it.
  [measured: clone-graph reuse flash was red]
- **B4.** Legend labels must be true in every phase the module has. A label that is right while
  counting and wrong while picking is a bug. [measured: "Not counted yet" shown while picking]
- **B5.** Do not show the same number twice. [measured: Dijkstra drew every distance as badge and label]

### C. Layout (the animation is the biggest thing; nothing covers anything)
- **C1.** The drawing is the largest element in the stage. Gate (1440x900): array cells >= 55 px
  wide for <= 8 values; graph canvas >= 340 px tall.
- **C2.** The step sentence is directly under the drawing, 16 px, with "Why?" for detail.
- **C3.** Zero overlaps: no label over a node, badge, icon or another label; no drawn shape under
  the sentence card or stage header; no bracket or tick through index numbers. Gate: DOM
  rectangle test in the audit (see `visualizer-ui-audit` skill).
- **C4.** Zero clipping: every control and every panel fully visible or scrollable at 1280x720,
  1440x900, 2560x1440, 820x1180, 390x844. No horizontal overflow.
- **C5.** Text size in real pixels: node/cell labels 14-18 px (>= 12 px on the smallest canvas),
  never shrinking to 6 px or growing to 32 px with screen size.
- **C6.** Side panels sit beside the drawing, never on top of it. Panel labels must fit their chips
  (`clone(1)` overflowed a chip; use the bare id). [measured]

### D. Motion
- **D1.** Motion shows data moving: a value that changes slot travels there (stable identity,
  `lib/arrayIdentity`); an edge that becomes part of the answer draws in; a discard deflates.
  No decorative motion.
- **D2.** Step motion <= min(400 ms, 70 % of the autoplay interval); finishes before the next step
  at every speed (0.25x-4x). Gate: the Playwright timing test.
- **D3.** Only a single step forward or back animates; scrub, first/last, replay and a new run jump
  to the finished state.
- **D4.** Reduced motion (OS setting or the in-app toggle) means jumps and no autoplay, with
  narration and highlights carrying the whole change.

### E. Engagement
- **E1.** Presets cover: the textbook case, a worst case, an edge case (empty/single/duplicates).
- **E2.** Custom input is validated with a message that says what to fix.
- **E3.** (Planned) optional "what happens next?" prediction before a step is revealed.

### F. Proof (how "done" is established)
- **F1.** **Oracle sweep.** Exhaustive for small inputs plus random for larger, against an
  *independent* implementation (a plain sort, a union-find, a tally, a brute-force clone) - never a
  second copy of the same algorithm.
- **F2.** **Mutation check.** Break the module on purpose in at least three ways (wrong comparison,
  wrong branch, off-by-one, wrong counter, wrong colour state); the sweep must fail each time and
  pass again once restored. [measured: two early tests passed under a deliberate bug because the
  reference never ran on the frames that mattered]
- **F3.** **Look at it.** Open the real page at 1440x900, 1280x720 and 390x844, step to the
  middle and end of a run, **read the screenshots**, and write down every defect before declaring
  done. Automated checks found zero of: overlapping chips, a red success colour, a
  half-linked-edge that looked finished, a bracket through the digits. [measured]
- **F3b.** A change to shared code (legend, panels, stage, array/graph sizing) must be re-audited on at
  least five OTHER modules at 1280x720, not just the one being built; a good result for one question
  hid regressions in six others. Also measure that the drawing's top edge does not move between steps
  (the legend and side panels must keep a stable height), and that HTML footer pieces do not overlap
  (the SVG overlap check cannot see them).
- **F4.** Gates: `bun run verify` (typecheck, lint, tests) and the e2e suites pass; throwaway
  harnesses deleted; roadmap and catalog updated.

---

## 3. Definition of done (copy into the final report)

```
[ ] A1-A4  narration/screen/oracle/code lines verified by sweep (state N runs, 0 failures)
[ ] B1-B5  one change per step; legend true in every phase; colour semantics sane
[ ] C1-C6  measured at 5 sizes: canvas size, overlaps 0, clipped 0, text >= 12 px
[ ] D1-D4  timing and reduced-motion tests pass
[ ] E1-E2  presets + validated input
[ ] F2     three mutations caught, then restored
[ ] F3     screenshots at 3 sizes READ; defects listed and fixed
[ ] F4     verify + e2e green; harnesses deleted; docs updated
```

A report that says "done" without the evidence for each line is not done.

---

## 4. Failure modes already shipped in this repo (do not repeat)

| What went wrong | How it was found | Rule |
| --- | --- | --- |
| Grid ran under the counters and controls | Looking at a screenshot | C3, C4 |
| Land and water both near-white | Looking | B2 |
| Merge sort wrote into the row it was reading, so "compared" cells no longer held the narrated values | Reading the picture against the sentence | A2 |
| Dijkstra badge sat on the weight pill; distance drawn twice | Overlap sweep + looking | B5, C3 |
| Range bracket ticks ran through index digits in every array view | Looking | C3 |
| Stack chips overflowed (`clone(1)`) | Looking | C6 |
| Half-linked and finished edges identical | Looking | B2 |
| Success flash drawn red | Looking | B3 |
| Legend said "Not counted yet" while picking | Looking | B4 |
| Test passed under a deliberate bug (reference never ran) | Mutation check | F2 |
| Controls clipped by hidden overflow after a "fix" | DOM clipping test, 5 sizes | C4 |
| Footer counters overlapped (HTML, so the SVG overlap check reported 0) | Screenshot at 820x1180, by an independent auditor | C3 |
| Legend grew and shrank row by row, so the drawing jumped up and down while stepping | Auditor comparing the drawing's top edge across steps | B1 |
| A "CANDIDATES 11 -> 10" ribbon appeared on a question where it means nothing (cells counted as "excluded" fell monotonically) | Auditor | B5 |
| The window looked legal while the sentence said "too many zeros" | Auditor: a state shown only in text | B2 |
| Adding a control row cost 40 px, so drawings touched the sentence card at 1280x720 in six modules | Re-running the audit on OTHER modules after a shared change | C3 |
| A second side panel was silently cut off at 1280x720 | Reading the screenshot | C4 |

---

## Sources

1. Hundhausen, Douglas, Stasko, "A Meta-Study of Algorithm Visualization Effectiveness", J. Visual Languages & Computing 13(3), 2002 - http://s3.amazonaws.com/publicationslist.org/data/helplab/ref-52/JVLC-AVMetaStudy.pdf
2. Naps et al., "Exploring the Role of Visualization and Engagement in Computer Science Education", ITiCSE working group 2002 - https://www.researchgate.net/publication/220613467_Exploring_the_Role_of_Visualization_and_Engagement_in_Computer_Science_Education
3. Tversky, Morrison, Betrancourt, "Animation: can it facilitate?", IJHCS 57, 2002 - https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf
4. Mayer's principles of multimedia learning (summaries of the 2009 and later editions) - https://litfl.com/cognitive-theory-of-multimedia-learning/ and https://www.coursebox.ai/blog/mayers-cognitive-theory-of-multimedia-learning
5. Ayres & Paas, transient information and pacing control; "Learner Control, Cognitive Load and Instructional Animation" - https://www.runi.ac.il/media/j2jbwbjw/learnercontrolcognitiveloadandinstructional.pdf
6. W3C, Understanding SC 2.3.3 Animation from Interactions - https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html
7. Nielsen Norman Group, "Executing UX Animations: Duration and Motion Characteristics" - https://www.nngroup.com/articles/animation-duration/
8. Sorva, "Visual Program Simulation in Introductory Programming Education", Aalto, 2012 - http://lib.tkk.fi/Diss/2012/isbn9789526046266/
