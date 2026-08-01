# algora — interactivity roadmap

> New here? Read [`PROJECT.md`](./PROJECT.md) first — it documents the stack, design system,
> every page, the engine and everything already shipped. This file is the forward plan.



Phase 0 shipped a pixel-perfect static desktop UI. This document tracks turning every
screen into a real, interactive product **without changing a single pixel**.

## Ground rules (apply to every step)

- Pixel output must not change. Wiring only: same markup, same spacing, same tokens.
- No refactor of unrelated files, no new visual system, no hardcoded hex in components.
- Real state comes from `progressStore` / `prefsStore` / `playerStore` — never local mock arrays.
- SSR-safe: no `Math.random()` / `Date.now()` in render. Persisted state is read through
  `useHydrated()` so the server HTML and the first client render always match.
- Keyboard + screen-reader accessible, `prefers-reduced-motion` respected, unbroken at 375px.
- `tsgo` clean, tests added wherever logic is added.
- One step per turn, each independently shippable.

## Current state

| Route | Status |
| --- | --- |
| `/explore` | wired |
| `/algorithms/$slug` | wired |
| `/visualizer` | wired |
| `/dev/engine` | wired (harness) |
| `/dashboard` | **wired — Step 1** |
| `/mastery-map`, `/paths` | **wired — Step 2** |
| `/practice/$slug` | **wired — Step 4** |
| `/practice/results`, `/review` | static → Step 5 |
| `/quests`, `/achievements` | static → Step 6 |
| `/leagues` | static → Step 7 |
| `/settings`, `/settings/billing`, `/notifications` | static → Step 8 |
| `/onboarding/*`, auth screens | static → Step 9 |
| `/`, `/pricing`, `/blog`, `/campus`, `/contact` | marketing, static by design |

## Foundations already in place

Engine + 12 algorithm modules, `StepBuilder`, layout helpers, viz renderers, player
components, `playerStore` factory, persisted `progressStore`, `prefsStore`, `xp.ts`,
`recommend.ts`, common primitives, 58 passing tests.

## Steps

### Step 0 — this document ✅

### Step 1 — Dashboard live ✅
XP/level line, streak card (real 7-day activity), weekly-minutes ring, XP today,
Continue-learning card from `nextBestAction()`, today's plan (lesson + due reviews +
recommended), path strip from the active path, daily quest from today's solved count.
Empty states when a fresh user has no data.

### Step 2 — Mastery map + paths live ✅
Node states derived from per-algorithm mastery; nodes link to `/algorithms/$slug`;
`/paths` shows real completion, active path and a working Start/Continue action.

### Step 3 — Session recording ✅
`useSession` hook: visualizer time, steps played and completions award XP, bump the
streak and raise mastery. Lesson-complete action on `/algorithms/$slug` with an XP toast.
Shipped as `src/lib/session.ts` (pure scoring, tested), `src/hooks/useSession.ts`,
`recordMinutes` on `progressStore`, a single sonner toast host in `__root.tsx`, and a
store-backed bookmark toggle on the workspace header.

### Step 4 — Practice challenge ✅
`/practice/$slug` from `src/data/problems.ts`: editable mono editor, language tabs,
staged hints, Run vs Submit, Web-Worker JS/TS test runner with a hard timeout,
per-test pass/fail rows, persisted attempt state.
Shipped as `src/routes/practice.$slug.tsx` (replaces the static `practice.two-sum.tsx`),
`src/lib/runner.ts` (TS stripper, deep-equal, verdicts, XP formula — 16 tests) and
`src/hooks/useTestRunner.ts` (Blob Worker + 3s hard timeout). A `two-sum` problem was
added to `src/data/problems.ts` so `/practice/two-sum` keeps working.

### Step 5 — Results + review queue
`/practice/results` renders the real last attempt (tests, runtime, XP, verdict) with
Retry / Next. `/review` becomes a working SRS session using `gradeCard`.

### Step 6 — Quests + achievements
Quest progress computed from store counters, one-time claim awarding XP, daily/weekly
reset by calendar day; achievements unlock from real thresholds with unlock toasts.

### Step 7 — Leagues
Deterministic seeded cohort (fixes the current hydration mismatch), user row placed by
real XP, promote/demote zones, stable week countdown.

### Step 8 — Settings + notifications
Settings forms bound to `prefsStore` with dirty-state Save/Cancel; billing plan drives
the Pro gate; notifications inbox with real read/unread and filters.

### Step 9 — Onboarding + auth flows
Goals → assessment → path writes goals, seeds mastery from the diagnostic, sets the
active path, redirects to `/dashboard`. Auth screens get full client-side validation
and submit/loading/error states (local identity, no backend yet).

### Step 10 — Global chrome + polish
⌘K command palette, top-bar search from any page, real sidebar counters, bookmarks
everywhere, single toast host, focus-visible and reduced-motion passes, zero console errors.

### Phase 5 (optional) — backend
Lovable Cloud: accounts, per-user progress sync replacing localStorage, real leaderboards.
