/**
 * Engine contract types. Pure TypeScript — no React, no DOM, no timers.
 * Unrelated to src/data/types.ts (content metadata).
 */

export type CellState =
  | "idle"
  | "active"
  | "visited"
  | "frontier"
  | "found"
  | "excluded"
  | "compare"
  | "sorted";

export type EdgeState = "idle" | "active" | "tree" | "rejected";

export type ArrayFrame = {
  kind: "array";
  values: (number | string)[];
  /** index -> state */
  states: Record<number, CellState>;
  /**
   * `note` is a short expression shown under the pointer label — the arithmetic
   * that put the pointer where it is, e.g. `floor((0 + 9) / 2) = 4`. Keep it to
   * roughly 26 characters; the view clamps it to the canvas but cannot shrink it.
   */
  pointers: Array<{
    name: string;
    index: number;
    color?: "accent" | "warning" | "error";
    note?: string;
  }>;
  /**
   * Set on every frame of a run that will ever carry a pointer `note`. The view
   * reserves the note row up front — a row that appears and disappears between
   * steps would resize the canvas under the array.
   */
  pointerNotes?: boolean;
  ranges: Array<{ from: number; to: number; label?: string; tone?: "tint" | "warning" }>;
  /**
   * How many range rows the view should reserve. Set it to the largest
   * `ranges.length` the run will ever emit; merge-sort and sliding-window swing
   * between one and two, which resized the canvas mid-playback. Defaults to
   * `ranges.length` when absent.
   */
  rangeRows?: number;
  swapPair?: [number, number];
  /**
   * A second row under the main one: an output being built from the first, as
   * merge sort builds the merged run. Slot `s` sits under main-row cell
   * `from + s`; slots past `values.length` draw as empty outlines.
   * `sources[s]` is the main-row index value `s` was taken from, so the view
   * can show it travelling down.
   */
  buffer?: {
    from: number;
    slots: number;
    values: (number | string)[];
    states?: Record<number, CellState>;
    sources?: number[];
    label?: string;
  };
  /**
   * Set on every frame of a run that will ever carry a `buffer`, so the canvas
   * reserves the row up front instead of growing when the first one appears.
   */
  reserveBuffer?: boolean;
};

export type TreeFrame = {
  kind: "tree";
  nodes: Array<{
    id: string;
    label: string | number;
    x: number;
    y: number;
    state: CellState;
    badge?: string;
  }>;
  edges: Array<{ from: string; to: string; state: EdgeState; label?: string }>;
};

export type GraphFrame = {
  kind: "graph";
  directed: boolean;
  weighted: boolean;
  nodes: Array<{
    id: string;
    label: string;
    x: number;
    y: number;
    state: CellState;
    dist?: number | null;
    badge?: string;
  }>;
  edges: Array<{ from: string; to: string; weight?: number; state: EdgeState }>;
};

export type GridFrame = {
  kind: "grid";
  rows: number;
  cols: number;
  cells: Array<{ r: number; c: number; state: CellState; label?: string | number }>;
  path?: Array<[number, number]>;
};

export type TableFrame = {
  kind: "table";
  title?: string;
  rowLabels: (string | number)[];
  colLabels: (string | number)[];
  cells: Array<{ r: number; c: number; value: string | number | null; state: CellState }>;
};

/**
 * A scene: the question's own picture (water in a tank, a chain of list nodes, a stack
 * of plates...) rather than a recoloured row of boxes. The engine emits plain data and
 * never draws; each scene id has a pure renderer in `components/viz/scenes/` and a pure,
 * overlap-tested layout in `lib/scenes/`. One union member per scene. See
 * docs/question-visual-language.md.
 */
