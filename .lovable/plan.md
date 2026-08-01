## Goal

One new document, `PROJECT.md` at the repo root: a complete "learn about this project" reference — what was built, in what order, the full page inventory, and how the pieces connect. Every claim read from the actual files first (routes, data, stores, engine, styles, tests), nothing guessed. `ROADMAP.md` stays as the forward-looking plan and gets a single link to the new doc.

## Document outline

1. **What algora is** — product, tagline, target user, current status (frontend-only, no backend; progress persisted in localStorage).
2. **Stack, verbatim from package.json** — TanStack Start v1 + TanStack Router file routes, React 19, Vite, Tailwind v4 (`@theme inline` in `src/styles.css`, no tailwind config file), shadcn/ui + Radix, zustand, framer-motion, sonner, vitest. Plus the hard "do not use" list (no react-router-dom, no Redux/MUI, no D3).
3. **Design system** — the token source of truth in `src/styles.css`: paper/card/hairline/ink/slate, single teal accent, semantic amber/rose, the `--viz-*` set, motion durations, Instrument Sans + JetBrains Mono, radius/border/focus rules, and the "no hex in components" rule with its two approved exceptions.
4. **Folder map** — one line per directory (`routes`, `components/{ui,common,viz,player}`, `engine/algorithms`, `stores`, `data`, `hooks`, `lib`) explaining what belongs there and the import rules already enforced (viz renderers are pure; no store/registry/router imports).
5. **Page inventory** — a table of all 30 route files with URL, purpose, whether it's marketing or app chrome, and wired vs static-by-design. Grouped as marketing (`/`, `/pricing`, `/blog`, `/campus`, `/contact`), auth + onboarding (`/auth`, `/login`, `/forgot-password`, `/reset-password`, `/verify-email`, `/onboarding/*`), core learning (`/explore`, `/algorithms/$slug`, `/visualizer`, `/mastery-map`, `/paths`), practice + review (`/practice/$slug`, `/practice/results`, `/review`), gamification (`/dashboard`, `/quests`, `/achievements`, `/leagues`), account (`/settings`, `/settings/billing`, `/notifications`), plus the `/dev/engine` harness. Each row also notes its shell: `site-chrome`, `app-shell`, `onboarding-chrome`, `settings-nav`.
6. **Section anatomy of the key screens** — for the landing page and the algorithm workspace, the actual block order as coded (hero, viz, logo strip, gamification, footer; header → 3-panel workspace → playback bar → tabs), so the pixel layout is documented, not re-derived.
7. **The visualization engine** — `engine/types.ts` frame contracts, `StepBuilder` (sequential step index, deep-clone isolation, cumulative counters, frozen run), `layout.ts` helpers, `registry.ts`, and the list of 12 algorithm modules with what each proves. How a module becomes a screen: registry → `playerStore` → `FrameView` dispatch → `player/*` controls.
8. **State layer** — one subsection per store: `progressStore` (persisted key/version, xp, streak, mastery, lessons, problems, reviewCards, quests, achievements, activity, bookmarks, activePathSlug; derived-not-stored rule), `playerStore` factory + context for compare mode, `prefsStore`, `resultStore` (in-memory hand-off). Plus the SSR/hydration rule via `useHydrated()` and `baselineProgress`.
9. **Logic libraries** — `xp.ts`, `recommend.ts`, `session.ts`, `runner.ts`, `review.ts`, `quests.ts`, `achievements.ts`, `league.ts`: one line each on responsibility and why they're pure (testable, deterministic, SSR-safe).
10. **Build history** — Phase 0 (static pixel-perfect screens, screen by screen in the order they shipped), Phase 1 (design tokens + common primitives + data layer), Phase 2 (engine + player + viz), Phase 3 (progress/XP/recommendations), Phase 4 (interactivity Steps 1–7 as completed in `ROADMAP.md`), and what remains (Steps 8–10, optional backend).
11. **Conventions and guard-rails** — route naming rules, explicit prop types / no `any`, accessibility and reduced-motion requirements, 375px floor, token-only colors, `bun run test` before shipping.
12. **How to work on it** — dev/test/lint commands, where to add a new algorithm, a new page, a new token.

## Technical details

- New file: `PROJECT.md` (root). Modified: `ROADMAP.md` — a one-line pointer at the top only, no restructuring.
- No code, component, route, or token changes; documentation only.
- Before writing, read `src/styles.css`, `src/stores/*`, `src/data/types.ts`, `src/engine/registry.ts`, the shell components, and run the test suite once so the token list, store fields, algorithm list and test count in the doc are exact.
