# implementPlan.md — Mixed Explore Grid (Algorithms + Questions, Badge-Free)

> **Goal:** `/explore` shows **one unified grid** mixing algorithm cards and question cards, with
> **no status badges** and **no repeated content**. Catalog grows to 56 questions + 26 algorithms.
> **Design system, spacing, and card shell are unchanged** — this is wiring plus content.

---

## 0. Two findings that change the numbers

### 0a. One of my 16 proposed questions was already in the catalog

`Two Sum II (LC 167)` already ships as problem slug **`two-sum`**, titled
_"Two Sum II — Input Array Is Sorted"_, `algorithmSlug: "two-pointers"`. I had it listed as new
question #45. **That is exactly the repeat you told me to avoid**, so it is dropped.

**Replacement:** `Remove Duplicates from Sorted Array (LC 26)` — Easy, `two-pointers`, `array`
frame, no new module. I re-checked the other 15 against all 40 existing titles and slugs; **no
other collisions.**

### 0b. "No repeat" also applies across the algorithm/question boundary

Once both types share one grid, five questions become near-restatements of an algorithm card
sitting next to them:

| Question card                                                 | Collides with algorithm card |
| :------------------------------------------------------------ | :--------------------------- |
| Classic Binary Search (`binary-search-classic`)               | Binary Search                |
| Find Target in Unsorted Array (`linear-search-find-target`)   | Linear Search                |
| Count Swaps in Bubble Sort (`bubble-sort-steps`)              | Bubble Sort                  |
| Insertion Sort Array Simulation (`insertion-sort-list`)       | Insertion Sort               |
| Binary Tree Level Order Traversal (`binary-tree-level-order`) | Level-Order Traversal        |

Title-normalization will **not** catch these — "Find Target in Unsorted Array" and "Linear Search"
share no words. It needs a **curated suppression list**, not a clever string rule. Honest and
auditable beats clever here.

**Rule:** the algorithm card wins (it owns the visualizer, which is what Explore is for). The 5
questions stay fully reachable at `/practice/$slug` and still count toward the 56 — they are only
suppressed from the Explore grid.

### Resulting counts

|                           | Count                                   |
| :------------------------ | :-------------------------------------- |
| Questions in catalog      | **56** (40 existing + 16 new)           |
| Algorithms in catalog     | **26** (24 existing + `dp-1d`, `dp-2d`) |
| Cards in the Explore grid | 26 + (56 − 5) = **77**                  |
| Pages at `PAGE_SIZE = 9`  | **9**                                   |

---

## 1. Badge removal