export type WaterTankScene = {
  kind: "scene";
  scene: "water-tank";
  /** which part of a round this frame shows; the drawing uses it for cues only */
  stage: "setup" | "measure" | "record" | "move" | "done";
  /** wall heights, left to right */
  heights: number[];
  /** the two walls the pointers stand on (on the last frame: the best pair) */
  pair: { left: number; right: number } | null;
  /**
   * Water drawn between the pair, up to this height (the shorter wall). null means the
   * pair has not been measured yet, so no water is drawn.
   */
  level: number | null;
  /** the best container found so far (area = width x level of that pair) */
  best: { left: number; right: number; area: number } | null;
  /** outcome of the record step: a new best, or the old best kept; null on every other step */
  verdict: "new-best" | "kept" | null;
  /** the tags under the walls: `L` and `R` while searching, `best` on the last frame */
  pointers: Array<{ name: string; index: number }>;
  /**
   * Only on the move step: the container just measured and the wall dropped, so the picture can
   * show a faint ghost of that container and an arrow to the pointer's new position.
   */
  drop: {
    wall: number;
    to: number;
    ghost: { left: number; right: number; level: number };
  } | null;
  /** per-wall state (colour + shape cue + legend) */
  states: Record<number, CellState>;
};

/** best-time-to-buy-and-sell-stock: a price line read one day at a time. Days are 0-based here. */
export type PriceChartScene = {
  kind: "scene";
  scene: "price-chart";
  stage: "setup" | "new-low" | "measure" | "record" | "done";
  prices: number[];
  /** the day being read; later days are drawn as not seen yet */
  today: number;
  /** cheapest day so far (first one on a tie); null on the last frame */
  low: number | null;
  /** the trade on show: low to today while measuring, the best one on the last frame */
  trade: { buy: number; sell: number; profit: number } | null;
  /** best trade recorded so far; null while no trade earns anything */
  best: { buy: number; sell: number; profit: number } | null;
  /** outcome of the record step, null on every other step */
  verdict: "new-best" | "kept" | null;
  states: Record<number, CellState>;
};

/**
 * A strip of letters or numbers read by pointers, for questions about pairs and runs.
 * Which parts are present is what makes each question look like itself: a lens over a
 * window and a tray of its letters, a bridge carrying a sum, nested arcs joining mirror
 * letters, or a stack tray with arcs joining bracket pairs.
 */
export type StripScene = {
  kind: "scene";
  scene: "strip";
  stage: string;
  /** what the strip is, for the screen-reader label, e.g. "Text" */
  noun: string;
  cells: string[];
  /** first number shown under the cells: 0, or 1 when the question counts from 1 */
  indexBase: 0 | 1;
  /** every pointer name the run ever uses, one lane each, so nothing moves between steps */
  lanes: string[];
  pointers: Array<{ name: string; index: number }>;
  /** the current window, or null while it is empty */
  lens: { from: number; to: number } | null;
  /** best window so far (dashed); undefined when the question has none */
  best?: { from: number; to: number } | null;
  /** two cells joined by a flat bridge that carries a sum; undefined when unused */
  bridge?: { from: number; to: number; label: string } | null;
  /** pairs of cells joined above the strip. Never crossing: nested or side by side */
  arcs: Array<{ from: number; to: number; tone: "match" | "live" | "clash" }>;
  /** the set or stack beside the code; `at` is the cell the item came from */
  tray: {
    label: string;
    capacity: number;
    items: Array<{ at: number; text: string; state: CellState }>;
  } | null;
  /** short facts above the drawing; `mark: "best"` puts the dashed key in front */
  readout: Array<{ text: string; mark?: "best" }>;
  states: Record<number, CellState>;
};

/** Bars as ground, water per column on top, and the two tallest walls seen from each side. */
export type RainBasinScene = {
  kind: "scene";
  scene: "rain-basin";
  stage: "setup" | "choose" | "fill" | "raise" | "done";
  heights: number[];
  /** water settled above each column; null while the column is not checked */
  water: Array<number | null>;
  left: number | null;
  right: number | null;
  leftMax: number;
  rightMax: number;
  /** the side whose wall is lower, so its water level is certain */
  side: "left" | "right" | null;
  total: number;
  states: Record<number, CellState>;
};

