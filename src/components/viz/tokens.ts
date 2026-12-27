import type { CellState, EdgeState, Frame } from "@/engine/types";

export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const DURATION = 0.35;

export const FILL: Record<CellState, string> = {
  idle: "var(--viz-idle)",
  active: "var(--viz-active)",
  visited: "var(--viz-visited)",
  frontier: "var(--viz-frontier)",
  found: "var(--viz-found)",
  excluded: "var(--viz-excluded)",
  compare: "var(--viz-compare)",
  sorted: "var(--viz-sorted)",
};

export const INK: Record<CellState, string> = {
  idle: "var(--viz-idle-ink)",
  active: "var(--viz-active-ink)",
  visited: "var(--viz-visited-ink)",
  frontier: "var(--viz-frontier-ink)",
  found: "var(--viz-found-ink)",
  excluded: "var(--viz-excluded-ink)",
  compare: "var(--viz-compare-ink)",
  sorted: "var(--viz-sorted-ink)",
};

export const EDGE_STROKE: Record<EdgeState, string> = {
  idle: "var(--viz-edge)",
  active: "var(--viz-edge-active)",
  tree: "var(--viz-edge-tree)",
  rejected: "var(--viz-edge-rejected)",
};

export const EDGE_WIDTH: Record<EdgeState, number> = {
  idle: 0.7,
  active: 1.4,
  tree: 1.2,
  rejected: 0.6,
};

export const NODE_R = 5;

/**
 * Pure metadata mapping cell states to their non-colour Lucide React symbol name.
 * Ensures colour is never the sole indicator of state changes (Criterion S7.2).
 */
export const STATE_ICON_NAMES: Record<CellState, string | null> = {
  idle: null,
  active: "Play",
  visited: "Check",
  sorted: "Lock",
  compare: "GitCompare",
  frontier: "Search",
  found: "Target",
  excluded: "Ban",
};

/**
 * Descriptive accessible labels for each visualizer cell state signal.
 */
export const STATE_LABELS: Record<CellState, string> = {
  idle: "Idle",
  active: "Current Active (Play symbol)",
  visited: "Visited (Check symbol)",
  sorted: "Locked Sorted (Lock symbol)",
  compare: "Comparing (Compare symbol)",
  frontier: "Frontier Candidate (Search symbol)",
  found: "Target Found (Target symbol)",
  excluded: "Excluded (Ban symbol)",
};

/* ---------------- legend ---------------- */

/**
 * A legend row describing one state currently on screen.
 *
 * The legend used to be four hardcoded BFS rows ("Current / Visited /
 * Discovered / Unvisited") shown on every algorithm — they described nothing on
 * an array module, since binary search only ever emits `idle`, `excluded`,
 * `compare` and `found`. Deriving rows from the frame keeps it honest.
 */
export interface LegendRow {
  state: CellState;
  label: string;
  fill: string;
  /** the scene outlines this state with dashes, so its key does too */
  dashed?: boolean;
}

/** States a scene draws dashed because their fill alone is too close to another state's. */
const DASHED: Partial<Record<string, CellState>> = {
  strip: "excluded",
  chain: "excluded",
  "rain-basin": "idle",
  "tree-stage": "excluded",
  "tile-row": "excluded",
  "dp-row": "excluded",
  halving: "excluded",
  ring: "excluded",
};

/** Generic wording, used when a slug has no more specific term. */
const LEGEND_DEFAULT: Record<CellState, string> = {
  idle: "Not yet examined",
  active: "Current",
  visited: "Visited",
  frontier: "Discovered",
  found: "Found",
  excluded: "Ruled out",
  compare: "Comparing",
  sorted: "In final position",
};

/**
 * Per-algorithm wording. The same `CellState` means different things across
 * modules — `active` is the window itself in sliding-window but the current
 * node in BFS, and `excluded` is a discarded half in binary search but the
 * element leaving the window in sliding-window. Only slugs that need different
 * wording appear here; the rest fall back to `LEGEND_DEFAULT`.
 */
