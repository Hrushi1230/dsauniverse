import { bfsModule } from "@/engine/algorithms/bfs";
import { binarySearchModule } from "@/engine/algorithms/binarySearch";
import { bubbleSortModule } from "@/engine/algorithms/bubbleSort";
import { dfsModule } from "@/engine/algorithms/dfs";
import { dijkstraModule } from "@/engine/algorithms/dijkstra";
import { heapSortModule } from "@/engine/algorithms/heapSort";
import { insertionSortModule } from "@/engine/algorithms/insertionSort";
import { mergeSortModule } from "@/engine/algorithms/mergeSort";
import { quicksortModule } from "@/engine/algorithms/quicksort";
import { selectionSortModule } from "@/engine/algorithms/selectionSort";
import { slidingWindowModule } from "@/engine/algorithms/slidingWindow";
import { topologicalSortModule } from "@/engine/algorithms/topologicalSort";
import type { AlgorithmModule } from "@/engine/types";

/**
 * Registry of runnable algorithm modules.
 * Keys MUST match the slugs in src/data/algorithms.ts verbatim.
 */
const modules: Record<string, AlgorithmModule> = {
  "binary-search": binarySearchModule,
  "bubble-sort": bubbleSortModule,
  "insertion-sort": insertionSortModule,
  "selection-sort": selectionSortModule,
  "merge-sort": mergeSortModule,
  quicksort: quicksortModule,
  "heap-sort": heapSortModule,
  "sliding-window": slidingWindowModule,
  bfs: bfsModule,
  dfs: dfsModule,
  dijkstra: dijkstraModule,
  "topological-sort": topologicalSortModule,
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