/**
 * A linked list drawn as boxes with arrows. A node keeps its `id` for the whole run, so a
 * node that changes place is seen to move, and an arrow that is re-pointed is seen to change.
 */
export type ChainScene = {
  kind: "scene";
  scene: "chain";
  stage: string;
  /** columns and rows reserved for the whole run */
  cols: number;
  rows: Array<{ label?: string; lanes: string[] }>;
  /** keep room under the row for a long arrow or a ruler */
  under: boolean;
  nodes: Array<{
    id: string;
    text: string;
    kind: "value" | "null" | "dummy";
    row: number;
    col: number;
    state: CellState;
  }>;
  /** `next` arrows. Neighbours get a straight arrow, any other pair one that runs underneath */
  links: Array<{ from: string; to: string; tone: "idle" | "new" | "cut" }>;
  pointers: Array<{ name: string; node: string }>;
  /** distance between two nodes of row 0, drawn underneath */
  ruler: { from: string; to: string; label: string } | null;
  readout: string[];
  /** state of each value node, by its order in the input: feeds the legend */
  states: Record<number, CellState>;
};

/**
 * A binary tree. Every node has a column of its own (its in-order place), so two nodes can
 * never collide, and a node keeps its `id`, so a node that changes sides is seen to travel.
 */
export type TreeStageScene = {
  kind: "scene";
  scene: "tree-stage";
  stage: string;
  /** columns and levels reserved for the whole run */
  slots: number;
  levels: number;
  /** number the levels down the left side, from 1 */
  ladder: boolean;
  /** keep room for an eye on the right; `sees` is the node it looks at */
  eye: boolean;
  sees: string | null;
  /** the level being worked on, drawn as a band */
  band: number | null;
  nodes: Array<{
    id: string;
    text: string;
    slot: number;
    level: number;
    state: CellState;
    /** one or two characters beside the node: a returned height, or p / q */
    badge?: string;
    /** the shelf whose first tile this node was; it flies in from there */
    enter?: number;
  }>;
  /** `id` names a place in the tree, for edges that stay while the nodes on them change */
  edges: Array<{ from: string; to: string; tone: "idle" | "path"; id?: string }>;
  /** rows of tiles under the tree. Tiles fly in from their node; one outline per group */
  shelves: Array<{
    label: string;
    capacity: number;
    items: Array<{ node: string; text: string; state: CellState; group?: number }>;
  }>;
  /** the open interval a value must lie in; undefined when the question has none */
  line?: {
    values: number[];
    low: number | null;
    high: number | null;
    at: number | null;
    ok: boolean;
  };
  readout: string[];
  states: Record<number, CellState>;
};

/** A dynamic-programming table: arrows run from the cells a value was computed from. */
export type DpGridScene = {
  kind: "scene";
  scene: "dp-grid";
  stage: string;
  rowLabels: string[];
  colLabels: string[];
  /** length of the longest number of the whole run, so the digits keep one size */
  digits: number;
  /** row by row; null while a cell is not filled yet */
  values: Array<number | null>;
  /** what each cell itself costs, written small in its corner; undefined when there is none */
  costs?: number[];
  current: { r: number; c: number } | null;
  /** neighbours (up, left or up-left) the current cell looked at */
  sources: Array<{ r: number; c: number; chosen: boolean }>;
  /** finished route through the table, one arrow per move */
  trail: Array<{ r: number; c: number }>;
  readout: string[];
  /** by cell index, `r * columns + c` */
  states: Record<number, CellState>;
};

