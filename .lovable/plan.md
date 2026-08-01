# Making algora fully interactive — phased roadmap

## Where we are (verified)

Only 4 routes read live state today (`explore`, `algorithms/$slug`, `visualizer`, `dev/engine`).
These are still static mock-ups: `dashboard`, `paths`, `mastery-map`, `review`, `quests`,
`leagues`, `achievements`, `practice/two-sum`, `practice/results`, `settings`,
`settings/billing`, `notifications`, `onboarding/*`, `auth`/`login`/`forgot-password`/
`reset-password`/`verify-email`, and the marketing pages (`/`, `pricing`, `blog`, `campus`, `contact`).

Foundations already built and reusable: engine + 12 algorithm modules, `playerStore`,
`progressStore` (persisted), `prefsStore`, `xp.ts`, `recommend.ts`, viz renderers, player
components, common primitives.

## Ground rules for every step

- Pixel output must not change. Wiring only: same markup, same spacing, same tokens.
- No new visual system, no refactor of unrelated files.
- Every step: real state from a store, keyboard accessible, `prefers-reduced-motion` respected,
  no layout shift, 375px still unbroken, `tsgo` clean, tests where logic is added.
- One step per turn, each independently shippable so it can be rolled back alone.

## Step 0 — ROADMAP.md

Create `ROADMAP.md` at the repo root: current state table (route → static/wired), the phase list
below with acceptance criteria per step, and the ground rules. This becomes the tracking doc we
tick off as we go.

## Phase 1 — Progress plumbing (unblocks everything else)

**Step 1. Dashboard live** — `/dashboard` reads `progressStore`: XP/level ring, streak, today's
activity, due-review count, continue-learning card from `nextBestAction()`, activity heatmap from
`activity`, recommended algorithms from `sortRecommended()`. Empty states when a new user has no
data.

**Step 2. Mastery map + paths live** — `/mastery-map` node states (locked / available / in
progress / mastered) derived from `useCategoryMastery()` and per-algorithm mastery; nodes become
real links into `/algorithms/$slug`. `/paths` shows real per-path completion, an active path
(`activePathSlug`) and a working "Start / Continue path" action.

**Step 3. Session recording** — a `useSession` hook so time in the visualizer, steps played and
completions actually award XP, bump streak and raise mastery. Add a lesson-complete action on
`/algorithms/$slug` that writes progress and toasts XP.

## Phase 2 — Practice loop

**Step 4. Practice challenge** — `/practice/two-sum` becomes `/practice/$slug` driven by
`src/data/problems.ts`: editable code editor (controlled textarea with mono gutter), language
tabs, staged hint reveal, Run vs Submit, in-browser JS/TS test runner in a Web Worker with
timeout, per-test pass/fail rows, and stored attempt state.

**Step 5. Results + review queue** — `/practice/results` renders the real last attempt
(tests passed, runtime, XP earned, complexity verdict) and offers Retry / Next problem.
`/review` becomes a working SRS session: due cards, reveal, Again/Hard/Good/Easy scheduling
into `reviewCards`, session summary.

## Phase 3 — Gamification

**Step 6. Quests + achievements** — quest progress computed from `progressStore` counters, claim
button awards XP once, daily/weekly reset by calendar day; achievements unlock from real
thresholds, locked ones greyed with progress hints, plus an unlock toast.

**Step 7. Leagues** — deterministic seeded cohort (no `Math.random()` at render — that is the
current hydration mismatch source), user's row inserted by real XP, promote/demote zones,
week countdown from a stable timestamp.

## Phase 4 — Account, onboarding, chrome

**Step 8. Settings + notifications** — `/settings` forms bound to `prefsStore` (theme-independent
prefs, reduced motion, code language, keyboard map) with dirty-state Save/Cancel; billing plan
state drives the Pro gate used in `/explore` and `/visualizer`; notifications inbox with real
read/unread, mark-all-read, filters, generated from progress events.

**Step 9. Onboarding + auth flows** — goals → assessment → path writes goals, seeds mastery from
the diagnostic answers, sets `activePathSlug`, then redirects to `/dashboard`. Auth screens get
full client-side validation, password strength, submit/loading/error states and correct
inter-screen navigation (local mock identity; no backend in this phase).

**Step 10. Global chrome + polish** — command palette (⌘K) over algorithms/problems/pages,
top-bar search working from any page, sidebar active states and real streak/XP counters,
bookmark toggles everywhere, toasts mounted once, focus-visible pass, reduced-motion pass,
and fixing the hydration mismatch so no console errors remain.

## Phase 5 — Optional backend (only if you want accounts to persist)

Enable Lovable Cloud: auth, per-user progress sync replacing localStorage, leaderboards from real
rows. Deliberately last so nothing before it is blocked on it.

## Technical notes

- Test running in Phase 2 uses a Web Worker with a hard timeout so a student's infinite loop
  cannot freeze the tab; Python stays display-only until/unless we add Pyodide.
- League cohorts and any "random" data use a seeded PRNG keyed on the week number so SSR and
  client render identically.
- New logic lands next to existing tests: `src/lib/*.test.ts`, `src/stores/*.test.ts`.
- No new dependencies expected except possibly a small seeded-random util (hand-rolled instead).

I'll start with Step 0 + Step 1 in the first build turn, then stop for your review before Step 2.