const LEGEND_BY_SLUG: Record<string, Partial<Record<CellState, string>>> = {
  "binary-search": {
    idle: "Still in the window",
    compare: "Midpoint",
    frontier: "Half that survives",
    excluded: "Discarded",
    found: "Target found",
  },
  /* Linear search has no window and discards nothing in bulk: `excluded` is a
     value ruled out one at a time, which is the whole contrast with the
     binary-search wording directly above. */
  "linear-search": {
    idle: "Not checked yet",
    compare: "Checking now",
    excluded: "Checked, not a match",
    found: "Target found",
  },
  /* Keyed by QUESTION slug, not algorithm slug: this is a problem-keyed module,
     and WorkspacePanels passes `run.slug`. Nearly binary search's wording, but
     the cells are candidate *slots* rather than candidate values, and `found`
     means the target was already in the list rather than a successful hunt. */
  "search-insert-position": {
    idle: "Could still be the slot",
    compare: "Midpoint",
    frontier: "Half that survives",
    excluded: "Cannot be the slot",
    found: "Already in the list",
  },
  /* Also question-keyed. The two ruled-out sides mean opposite things here, which
     is why they get two states rather than both reading "Discarded": below `lo`
     every version passed the check, above `hi` every version failed it. */
  "first-bad-version": {
    idle: "Could be the first bad",
    compare: "Version under test",
    frontier: "Half that survives",
    visited: "Passes the check",
    excluded: "Bad, but not the first",
    found: "First bad version",
  },
  /* Also question-keyed. The only module in the family with no target, so two
     cells are under test at once. Both labels name themselves rather than relying
     on their position, because LEGEND_ORDER puts `active` above `compare` — right
     for sliding-window ("Current window" then "Entering") and quicksort ("Pivot"
     then "Compared to pivot"), so it is the wording that gives here, not the
     shared order. The ruled-out sides are slopes rather than verdicts. */
  "peak-index-in-mountain-array": {
    idle: "Could be the peak",
    compare: "The cell under test",
    active: "Its right neighbour",
    frontier: "Half that survives",
    visited: "On the way up",
    excluded: "On the way down",
    found: "The peak",
  },
  /* Also question-keyed. Two cells are lit as in the mountain module, but they are
     not neighbours: `active` is a[hi], the moving yardstick the midpoint is
     measured against. Self-describing labels for the same reason as above. The two
     ruled-out sides say where the cut is, not which slope we are on. */
  "find-minimum-in-rotated-sorted-array": {
    idle: "Could be the minimum",
    compare: "The midpoint under test",
    active: "The yardstick, a[hi]",
    frontier: "Half that survives",
    visited: "Before the cut",
    excluded: "After the minimum",
    found: "The minimum",
  },
  /* Also question-keyed, and the only module anywhere that uses `sorted` for
     something other than a finished sort — here it shades the half proven to be in
     ascending order, which is the whole insight the question turns on. Both
     ruled-out sides share one state, unlike the find-minimum module above: here
     they mean the same thing, since a discarded cell is simply one the target
     cannot be in. */
  "search-rotated-sorted-array": {
    idle: "Could hold the target",
    compare: "The midpoint tested",
    sorted: "This half is in order",
    frontier: "Half that survives",
    excluded: "Ruled out",
    found: "Target found",
  },
  /* Also question-keyed, and the only module whose cells are not input at all: the
     row is every candidate *answer*, 1 to max(piles). So `idle` says "answer"
     rather than "target", and the two ruled-out sides are opposites in the mirror
     image of first-bad-version — a speed below `lo` was measured and ran out of
     time, while one above `hi` finishes in time but is not the slowest that does. */
  "koko-eating-bananas": {
    idle: "Could be the answer",
    compare: "The speed being tested",
    frontier: "Half that survives",
    visited: "Works, but not slowest",
    excluded: "Too slow to finish",
    found: "Slowest that works",
  },
  /* Question-keyed in-place merge from the back. The main row is nums1 exactly as it
     sits in memory: grey cells are free to overwrite (empty, or a stale copy of a value
     already moved), green cells are final. The second row is nums2; ticked cells are
     already used. */
  "merge-sorted-arrays": {
    idle: "Not read yet",
    compare: "Being compared / copied from",
    active: "Just written",
    sorted: "Final slot",
    excluded: "Free to overwrite",
    visited: "Already used (nums2)",
  },
  /* Question-keyed graph copy: a node is idle until reached, yellow while its copy
     exists but its neighbours are still being linked, green once finished. */
  "clone-graph": {
    idle: "Not reached yet",
    active: "Being cloned now",
    frontier: "Copy made, still linking",
    visited: "Fully cloned",
    found: "Copy already exists, reused",
  },
  /* Question-keyed counting: the row under the input is the running count, then each
     value's total. Counting uses `active`/`visited`; picking uses `frontier` for the
     best count so far, `compare` for the one being weighed and `found` for winners. */
  "top-k-frequent-elements": {
    idle: "Not used yet",
    active: "Being counted",
    visited: "Already counted",
    frontier: "Best count so far",
    compare: "Being compared",
    found: "In the answer",
  },
  /* Question-keyed variable window. `idle` is only ever right of `right`, `excluded`
     is left of `left` (and, on the last frame, everything outside the longest
     window); the two window states split on the cell's own value, because the zeros
     are what the flip allowance is spent on. `found` appears only on the last frame. */
  "max-consecutive-ones-iii": {
    idle: "Not reached yet",
    active: "A 1 in the window",
    frontier: "A 0 in the window (needs a flip)",
    compare: "Over the allowance: L must move",
    visited: "Outside the window",
    found: "Longest window",
  },
  /* Question-keyed water tank. `excluded` walls are hatched: a pointer moved past them for good.
     `frontier` is painted only while water is shown (measure and record), and never on an equal
     pair, so "Shorter wall" is always true. */
  "container-with-most-water": {
    idle: "Not reached yet",
    active: "Wall of the pair",
    frontier: "Shorter wall",
    excluded: "Dropped wall",
    found: "Best pair",
  },
  /* Question-keyed price chart. `frontier` wins over `active` when today itself is the low. */
  "best-time-to-buy-and-sell-stock": {
    idle: "Not seen yet",
    active: "Today",
    frontier: "Cheapest so far",
    visited: "Already seen",
    found: "Best trade",
  },
  /* Question-keyed strips. `compare` marks a real conflict: two equal letters in one window,
     two ends that differ, or a bracket that cannot be closed. */
  "longest-substring-without-repeating-characters": {
    idle: "Not read",
    active: "In window",
    frontier: "Reading",
    compare: "Repeat",
    visited: "Left behind",
    found: "Longest",
  },
  "two-sum": {
    idle: "Still possible",
    active: "Pair being tried",
    excluded: "Ruled out",
    found: "The answer",
  },
  "valid-palindrome": {
    idle: "Not compared",
    active: "Under l and r",
    compare: "Do not match",
    visited: "Matched pair",
    excluded: "Skipped",
    found: "Mirrored",
  },
  "valid-parentheses": {
    idle: "Not read yet",
    active: "Being read",
    frontier: "Open, on the stack",
    compare: "Breaks the rule",
    visited: "Closed pair",
  },
  /* Question-keyed rain basin: the states colour the ground; water has its own key in the readout. */
  "trapping-rain-water": {
    idle: "Not checked yet",
    active: "Being settled",
    frontier: "Tallest wall so far",
    visited: "Settled",
  },
  /* Question-keyed linked lists. */
  "reverse-linked-list": {
    idle: "Not reached yet",
    active: "curr",
    frontier: "Saved as next",
    visited: "Arrow turned",
    found: "Reversed",
  },
  "middle-of-linked-list": {
    idle: "Other nodes",
    active: "Under fast",
    frontier: "Under slow",
    found: "The middle",
  },
  "linked-list-cycle": {
    idle: "Other nodes",
    active: "Under fast",
    frontier: "Under slow",
    found: "They meet",
  },
  "remove-nth-node-from-end": {
    idle: "Other nodes",
    active: "Under fast",
    frontier: "Under slow",
    excluded: "Removed",
    found: "Kept",
  },
  "merge-two-sorted-lists": {
    idle: "Waiting",
    active: "Heads being compared",
    visited: "In the merged list",
    found: "Final list",
  },
  /* Question-keyed trees. */
  "binary-tree-level-order": {
    idle: "Not reached yet",
    active: "Being taken",
    frontier: "In the queue",
    visited: "Written in a row",
    found: "Final rows",
  },
  "maximum-depth-of-binary-tree": {
    idle: "Not asked yet",
    active: "Working here",
    frontier: "Waiting for a child",
    visited: "Has answered",
    found: "Deepest chain",
  },
  "invert-binary-tree": {
    idle: "Not reached yet",
    active: "Current node",
    frontier: "Its children",
    visited: "Handled",
    found: "Mirrored",
  },
  "lowest-common-ancestor-bst": {
    idle: "Still possible",
    active: "Current node",
    frontier: "p and q",
    excluded: "Ruled out",
    found: "The answer",
  },
  "validate-binary-search-tree": {
    idle: "Not checked yet",
    active: "Being checked",
    frontier: "Sets a limit",
    compare: "Breaks a limit",
    visited: "Inside its limits",
    found: "All valid",
  },
  "diameter-of-binary-tree": {
    idle: "Not reached yet",
    active: "Working here",
    frontier: "Waiting for a child",
    visited: "Height known",
    found: "Longest path",
  },
  "binary-tree-right-side-view": {
    idle: "Not reached yet",
    active: "Being taken",
    frontier: "In the queue",
    visited: "Hidden",
    found: "Visible",
  },
  /* Question-keyed tables. */
  "unique-paths": {
    idle: "Empty",
    active: "Being filled",
    frontier: "Added together",
    visited: "Filled",
    found: "The answer",
  },
  "longest-common-subsequence": {
    idle: "Empty",
    active: "Being filled",
    frontier: "Looked at",
    visited: "Filled",
    found: "Matches used, and the answer",
  },
  "edit-distance": {
    idle: "Empty",
    active: "Being filled",
    frontier: "Looked at",
    visited: "Filled",
    found: "Edits made, and the answer",
  },
  /* Question-keyed staircase, best-answer rows and merging groups. */
  "climbing-stairs": {
    idle: "Not counted yet",
    active: "Being counted",
    frontier: "Last hop starts here",
    visited: "Counted",
    found: "The top",
  },
  "house-robber": {
    idle: "Not decided yet",
    active: "This house / the choice",
    frontier: "Being weighed",
    visited: "Decided",
    excluded: "Left alone",
    found: "Robbed",
  },
  "coin-change": {
    idle: "Not worked out yet",
    active: "This amount / best coin",
    frontier: "One coin away",
    visited: "Fewest coins known",
    excluded: "Not possible",
    found: "Part of the answer",
  },
  "longest-increasing-subsequence": {
    idle: "Not read yet",
    active: "Being read",
    frontier: "Smaller and earlier",
    excluded: "Left out",
    found: "The longest run",
  },
  "binary-search-classic": {
    idle: "Went on to the next look",
    active: "The middle",
    frontier: "Still possible",
    visited: "Looked at, not it",
    excluded: "Ruled out",
    found: "The target",
  },
  "linear-search-find-target": {
    idle: "Face down",
    active: "Just turned over",
    frontier: "The target",
    visited: "Not a match",
    found: "First match",
  },
  "bubble-sort-steps": {
    idle: "Still unsorted",
    active: "The pair / this pass",
    frontier: "Just swapped",
    visited: "Pass finished",
    sorted: "In its final place",
    found: "Sorted / swaps made",
  },
  "selection-sort-k-passes": {
    idle: "Still to search",
    active: "Looked at, or moved away",
    frontier: "Smallest until now",
    sorted: "Picked by a pass",
    found: "The answer",
  },
  "count-smaller-numbers": {
    idle: "Waiting",
    active: "In use now",
    frontier: "Smaller, so counted",
    visited: "Counted / worked out",
    found: "The answer",
  },
  "build-min-heap": {
    idle: "Waiting, or in the heap",
    active: "The number being inserted",
    frontier: "Its parent",
    found: "The finished heap",
  },
  "insertion-sort-list": {
    idle: "Not reached yet",
    active: "The key",
    frontier: "Compared with the key",
    sorted: "In order so far",
    found: "Sorted",
  },
  "course-schedule": {
    idle: "Needs something first",
    active: "Being taken",
    frontier: "Ready to take",
    visited: "Taken",
    excluded: "Can never start",
    found: "Taken, all done",
  },
  "network-delay-time": {
    idle: "No signal yet",
    active: "Sending now",
    frontier: "Signal on its way",
    visited: "Has the signal",
    excluded: "Never reached",
    found: "Last to get it",
  },
  "number-of-connected-components": {
    idle: "Alone / not read yet",
    active: "This edge",
    frontier: "On the way to a root",
    visited: "In a group / read",
  },
  /* Question-keyed rows, towers, thermometers, ledger and bins. */
  "move-zeroes": {
    idle: "Not read yet",
    active: "Just written",
    frontier: "A zero, skipped",
    visited: "Kept",
    excluded: "Free slot",
    found: "Result",
  },
  "remove-duplicates-from-sorted-array": {
    idle: "Not read yet",
    active: "Being read",
    frontier: "Last kept",
    visited: "Kept",
    excluded: "Free slot",
    found: "The first k",
  },
  "sort-colors": {
    active: "A 0",
    frontier: "A 1",
    visited: "A 2",
  },
  "three-sum": {
    idle: "Still possible",
    active: "Held at i",
    frontier: "Under lo and hi",
    visited: "Used as i",
    excluded: "Ruled out",
    found: "Adds up to 0",
  },
  "min-stack": {
    idle: "Call to come",
    active: "Happening now",
    frontier: "Minimum so far",
    visited: "Stored / call done",
    found: "Being returned",
  },
  "evaluate-reverse-polish-notation": {
    idle: "Not read yet",
    active: "Happening now",
    frontier: "Being combined",
    visited: "On the stack / read",
    found: "The answer",
  },
  "daily-temperatures": {
    idle: "Not read yet",
    active: "Today",
    frontier: "Waiting",
    visited: "Answered",
    found: "Just got its answer",
  },
  "implement-queue-using-stacks": {
    idle: "Call to come",
    active: "Happening now",
    frontier: "In in",
    visited: "In out / call done",
    found: "Being returned",
  },
  "two-sum-hash-map": {
    idle: "Not read yet",
    active: "Being read",
    frontier: "Partner needed",
    visited: "In the ledger",
    found: "The pair",
  },
  "group-anagrams": {
    idle: "Not read yet",
    active: "Current word",
    frontier: "Its letters",
    visited: "In a bin",
  },
  /* Lesson-keyed: the algorithms themselves, each with a picture of its own. */
  "counting-sort": {
    idle: "Waiting",
    active: "In use now",
    frontier: "Added to it",
    visited: "Read in this pass",
    sorted: "In its final place",
    found: "Sorted",
  },
  "two-pointers": {
    idle: "Not reached yet",
    active: "Under left and right",
    visited: "In its final place",
    found: "Reversed",
  },
  "stack-basics": {
    idle: "Call to come",
    active: "Happening now",
    visited: "On the stack / call done",
    found: "Being returned",
  },
  "queue-basics": {
    idle: "Call to come",
    active: "Happening now",
    visited: "In the queue / call done",
    found: "Being returned",
  },
  "linked-list-reversal": {
    idle: "Still to do",
    active: "curr",
    frontier: "Kept as next",
    visited: "In the reversed list",
    found: "Reversed",
  },
  "bst-insert": {
    idle: "Not on the way",
    active: "Compared, or just added",
    frontier: "Being inserted",
    visited: "On the way down",
    found: "Finished tree",
  },
  "bst-traversals": {
    idle: "Not reached yet",
    active: "Working here",
    frontier: "Open, not written yet",
    visited: "Written",
    found: "All written",
  },
  "level-order": {
    idle: "Not reached yet",
    active: "Being visited",
    frontier: "In the queue",
    visited: "Visited",
    found: "All visited",
  },
  "heap-insert": {
    idle: "In the heap",
    active: "The new value",
    frontier: "The value it meets",
    found: "In order again",
  },
  "hash-table-chaining": {
    idle: "Bucket / call to come",
    active: "Happening now",
    compare: "A different key",
    visited: "Stored / call done",
    found: "The key itself",
  },
  "union-find": {
    idle: "Not in this step",
    active: "A root",
    frontier: "Climbing, or just hung up",
    visited: "Just pointed at the root",
  },
  "dp-1d": {
    idle: "Not worked out yet",
    active: "This index / the choice",
    frontier: "Being weighed",
    visited: "Worked out",
    excluded: "Not chosen",
    found: "The largest run",
  },
  "dp-2d": {
    idle: "Not reached yet",
    active: "Being filled",
    frontier: "Arrived from here?",
    visited: "Lowest total known",
    found: "The cheapest path",
  },
  /* Question-keyed variable window over positive numbers. The window's colour is the
     verdict on its sum: green while short of the target, yellow once it reaches it
     (L may then shrink). `visited` is left of `left`; `found` only on the last frame. */
  "minimum-size-subarray-sum": {
    idle: "Outside the window",
    active: "In the window, sum below target",
    frontier: "In the window, sum reached target",
    visited: "Left behind by L",
    found: "Shortest window",
  },
  /* Question-keyed quickselect: the window shrinks to the side that can hold the
     target slot, and `excluded` marks what has been thrown away. */
  "kth-largest-element": {
    idle: "Could hold the answer",
    active: "Pivot",
    compare: "Compared to pivot",
    excluded: "Thrown away",
    sorted: "Pivot, in its final slot",
    found: "The answer",
  },
  /* Question-keyed grid. Water is `excluded` (grey, struck through) and land that
     no island has claimed is `frontier` (yellow), so an island is the yellow
     cells that turn green and carry its number. */
  "number-of-islands": {
    frontier: "Land, not visited yet",
    compare: "Next uncounted land",
    active: "Cell being flooded",
    visited: "Claimed by an island",
    excluded: "Water",
  },
  /* The merge copies out of two runs into an output row, so the same colours carry
     "where from" and "where to". */
  "merge-sort": {
    active: "Just copied out",
    compare: "Front of the other run",
    visited: "Already copied out",
    sorted: "Sorted",
  },
  "sliding-window": {
    idle: "Outside the window",
    active: "Current window",
    compare: "Entering",
    excluded: "Leaving",
    found: "Best window",
  },
  quicksort: {
    active: "Pivot",
    compare: "Compared to pivot",
    excluded: "Outside this partition",
    sorted: "In final position",
  },
  "heap-sort": { active: "Sifting", sorted: "Removed from heap" },
  dijkstra: { frontier: "Reachable", visited: "Distance settled" },
  "topological-sort": { frontier: "Ready (no deps left)", visited: "Placed in order" },
};

