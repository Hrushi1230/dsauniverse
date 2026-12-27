---
name: new-question-animation
description: Build, verify and ship ONE question's own step-by-step animation module for Algora (engine module + legend + oracle sweep + mutation checks + browser review). Use when asked to add or fix the animation for a practice question, to do the next item in docs/question-animation-catalog.md, or when a question plays the wrong parent algorithm.
argument-hint: "[question-slug]"
allowed-tools: Read, Grep, Glob, Edit, Write, Bash
---

# Build one question's animation

Target question: **$ARGUMENTS** (a slug from `src/data/problems.ts`). If empty, take the first
`wrong`, then `none` row in `docs/question-animation-catalog.md` in the order given in its section 3.

**Read first, every time:** `docs/visualizer-quality-bar.md` (the rules and the definition of
done) and the catalog row for this question (what must be visible every step, frame needs).
**One question per run. Stop and report when its evidence is complete; do not start the next.**

If the catalog row says a new engine capability is needed (list frame, tree builder, DP grid...),
build that capability first as its own reported step, with a real question using it.

## Steps

### 1. Understand before writing
- `grep -n 'slug: "<slug>"' -A 40 src/data/problems.ts`: statement, examples, hints.
- Decide *what the student must see change* (catalog column). Write it in one sentence. Every step
  must show exactly that change, one change per step.
- Choose the frame: `array` (pointers, ranges, `buffer` second row), `graph`, `tree`, `grid`.
  Aux panels that RENDER: `queue`, `stack`, `cost`, and `keyvalue` labelled exactly "Visited order".
  Other aux kinds are computed but never shown, so do not rely on them.
- Read one similar module for the pattern: `src/engine/algorithms/` (`kthLargest.ts`,
  `numberOfIslands.ts`, `cloneGraph.ts`, `topKFrequent.ts`, `mergeSort.ts`).

### 2. Write the module `src/engine/algorithms/<camelName>.ts`
- Use `StepBuilder`; frames are deep-cloned per step by `emit`.
- `PSEUDOCODE` array, plus `CODE_BY_LANG` for **js, ts and py**. `CODE_MAP[lang][pseudoLine-1]`
  is the 1-based listing line (listings have extra closing braces / blank lines). Every
  `codeLine` must be 1..pseudocode length and resolve for all three languages.
- Narration: ONE plain sentence, present tense, naming the real values on screen. Optional `detail`
  for the "why". Milestones (`isMilestone`) on the steps a learner would scrub to.
- Counters via `b.bump("name")`; keep them to what the student can check.
- Inputs: `numbers` / `number` / `text` / `graph` / `grid` fields; `validate` returns a message
  that says what to fix; cap sizes so every step stays readable (arrays <= 16, grids <= 6x8).
- 3-4 presets: textbook, worst case, edge case (single / duplicates / empty answer).
- Per-frame states: one of idle, active, visited, frontier, found, excluded, compare, sorted.
  Meaning is **per question**: write the legend text in `LEGEND_BY_SLUG` in
  `src/components/viz/tokens.ts`, keyed by the question slug, and check the label is true in every
  phase of the run. Do not use red (`compare`) for a good event.
- Stable identity: array values that move should keep an id (`lib/arrayIdentity` does this for
  array and tree frames automatically). Do not reorder `values` for decoration.

### 3. Register
`src/engine/registry.ts`: import and add to `problemModules` keyed by the question slug.
(Problem modules are deliberately not in `modules`.) Run `bun run typecheck`.

### 4. Prove it (this is where AI-slop comes from if skipped)
Write `src/engine/__tests__/<name>.test.ts`:
- **Independent oracle** (not a copy of your algorithm): a plain sort, a brute-force clone, a
  union-find, a tally, an O(n^2) scan. Exhaustive over small inputs + random over larger ones
  (state the run count in the report).
- **Per-frame invariants**: the numbers in the narration are the values in the highlighted cells;
  the frame is the real algorithm state; cells that are "discarded"/"done" never change again;
  counters only rise; final frame equals the oracle; every `codeLine` resolves in js/ts/py.
- Use `vitest run <file> --testTimeout=300000` for big sweeps.
- **Mutation checks (>= 3).** Edit the module to break it (wrong comparison, wrong branch, off-by-one,
  wrong counter, wrong state colour), run the test, confirm it FAILS, restore with a backup copy
  (`cp file /tmp/x.bak` ... `cp /tmp/x.bak file`), confirm it passes. A test that passes under a
  deliberate bug proves nothing; fix the test first (a common cause: the oracle branch never runs
  on the frames you think it does; add a counter and assert it ran).

### 5. Look at it (mandatory; not optional)
Follow the `visualizer-ui-audit` skill: run the throwaway Playwright spec at **1440x900,
1280x720 and 390x844** on `/practice/<slug>` (Visualize tab), step to the first third, the middle
and the end, measure overlaps/clipping/text size, then **Read the screenshots** and list every
visual defect (overlap, clipping, wrong colour meaning, label that is false in some phase, a
tiny drawing in a big panel). Fix them and look again. Do not skip because tests pass.

### 6. Gates
- `bun run verify` (typecheck + lint + test) must show 0 errors.
- `bunx playwright test e2e/searching-animations.spec.ts e2e/swap-motion.spec.ts` must pass.
- Delete throwaway specs (`e2e/zz-*.spec.ts`) and `test-results/`.

### 7. Record and report
- Update the question's row in `docs/question-animation-catalog.md` (status -> done) and add a
  status block to `docs/ui-animation-roadmap.md` (what it was, what it is now, runs verified,
  mutations caught, what was found by looking).
- Final report: the definition-of-done checklist from the quality bar with the evidence on each line,
  honest about anything not verified. **Do not commit** unless asked; do not start the next question.

## Repo rules that bite
- Light theme tokens only: no raw hex, no emoji, no purple/glow (AGENTS.md section 4).
- `src/components/viz/*` must not import stores/registry/router; `src/lib/*` stays pure and tested.
- Never hand-edit `src/routeTree.gen.ts`; never rewrite pushed git history.
- Hydration: no `localStorage`/`Math.random`/`Date.now` during render.
