import { afterPassesModule } from "@/engine/algorithms/afterPasses";
import { buildMinHeapModule } from "@/engine/algorithms/buildMinHeap";
import { smallerNumbersModule } from "@/engine/algorithms/smallerNumbers";
import { bestTimeToBuySellStockModule } from "@/engine/algorithms/bestTimeToBuySellStock";
import { bfsModule } from "@/engine/algorithms/bfs";
import { binarySearchModule } from "@/engine/algorithms/binarySearch";
import { bubbleSortModule } from "@/engine/algorithms/bubbleSort";
import { cloneGraphModule } from "@/engine/algorithms/cloneGraph";
import { containerWithMostWaterModule } from "@/engine/algorithms/containerWithMostWater";
import { dfsModule } from "@/engine/algorithms/dfs";
import { dijkstraModule } from "@/engine/algorithms/dijkstra";
import { findMinimumRotatedModule } from "@/engine/algorithms/findMinimumRotated";
import { firstBadVersionModule } from "@/engine/algorithms/firstBadVersion";
import { heapSortModule } from "@/engine/algorithms/heapSort";
import { insertionSortModule } from "@/engine/algorithms/insertionSort";
import { kthLargestModule } from "@/engine/algorithms/kthLargest";
import { kokoEatingBananasModule } from "@/engine/algorithms/kokoEatingBananas";
import { linearSearchModule } from "@/engine/algorithms/linearSearch";
import { longestSubstringModule } from "@/engine/algorithms/longestSubstring";
import { maxConsecutiveOnesIIIModule } from "@/engine/algorithms/maxConsecutiveOnesIII";
import { mergeSortModule } from "@/engine/algorithms/mergeSort";
import { mergeSortedArraysModule } from "@/engine/algorithms/mergeSortedArrays";
import { minimumSizeSubarraySumModule } from "@/engine/algorithms/minimumSizeSubarraySum";
import { numberOfIslandsModule } from "@/engine/algorithms/numberOfIslands";
import { peakIndexMountainModule } from "@/engine/algorithms/peakIndexMountain";
import { quicksortModule } from "@/engine/algorithms/quicksort";
import { searchInsertPositionModule } from "@/engine/algorithms/searchInsertPosition";
import { searchRotatedModule } from "@/engine/algorithms/searchRotated";
import { selectionSortModule } from "@/engine/algorithms/selectionSort";
import { slidingWindowModule } from "@/engine/algorithms/slidingWindow";
import { topKFrequentModule } from "@/engine/algorithms/topKFrequent";
import { topologicalSortModule } from "@/engine/algorithms/topologicalSort";
import { linkedListCycleModule } from "@/engine/algorithms/linkedListCycle";
import { mergeTwoListsModule } from "@/engine/algorithms/mergeTwoLists";
import { middleOfLinkedListModule } from "@/engine/algorithms/middleOfLinkedList";
import { removeNthFromEndModule } from "@/engine/algorithms/removeNthFromEnd";
import { reverseLinkedListModule } from "@/engine/algorithms/reverseLinkedList";
import { trappingRainWaterModule } from "@/engine/algorithms/trappingRainWater";
import { twoSumSortedModule } from "@/engine/algorithms/twoSumSorted";
import { validPalindromeModule } from "@/engine/algorithms/validPalindrome";
import { validParenthesesModule } from "@/engine/algorithms/validParentheses";
import { binaryTreeLevelOrderModule } from "@/engine/algorithms/binaryTreeLevelOrder";
import { maximumDepthModule } from "@/engine/algorithms/maximumDepth";
import { invertBinaryTreeModule } from "@/engine/algorithms/invertBinaryTree";
import { lowestCommonAncestorBstModule } from "@/engine/algorithms/lowestCommonAncestorBst";
import { validateBstModule } from "@/engine/algorithms/validateBst";
import { diameterOfBinaryTreeModule } from "@/engine/algorithms/diameterOfBinaryTree";
import { rightSideViewModule } from "@/engine/algorithms/rightSideView";
import { uniquePathsModule } from "@/engine/algorithms/uniquePaths";
import { longestCommonSubsequenceModule } from "@/engine/algorithms/longestCommonSubsequence";
import { editDistanceModule } from "@/engine/algorithms/editDistance";
import { moveZeroesModule } from "@/engine/algorithms/moveZeroes";
import { removeDuplicatesModule } from "@/engine/algorithms/removeDuplicates";
import { sortColorsModule } from "@/engine/algorithms/sortColors";
import { threeSumModule } from "@/engine/algorithms/threeSum";
import { minStackModule } from "@/engine/algorithms/minStack";
import { evalRpnModule } from "@/engine/algorithms/evalRpn";
import { dailyTemperaturesModule } from "@/engine/algorithms/dailyTemperatures";
import { queueUsingStacksModule } from "@/engine/algorithms/queueUsingStacks";
import { twoSumHashMapModule } from "@/engine/algorithms/twoSumHashMap";
import { groupAnagramsModule } from "@/engine/algorithms/groupAnagrams";
import { climbingStairsModule } from "@/engine/algorithms/climbingStairs";
import { houseRobberModule } from "@/engine/algorithms/houseRobber";
import { coinChangeModule } from "@/engine/algorithms/coinChange";
import { longestIncreasingSubsequenceModule } from "@/engine/algorithms/longestIncreasingSubsequence";
import { binarySearchClassicModule } from "@/engine/algorithms/binarySearchClassic";
import { findTargetModule } from "@/engine/algorithms/findTarget";
import { countSwapsModule } from "@/engine/algorithms/countSwaps";
import { insertionSortCardsModule } from "@/engine/algorithms/insertionSortCards";
import { courseScheduleModule } from "@/engine/algorithms/courseSchedule";
import { networkDelayTimeModule } from "@/engine/algorithms/networkDelayTime";
import { connectedComponentsModule } from "@/engine/algorithms/connectedComponents";
import type { AlgorithmModule } from "@/engine/types";
import { countingSortModule } from "@/engine/algorithms/countingSort";
import { twoPointersModule } from "@/engine/algorithms/twoPointers";
import { stackBasicsModule } from "@/engine/algorithms/stackBasics";
import { queueBasicsModule } from "@/engine/algorithms/queueBasics";
import { linkedListReversalModule } from "@/engine/algorithms/linkedListReversal";
import { bstInsertModule } from "@/engine/algorithms/bstInsert";
import { bstTraversalsModule } from "@/engine/algorithms/bstTraversals";
import { levelOrderModule } from "@/engine/algorithms/levelOrder";
import { heapInsertModule } from "@/engine/algorithms/heapInsert";
import { hashTableChainingModule } from "@/engine/algorithms/hashTableChaining";
import { unionFindModule } from "@/engine/algorithms/unionFind";
import { dp1dModule } from "@/engine/algorithms/dp1d";
import { dp2dModule } from "@/engine/algorithms/dp2d";