You asked for badge-free. Removing the status-badge block at
[`explore.tsx:152-167`](../src/routes/explore.tsx#L152-L167) deletes all three branches:

- `Pro` + `Lock` — the fake paywall (it actually means "no visualizer built")
- `Mastered` + `CheckCircle2`
- `In progress`

**Interpretation I am stating so you can correct it:** I am removing the **status** badges — the
header pills. I am **keeping** `DifficultyBadge` in the card footer, because the Difficulty filter
in the toolbar becomes meaningless if cards don't show difficulty. If you want that gone too, say
so and it is a one-line deletion.

**Knock-on:** `Lock` and `CheckCircle2` become unused imports at
[`explore.tsx:3`](../src/routes/explore.tsx#L3) → instant lint errors. They get removed in the same
step.

**Note on AGENTS.md §1:** deleting a DOM subtree is normally forbidden as "UI structure drift". This
is a direct, explicit user instruction, which overrides the default. Recording it here so the
deviation is deliberate and traceable rather than silent.

---

## 2. The unified item model

Algorithms and questions have different shapes. One grid needs one view-model. This is a **pure
adapter** — no React, no store — so it lives in `src/lib/` and gets unit tests, per AGENTS.md §5.2.

**New file: `src/lib/explore-items.ts`**

```
type ExploreItemKind = "algorithm" | "question";

interface ExploreItem {
  kind: ExploreItemKind;
  slug: string;
  title: string;
  oneLiner: string;
  category: Category;      // questions derive it from their algorithm
  difficulty: Difficulty;
  estMinutes: number;
  thumbnailSlug: string;   // always an ALGORITHM slug — AlgorithmThumbnail needs one
  progressKey: string;
}
```

Field derivation for questions:

| Field           | Source                                                                                                                                                       |
| :-------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `category`      | `getAlgorithm(problem.algorithmSlug).category` — [`practice.index.tsx:141`](../src/routes/practice.index.tsx#L141) already does exactly this                 |
| `oneLiner`      | New optional `Problem.oneLiner`; falls back to first sentence of `statementMarkdown`                                                                         |
| `estMinutes`    | New optional `Problem.estMinutes`; falls back to an `xp`-derived estimate                                                                                    |
| `thumbnailSlug` | `problem.algorithmSlug` — reuses the module run already cached by slug in [`AlgorithmThumbnail.tsx:17`](../src/components/common/AlgorithmThumbnail.tsx#L17) |

Exported functions: `buildExploreItems()`, `SUPPRESSED_QUESTION_SLUGS` (the 5 from §0b),
`sortExploreItems(items, sortKey, progress)`.

---

## 3. Mixed-grid ordering

Four sorts already exist. Three work on the unified model unchanged:

| Sort          | Behaviour on mixed items                   |
| :------------ | :----------------------------------------- |
| `az`          | `title.localeCompare` — natural interleave |
| `difficulty`  | difficulty rank, then title                |
| `shortest`    | `estMinutes`, then title                   |
| `recommended` | **needs a new scorer**                     |

`sortRecommended` ([`recommend.ts:80`](../src/lib/recommend.ts#L80)) scores **algorithm slugs only**.
For the mixed grid, extend rather than replace:

- An algorithm scores exactly as today via `scoreAlgorithm`.
- A question **inherits its algorithm's score**, plus a tiebreak that places it _after_ that
  algorithm.

The emergent order is **learn → then practice**: `Binary Search` card, then its 6 binary-search
questions, then the next weakest concept. That is a better default than random interleaving, and it
falls out of the existing scorer rather than inventing a second ranking system.

---

## 4. Step-by-step implementation

Every step ends with `bun run verify`.

### Step 0 — Get the baseline green (blocking)

`bun run verify` is **red today**, before any of this work: 30 lint problems (23 errors), 17
auto-fixable — Prettier CRLF in [`src/lib/runner.test.ts`](../src/lib/runner.test.ts) plus 6
`no-explicit-any` and 2 `prefer-const`.

Fix first. Otherwise every later failure has to be triaged against an already-broken baseline.

### Step 1 — Add the two DP algorithms

**File:** `src/data/algorithms.ts` (24 → 26)

Add `dp-1d` and `dp-2d`. Required because `validateCatalog` enforces `problem.algorithmSlug` as a
foreign key into `algorithms` ([`schemas.ts:586-593`](../src/content/schemas.ts#L586-L593)) — 7 of
the 16 new questions are DP, and **no DP algorithm exists today**. The `dp` category is declared in
the `Category` union with zero members; this is what fills it.

Each needs the full `Algorithm` shape: `vizKind: "table"`, `oneLiner`, `summary`, three complexity
strings, `space`, `prerequisites` (must resolve — `["binary-search"]` for `dp-1d`, `["dp-1d"]` for
`dp-2d`), `tags`, `realWorldUses`, `commonMistakes`, `estMinutes`, `xp`.

### Step 2 — Extend the `Problem` type

**Files:** `src/data/types.ts`, `src/content/schemas.ts`

Add two **optional** fields:

```
oneLiner?: string;
estMinutes?: number;
```

Optional matters: all 40 existing entries stay schema-valid with zero edits. Zod gets
`.optional()` on both; `estMinutes` also needs `.int().positive()`.

### Step 3 — Pure helpers + tests

**New:** `src/lib/explore-items.ts`, `src/lib/__tests__/explore-items.test.ts`
**Edit:** `src/lib/recommend.ts` (add the mixed scorer)

Test coverage must include: question→category derivation, `oneLiner` fallback, `estMinutes`
fallback, all 5 suppressions applied, no duplicate slug in output, and algorithm-precedes-its-questions
ordering.

### Step 4 — Author the 16 questions ⚠️ **the bulk of the work**

**File:** `src/data/problems.ts` (40 → 56)

| #   | Question                                | LC#    | Diff | `algorithmSlug`  |
| :-- | :-------------------------------------- | :----- | :--- | :--------------- |
| 41  | Search Insert Position                  | 35     | Easy | `binary-search`  |
| 42  | Koko Eating Bananas                     | 875    | Med  | `binary-search`  |
| 43  | Valid Palindrome                        | 125    | Easy | `two-pointers`   |
| 44  | Move Zeroes                             | 283    | Easy | `two-pointers`   |
| 45  | **Remove Duplicates from Sorted Array** | **26** | Easy | `two-pointers`   |
| 46  | 3Sum                                    | 15     | Med  | `two-pointers`   |
| 47  | Diameter of Binary Tree                 | 543    | Easy | `bst-traversals` |
| 48  | Binary Tree Right Side View             | 199    | Med  | `level-order`    |
| 49  | Climbing Stairs                         | 70     | Easy | `dp-1d`          |
| 50  | House Robber                            | 198    | Med  | `dp-1d`          |
| 51  | Coin Change                             | 322    | Med  | `dp-1d`          |
| 52  | Longest Increasing Subsequence          | 300    | Med  | `dp-1d`          |
| 53  | Unique Paths                            | 62     | Med  | `dp-2d`          |
| 54  | Longest Common Subsequence              | 1143   | Med  | `dp-2d`          |
| 55  | Edit Distance                           | 72     | Med  | `dp-2d`          |
| 56  | Best Time to Buy and Sell Stock         | 121    | Easy | `sliding-window` |

**Row 45 is the de-duplicated replacement for Two Sum II.**

Each entry is schema-required to carry: `statementMarkdown`, `constraints`, ≥1 `examples`,
`starterCode` in **all three of js/ts/py** (each `min(1)`), `tests`, `hints`, positive-int `xp`,
plus the new `oneLiner` / `estMinutes`. That is ~45 lines of authored content × 16. **This is not a
wiring task** and it dominates the schedule.

Suggested split into 4 reviewable batches: binary-search+sliding-window (42, 41, 56) → two-pointers
(43, 44, 45, 46) → trees (47, 48) → DP (49–55).

### Step 5 — Rewire Explore

**File:** `src/routes/explore.tsx`

| Change                     | Detail                                                                                                                                                                                                                                      |
| :------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Data source                | `getAlgorithms()` → `buildExploreItems()` at [`:252`](../src/routes/explore.tsx#L252) and [`:321`](../src/routes/explore.tsx#L321), [`:401`](../src/routes/explore.tsx#L401)                                                                |
| `AlgoCard` → `ExploreCard` | **Identical `<article>`, identical class strings.** Only the badge block is deleted and `to` becomes `/algorithms/$slug` or `/practice/$slug` by `item.kind`                                                                                |
| Badges                     | Delete [`:152-167`](../src/routes/explore.tsx#L152-L167); drop `Lock`, `CheckCircle2` imports                                                                                                                                               |
| Progress                   | Algorithm → `masteryPct`. Question → `solvedAt ? 100 : 0`. **Guard with `useHydrated()`**                                                                                                                                                   |
| Sort                       | `sortRecommended` → mixed scorer at [`:274`](../src/routes/explore.tsx#L274)                                                                                                                                                                |
| Store read                 | Replace `useProgressStore((s) => s)` at [`:204`](../src/routes/explore.tsx#L204) — an identity selector that re-renders the page on _every_ store write. Delete the dead `void progressEntries` at [`:282`](../src/routes/explore.tsx#L282) |
| Copy                       | [`:321`](../src/routes/explore.tsx#L321) currently claims `{n}+ interactive visualizers` — see §5                                                                                                                                           |

Untouched: grid classes, filter bar, pagination, empty state, `PAGE_SIZE`, all spacing and tokens.

### Step 6 — Tests

**New:** `src/routes/__tests__/` — Explore currently has **zero** test coverage.

Vitest runs `environment: "node"` ([`vitest.config.ts:11`](../vitest.config.ts#L11)) with **no
jsdom**, so components cannot be rendered. Test the pure layer — `buildExploreItems`, suppression,
sorting, pagination math — and do **not** write source-text `readFileSync` + `toContain` assertions
pretending to be render tests. That pattern already exists in this repo (see
`src/lib/__tests__/live-region.test.ts`) and it proves nothing.

---

## 5. Copy that must change with the counts

[`explore.tsx:321`](../src/routes/explore.tsx#L321) reads:

```
{getAlgorithms().length}+ interactive visualizers across data structures, graphs, and DP.
```

In a 77-card mixed grid this becomes false twice over: the grid is not all visualizers, and only
**12 engine modules** exist — so at most 12 items actually visualize.

Catalog-size copy is governed as a `catalog_size` marketing claim
([`marketing-claims.ts:143`](../src/data/marketing-claims.ts#L143)) with a `SUBSTANTIATED` status and
an evidence trail. New wording goes through `MARKETING_CLAIMS`, not a hardcoded string. Proposed:
count algorithms and questions separately, and never imply every card animates.

---

## 6. Order of work

| Step                     | Depends on | Weight             |
| :----------------------- | :--------- | :----------------- |
| 0 — green baseline       | —          | XS                 |
| 1 — DP algorithms        | 0          | S                  |
| 2 — `Problem` fields     | 0          | XS                 |
| 3 — pure helpers + tests | 1, 2       | M                  |
| 4 — author 16 questions  | 1, 2       | **XL** ← dominates |
| 5 — rewire Explore       | 3, 4       | M                  |
| 6 — tests                | 5          | S                  |

Steps 1–3 can land before any content exists; Explore keeps working off algorithms throughout.
Nothing user-visible changes until Step 5.

---

## 7. Open items

1. **`DifficultyBadge`** — I am keeping it (§1). Confirm, or it goes too.
2. **Hard problems** — still 1 out of 56. You have not ruled on this; the plan proceeds without
   Hard additions, which I would not call interview-credible long term.
3. **The 5 suppressed questions** (§0b) — confirm the algorithm card wins. The alternative is
   retitling those 5 so they stop reading as duplicates.
4. **153 modified + 27 untracked files remain uncommitted**, and are not on Lovable either. Still
   the largest operational risk in this repo, still unrelated to this plan.
