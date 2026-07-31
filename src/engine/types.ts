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
  pointers: Array<{ name: string; index: number; color?: "accent" | "warning" | "error" }>;
  ranges: Array<{ from: number; to: number; label?: string; tone?: "tint" | "warning" }>;
  swapPair?: [number, number];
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

export type Frame = ArrayFrame | TreeFrame | GraphFrame | GridFrame | TableFrame;

export type AuxPanel =
  | { kind: "stack"; label: string; items: Array<{ id: string; label: string; state?: CellState }> }
  | { kind: "queue"; label: string; items: Array<{ id: string; label: string; state?: CellState }> }
  | { kind: "keyvalue"; label: string; rows: Array<{ k: string; v: string; highlight?: boolean }> }
  | { kind: "log"; label: string; lines: string[] };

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

export type AlgorithmRun = {
  slug: string;
  steps: Step[];
  pseudocode: string[];
  /** lines aligned to the SAME codeLine numbers */
  codeByLang: Record<"js" | "ts" | "py", string[]>;
  inputSummary: string;
  /** human-readable outcome */
  result: string;
  totalCounters: Record<string, number>;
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
};