/**
 * Registry of runnable algorithm modules.
 * Keys MUST match the slugs in src/data/algorithms.ts verbatim.
 */
const modules: Record<string, AlgorithmModule> = {
  "binary-search": binarySearchModule,
  "linear-search": linearSearchModule,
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
  "counting-sort": countingSortModule,
  "two-pointers": twoPointersModule,
  "stack-basics": stackBasicsModule,
  "queue-basics": queueBasicsModule,
  "linked-list-reversal": linkedListReversalModule,
  "bst-insert": bstInsertModule,
  "bst-traversals": bstTraversalsModule,
  "level-order": levelOrderModule,
  "heap-insert": heapInsertModule,
  "hash-table-chaining": hashTableChainingModule,
  "union-find": unionFindModule,
  "dp-1d": dp1dModule,
  "dp-2d": dp2dModule,
};

/**
 * Registry of runnable modules keyed by PROBLEM slug.
 *
 * Six searching questions — First Bad Version, Search in Rotated Sorted Array,
 * Find Minimum in Rotated Sorted Array, Peak Index in a Mountain Array, Search
 * Insert Position and Koko Eating Bananas — all declare
 * `algorithmSlug: "binary-search"`, because that is genuinely the technique they
 * teach. Resolving their animation by algorithm therefore showed all six the
 * same plain binary-search run, which animates none of them: none is a plain
 * search for a value in a sorted list, and two do not search an array at all.
 *
 * Keys here MUST match the slugs in src/data/problems.ts verbatim. These modules
 * are deliberately absent from `modules` above and from `listModules()`, whose
 * contract is that every slug it returns also exists in src/data/algorithms.ts.
 * Use `listAllModules()` for validation sweeps that should cover both.
 */