/** One row of tiles that keep their `id`, so a moved or copied value is seen to travel. */
export type TileRowScene = {
  kind: "scene";
  scene: "tile-row";
  stage: string;
  size: number;
  /** `from` is the slot a new tile flies in from */
  tiles: Array<{ id: string; text: string; slot: number; state: CellState; from?: number }>;
  lanes: string[];
  pointers: Array<{ name: string; index: number }>;
  /** labelled bars under the row; undefined when the question has none */
  zones?: Array<{ from: number; to: number; label: string }>;
  /** joins some slots under the row with their sum; undefined when the question has none */
  link?: { slots: number[]; label: string } | null;
  /** results collected under the row; `capacity` and `chars` reserve their room */
  finds?: { label: string; capacity: number; chars: number; items: string[] };
  readout: string[];
  states: Record<number, CellState>;
};

/** Stacks drawn as towers of plates, fed by a track of tokens or calls. */
export type TowersScene = {
  kind: "scene";
  scene: "towers";
  stage: string;
  /** `sub` is what the call returned; it appears once `shown` */
  track: Array<{ text: string; sub?: string; shown?: boolean; state: CellState }>;
  current: number | null;
  towers: Array<{ label: string; capacity: number }>;
  /** `tower` -1 is the workbench, where `level` 0 is the left operand and 1 the right one */
  plates: Array<{
    id: string;
    text: string;
    tower: number;
    level: number;
    state: CellState;
    from?: "track" | "bench";
  }>;
  /** the operator between the two operands; undefined when the question has no workbench */
  bench?: { op: string } | null;
  /** a name that stays beside the top plate of the only tower */
  mark?: string;
  readout: string[];
  states: Record<number, CellState>;
};

/** Days as thermometers, the days still waiting in a stack, and each day's answer. */
export type ThermoScene = {
  kind: "scene";
  scene: "thermo";
  stage: string;
  temps: number[];
  waits: Array<number | null>;
  /** the stack, bottom first */
  waiting: number[];
  /** most days that ever wait at once */
  capacity: number;
  measure: { from: number; to: number; label: string } | null;
  readout: string[];
  states: Record<number, CellState>;
};

/** Numbers read one by one, and the ledger (hash map) of the ones already seen. */
export type LedgerScene = {
  kind: "scene";
  scene: "ledger";
  stage: string;
  nums: number[];
  current: number | null;
  /** in the order they were written; `at` is the index stored for the value */
  rows: Array<{ value: number; at: number }>;
  capacity: number;
  need: { value: number; hit: number | null; checked: boolean } | null;
  readout: string[];
  states: Record<number, CellState>;
};

/** Words whose letters are sorted on a bench to find the bin they belong in. */
export type BinsScene = {
  kind: "scene";
  scene: "bins";
  stage: string;
  words: string[];
  /** letters keep their id while they change places */
  bench: Array<{ id: string; text: string; slot: number }>;
  benchSlots: number;
  sorted: boolean;
  bins: Array<{ key: string; words: number[] }>;
  binCount: number;
  binDepth: number;
  current: { word: number; bin: number | null } | null;
  readout: string[];
  states: Record<number, CellState>;
};

/** A staircase whose treads hold the number of ways to stand on them. */
export type StairsScene = {
  kind: "scene";
  scene: "stairs";
  stage: string;
  /** index 0 is the ground */
  ways: Array<number | null>;
  current: number | null;
  /** hops that end on the current step, nearest start first */
  hops: number[];
  readout: string[];
  states: Record<number, CellState>;
};

/** One row of best answers, under what it is computed from: houses, coins or bars. */
export type DpRowScene = {
  kind: "scene";
  scene: "dp-row";
  stage: string;
  theme: "houses" | "coins" | "bars" | "tiles";
  /** index or amount under each column */
  labels: string[];
  /** the input value of each column; empty for coins, whose columns are amounts */
  inputs: number[];
  /** what the row of answers is called */
  rowLabel: string;
  values: Array<string | null>;
  /** choices weighed at this step; undefined means the question has none */
  cards?: Array<{ id: string; text: string; sub: string; state: CellState; round?: boolean }>;
  /** which earlier answers a value came from */
  links: Array<{ from: number; to: number; strong: boolean }>;
  /** most links that ever end in one place, so their room is kept from the start */
  /** coins only: the real pile behind each answer, bottom coin first, empty while unknown */
  piles?: number[][];
  /** coins in the tallest pile of the whole run, so the row can stay put */
  pileRoom?: number;
  linkRoom: number;
  readout: string[];
  states: Record<number, CellState>;
};