export function legendLabel(slug: string, state: CellState): string {
  return LEGEND_BY_SLUG[slug]?.[state] ?? LEGEND_DEFAULT[state];
}

/** Every state present in `frame`, whatever its kind. */
export function statesInFrame(frame: Frame): Set<CellState> {
  const states = new Set<CellState>();
  switch (frame.kind) {
    case "array":
      for (const state of Object.values(frame.states)) states.add(state);
      // the second row has its own colours, and the legend must be able to explain them
      for (const state of Object.values(frame.buffer?.states ?? {})) states.add(state);
      break;
    case "tree":
    case "graph":
      for (const node of frame.nodes) states.add(node.state);
      break;
    case "grid":
    case "table":
      for (const cell of frame.cells) states.add(cell.state);
      break;
    case "scene":
      for (const state of Object.values(frame.states)) states.add(state);
      break;
  }
  return states;
}

/** Fixed display order, so rows never reshuffle as states come and go. */
const LEGEND_ORDER: CellState[] = [
  "active",
  "compare",
  "frontier",
  "found",
  "visited",
  "sorted",
  "excluded",
  "idle",
];

/**
 * Every state a whole run ever shows, as legend rows in the stable order.
 *
 * The legend used to list only the states on the current frame, so it grew and
 * shrank row by row as a run went on and the drawing jumped up and down under the
 * learner's eye. Listing the run's whole vocabulary keeps the height still; the
 * caller dims the entries that are not on screen right now.
 */
export function runLegendRows(frames: Frame[], slug: string): LegendRow[] {
  const all = new Set<CellState>();
  for (const f of frames) for (const s of statesInFrame(f)) all.add(s);
  if (all.size <= 1 && all.has("idle")) return [];
  const scene = frames[0]?.kind === "scene" ? frames[0].scene : undefined;
  const dashed = scene ? DASHED[scene] : undefined;
  return LEGEND_ORDER.filter((state) => all.has(state)).map((state) => ({
    state,
    label: legendLabel(slug, state),
    fill: FILL[state],
    ...(state === dashed ? { dashed: true } : {}),
  }));
}

/**
 * Legend rows for the states actually present in `frame`, in a stable order.
 * Empty for a frame of nothing but `idle` cells — there is nothing to explain.
 */
export function legendRows(frame: Frame, slug: string): LegendRow[] {
  const present = statesInFrame(frame);
  if (present.size <= 1 && present.has("idle")) return [];
  return LEGEND_ORDER.filter((state) => present.has(state)).map((state) => ({
    state,
    label: legendLabel(slug, state),
    fill: FILL[state],
  }));
}