const problemModules: Record<string, AlgorithmModule> = {
  "best-time-to-buy-and-sell-stock": bestTimeToBuySellStockModule,
  "find-minimum-in-rotated-sorted-array": findMinimumRotatedModule,
  "first-bad-version": firstBadVersionModule,
  "clone-graph": cloneGraphModule,
  "container-with-most-water": containerWithMostWaterModule,
  "koko-eating-bananas": kokoEatingBananasModule,
  "kth-largest-element": kthLargestModule,
  "max-consecutive-ones-iii": maxConsecutiveOnesIIIModule,
  "merge-sorted-arrays": mergeSortedArraysModule,
  "minimum-size-subarray-sum": minimumSizeSubarraySumModule,
  "number-of-islands": numberOfIslandsModule,
  "top-k-frequent-elements": topKFrequentModule,
  "peak-index-in-mountain-array": peakIndexMountainModule,
  "search-insert-position": searchInsertPositionModule,
  "search-rotated-sorted-array": searchRotatedModule,
  "longest-substring-without-repeating-characters": longestSubstringModule,
  "linked-list-cycle": linkedListCycleModule,
  "merge-two-sorted-lists": mergeTwoListsModule,
  "middle-of-linked-list": middleOfLinkedListModule,
  "remove-nth-node-from-end": removeNthFromEndModule,
  "reverse-linked-list": reverseLinkedListModule,
  "trapping-rain-water": trappingRainWaterModule,
  "two-sum": twoSumSortedModule,
  "valid-palindrome": validPalindromeModule,
  "valid-parentheses": validParenthesesModule,
  "binary-search-classic": binarySearchClassicModule,
  "linear-search-find-target": findTargetModule,
  "bubble-sort-steps": countSwapsModule,
  "insertion-sort-list": insertionSortCardsModule,
  "course-schedule": courseScheduleModule,
  "network-delay-time": networkDelayTimeModule,
  "climbing-stairs": climbingStairsModule,
  "house-robber": houseRobberModule,
  "coin-change": coinChangeModule,
  "longest-increasing-subsequence": longestIncreasingSubsequenceModule,
  "number-of-connected-components": connectedComponentsModule,
  "move-zeroes": moveZeroesModule,
  "remove-duplicates-from-sorted-array": removeDuplicatesModule,
  "sort-colors": sortColorsModule,
  "three-sum": threeSumModule,
  "min-stack": minStackModule,
  "evaluate-reverse-polish-notation": evalRpnModule,
  "daily-temperatures": dailyTemperaturesModule,
  "implement-queue-using-stacks": queueUsingStacksModule,
  "two-sum-hash-map": twoSumHashMapModule,
  "group-anagrams": groupAnagramsModule,
  "binary-tree-level-order": binaryTreeLevelOrderModule,
  "maximum-depth-of-binary-tree": maximumDepthModule,
  "invert-binary-tree": invertBinaryTreeModule,
  "lowest-common-ancestor-bst": lowestCommonAncestorBstModule,
  "validate-binary-search-tree": validateBstModule,
  "diameter-of-binary-tree": diameterOfBinaryTreeModule,
  "binary-tree-right-side-view": rightSideViewModule,
  "unique-paths": uniquePathsModule,
  "longest-common-subsequence": longestCommonSubsequenceModule,
  "edit-distance": editDistanceModule,
  "selection-sort-k-passes": afterPassesModule,
  "count-smaller-numbers": smallerNumbersModule,
  "build-min-heap": buildMinHeapModule,
};

export function getModule(slug: string): AlgorithmModule | undefined {
  return modules[slug];
}

/**
 * The module for either kind of slug, algorithm or question.
 *
 * Safe as a single lookup because the two namespaces are disjoint — no algorithm
 * slug is also a problem slug, which `registry.test.ts` asserts rather than
 * assumes. This is what the player store loads through, so `load("koko-eating-bananas")`
 * works without every call site having to know which kind of slug it holds.
 */
export function resolveModule(slug: string): AlgorithmModule | undefined {
  return modules[slug] ?? problemModules[slug];
}

export function hasModule(slug: string): boolean {
  return Object.prototype.hasOwnProperty.call(modules, slug);
}

/** The module for a specific question, or undefined when it has none. */
export function getModuleForProblem(problemSlug: string): AlgorithmModule | undefined {
  return problemModules[problemSlug];
}

export function hasModuleForProblem(problemSlug: string): boolean {
  return Object.prototype.hasOwnProperty.call(problemModules, problemSlug);
}

export function listModules(): AlgorithmModule[] {
  return Object.values(modules);
}

export function listProblemModules(): AlgorithmModule[] {
  return Object.values(problemModules);
}

/**
 * Every runnable module, algorithm-keyed and problem-keyed alike. Structural
 * checks — codeMap widths, codeLine bounds, counter stability — must sweep this
 * rather than `listModules()`, so a problem module cannot skip them.
 */
export function listAllModules(): AlgorithmModule[] {
  return [...Object.values(modules), ...Object.values(problemModules)];
}