/** Nodes standing in groups that merge, with the parent list underneath. */
export type GroupsScene = {
  kind: "scene";
  scene: "groups";
  stage: string;
  n: number;
  track: Array<{ text: string; state: CellState }>;
  parent: number[];
  groups: Array<{ root: number; members: number[]; hot: boolean }>;
  edges: Array<{ id: number; a: number; b: number; hot: boolean }>;
  readout: string[];
  /** by node; the edge list has its own states */
  states: Record<number, CellState>;
};

/** Binary search: every look gets a row, and only what is still possible drops to the next. */
export interface HalvingScene {
  kind: "scene";
  scene: "halving";
  stage: string;
  values: number[];
  /** one row per look, holding the cells from `lo` on; `cells` are their states */
  rows: Array<{ lo: number; cells: CellState[] }>;
  /** most rows any search of this size can need */
  capacity: number;
  readout: string[];
  /** by row * size + index */
  states: Record<number, CellState>;
}

/** Cards on a table, one of which may be held above the row. */
export interface CardsScene {
  kind: "scene";
  scene: "cards";
  stage: string;
  size: number;
  cards: Array<{ id: string; text: string; slot: number; held?: boolean; state: CellState }>;
  /** verdict under each card, "" while there is none; null when this run has none at all */
  marks: string[] | null;
  readout: string[];
  /** in the order of `cards` */
  states: Record<number, CellState>;
}

/** Bars that trade places, with the swaps of every pass counted underneath. */
export interface BarSwapScene {
  kind: "scene";
  scene: "bar-swap";
  stage: string;
  bars: Array<{ id: string; value: number; slot: number; state: CellState }>;
  /** one entry per pass, null before it starts */
  tally: Array<number | null>;
  /** the pass that is running, or null */
  pass: number | null;
  readout: string[];
  /** in the order of `bars` */
  states: Record<number, CellState>;
}

/** Bars searched for the smallest one, which is picked out pass by pass. */
export interface PickBarsScene {
  kind: "scene";
  scene: "pick-bars";
  stage: string;
  bars: Array<{ id: string; value: number; slot: number; state: CellState }>;
  /** the number each pass picked, null before it did */
  picks: Array<number | null>;
  pass: number | null;
  /** where the tag "smallest" points */
  smallest: number | null;
  readout: string[];
  /** in the order of `bars` */
  states: Record<number, CellState>;
}

/** One column of blocks per value, and a running total of all blocks further left. */
export interface ColumnsScene {
  kind: "scene";
  scene: "columns";
  stage: string;
  input: Array<{ value: number; state: CellState }>;
  /** the answer under each input number, null before it is known */
  answers: Array<{ value: number; state: CellState } | null>;
  /** how many columns there are: one for every value from 0 up */
  columns: number;
  /** the tallest column of the run, so blocks keep one size */
  peak: number;
  /** `from` is the input index of the block */
  blocks: Array<{ from: number; column: number; level: number; state: CellState }>;
  below: Array<{ value: number; state: CellState } | null>;
  readout: string[];
  /** input, then answers, then blocks, then totals */
  states: Record<number, CellState>;
}

