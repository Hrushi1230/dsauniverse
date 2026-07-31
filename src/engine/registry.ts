import { bfsModule } from "@/engine/algorithms/bfs";
import { binarySearchModule } from "@/engine/algorithms/binarySearch";
import { bubbleSortModule } from "@/engine/algorithms/bubbleSort";
import type { AlgorithmModule } from "@/engine/types";

/**
 * Registry of runnable algorithm modules.
 * Keys MUST match the slugs in src/data/algorithms.ts verbatim.
 */
const modules: Record<string, AlgorithmModule> = {
  "binary-search": binarySearchModule,
  "bubble-sort": bubbleSortModule,
  bfs: bfsModule,
};

export function getModule(slug: string): AlgorithmModule | undefined {
  return modules[slug];
}

export function hasModule(slug: string): boolean {
  return Object.prototype.hasOwnProperty.call(modules, slug);
}

export function listModules(): AlgorithmModule[] {
  return Object.values(modules);
}