/** A directed graph drawn on a ring, so no arrow can pass behind a third node. */
export interface RingScene {
  kind: "scene";
  scene: "ring";
  stage: string;
  nodes: Array<{ id: number; sub: string; state: CellState }>;
  /** the longest `sub` of the run, so nodes keep one size */
  subChars: number;
  /** hot: in use now. kept: the best way in so far. gone: no longer in the way. */
  edges: Array<{
    from: number;
    to: number;
    label?: string;
    tone: "idle" | "hot" | "kept" | "gone";
  }>;
  /** what was finished, in order; `labels` name the one or two lines of an item */
  strip: { labels: string[]; items: Array<{ node: number; sub?: string; state: CellState }> };
  readout: string[];
  /** by position in `nodes` */
  states: Record<number, CellState>;
}

/** A queue kept in a row of fixed length; the arrow underneath leads from the last place to the first. */
export interface QueueLoopScene {
  kind: "scene";
  scene: "queue-loop";
  stage: string;
  track: Array<{ text: string; sub: string; shown: boolean; state: CellState }>;
  current: number | null;
  capacity: number;
  tiles: Array<{ id: string; text: string; slot: number; state: CellState }>;
  head: number;
  tail: number;
  /** a pointer has just gone round */
  wrapped: boolean;
  readout: string[];
  states: Record<number, CellState>;
}

/** Counting sort: the input, one counter per value, and the output, joined by the line being followed. */
export interface CountRowsScene {
  kind: "scene";
  scene: "count-rows";
  stage: string;
  input: Array<{ text: string; state: CellState }>;
  counts: Array<{ value: number; state: CellState }>;
  /** `from` is the input place the tile was copied from */
  output: Array<{ text: string; slot: number; from: number; state: CellState }>;
  /** input place to value, and value to output place */
  read: { from: number; to: number } | null;
  write: { from: number; to: number } | null;
  /** one counter added to its right neighbour */
  carry: number | null;
  readout: string[];
  states: Record<number, CellState>;
}

/** A hash table: a row of buckets, each with the chain of keys that landed in it. */
export interface BucketsScene {
  kind: "scene";
  scene: "buckets";
  stage: string;
  track: Array<{ text: string; sub: string; shown: boolean; state: CellState }>;
  current: number | null;
  buckets: CellState[];
  chains: Array<Array<{ id: string; text: string; state: CellState }>>;
  /** longest chain of the whole run */
  capacity: number;
  /** links of the current bucket followed so far, counted from the bucket itself */
  walked: { bucket: number; links: number } | null;
  readout: string[];
  states: Record<number, CellState>;
}

/** Union-find: every group is a tree of parent links, with the parent list underneath. */
export interface ForestScene {
  kind: "scene";
  scene: "forest";
  stage: string;
  track: Array<{ text: string; state: CellState }>;
  parent: number[];
  /** levels of the tallest tree of the whole run */
  levels: number;
  /** nodes whose link to their parent is lit */
  hot: number[];
  readout: string[];
  /** by node */
  states: Record<number, CellState>;
}

export type SceneFrame =
  | HalvingScene
  | CardsScene
  | BarSwapScene
  | PickBarsScene
  | ColumnsScene
  | RingScene
  | WaterTankScene
  | PriceChartScene
  | StripScene
  | RainBasinScene
  | ChainScene
  | TreeStageScene
  | DpGridScene
  | TileRowScene
  | TowersScene
  | ThermoScene
  | LedgerScene
  | BinsScene
  | StairsScene
  | DpRowScene
  | GroupsScene
  | QueueLoopScene
  | CountRowsScene
  | BucketsScene
  | ForestScene;

export type Frame = ArrayFrame | TreeFrame | GraphFrame | GridFrame | TableFrame | SceneFrame;

export type AuxPanel =
  | { kind: "stack"; label: string; items: Array<{ id: string; label: string; state?: CellState }> }
  | { kind: "queue"; label: string; items: Array<{ id: string; label: string; state?: CellState }> }
  | { kind: "keyvalue"; label: string; rows: Array<{ k: string; v: string; highlight?: boolean }> }
  | { kind: "log"; label: string; lines: string[] }
  /**
   * One row per input item with what it costs at the current candidate answer,
   * plus that total judged against a budget.
   *
   * Needed by "binary search the answer" questions, where the searched axis is a
   * range of candidate answers rather than the input itself: each probe is an O(n)
   * computation over the whole input instead of a lookup, so the sum has to be on
   * screen to be checkable. Deliberately a new kind rather than a reuse of
   * `keyvalue` — dijkstra, heap-sort and sliding-window all emit `keyvalue` panels
   * that the player currently does not render, so widening that path would have
   * changed three visualizers nobody asked to change.
   */
  | {
      kind: "cost";
      label: string;
      rows: Array<{ id: string; item: string; cost: string }>;
      /** `budgetLabel` names the second line (default "allowed"); a question where the
       * total must REACH the budget, not stay under it, says "target" instead. */
      total?: {
        label: string;
        value: string;
        budget: string;
        budgetLabel?: string;
        /** A value below its budget is normal progress, not an error: no red, no cross. */
        progress?: boolean;
        ok: boolean;
      };
    };

export type Step = {
  /** index in the step list, filled by the builder */
  i: number;
  frame: Frame;
  /** stack / queue / dist table / log beside the main view */
  aux?: AuxPanel[];
  /** 1-based line in the algorithm's pseudocode */
  codeLine: number;
  /** ONE plain-English sentence, present tense */
  narration: string;
  /** optional deeper 1-2 sentences */
  detail?: string;
  /** e.g. 'partition', 'relax-edges' — used for the timeline */
  phase: string;
  /** comparisons, swaps, visits, pushes... */
  counters: Record<string, number>;
  /** scrubber tick marks + quiz anchor points */
  isMilestone?: boolean;
};

/**
 * Translates a pseudocode line number into the line to highlight in a real
 * language listing.
 *
 * Braced languages need closing lines that pseudocode does not have, and some
 * listings merge two pseudocode lines into one statement, so the two are not
 * 1:1 — before this existed, `codeLine: 12` on binary search highlighted
 * `return -1` in Python and a bare `}` in JS.
 *
 * `map[lang][pseudoLine - 1]` is the 1-based line in that listing, or 0 when
 * that listing has no counterpart at all (highlight nothing rather than
 * highlight the wrong statement). A module with no entry for a language falls
 * back to identity, which is only correct when that listing has no extra
 * closing lines.
 */
export type CodeLineMap = Partial<Record<"js" | "ts" | "py", number[]>>;

export type AlgorithmRun = {
  slug: string;
  steps: Step[];
  pseudocode: string[];
  /** Real-language listings; line numbers do NOT match `codeLine` — see `codeMap`. */
  codeByLang: Record<"js" | "ts" | "py", string[]>;
  /** Per-language translation of `Step.codeLine`. Absent means identity. */
  codeMap?: CodeLineMap;
  inputSummary: string;
  /** human-readable outcome */
  result: string;
  totalCounters: Record<string, number>;
  /** True if steps reached MAX_FRAMES and simulation was truncated early */
  truncated?: boolean;
};

export type InputField =
  | { name: string; label: string; kind: "numbers"; default: string; help?: string; max?: number }
  | { name: string; label: string; kind: "number"; default: number; min: number; max: number }
  | { name: string; label: string; kind: "text"; default: string }
  | { name: string; label: string; kind: "select"; default: string; options: string[] }
  | { name: string; label: string; kind: "graph"; default: string; help?: string }
  | { name: string; label: string; kind: "grid"; default: string; help?: string };

export type ValidationResult =
  | { ok: true; parsed: Record<string, unknown> }
  | { ok: false; error: string };

export type AlgorithmModule = {
  slug: string;
  inputs: InputField[];
  validate(raw: Record<string, string>): ValidationResult;
  run(parsed: Record<string, unknown>): AlgorithmRun;
  presets: Array<{ label: string; values: Record<string, string> }>;
  /** What THIS question costs, when it differs from the technique it is filed under. */
  cost?: { time: string; space: string };
};
