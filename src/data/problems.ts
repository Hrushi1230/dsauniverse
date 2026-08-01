import type { Problem } from './types';

export const problems: Problem[] = [
  {
    slug: 'two-sum',
    algorithmSlug: 'two-pointers',
    title: 'Two Sum II',
    difficulty: 'medium',
    statementMarkdown:
      'Given a 1-indexed array of integers `numbers` that is sorted in non-decreasing order, find two numbers such that they add up to a specific target number.\n\nReturn the indices of the two numbers, `index1` and `index2`, where `1 ≤ index1 < index2 ≤ numbers.length`.\n\nThe tests are generated such that there is exactly one solution. You may not use the same element twice.',
    constraints: [
      '2 <= numbers.length <= 3 * 10^4',
      '-1000 <= numbers[i] <= 1000',
      'numbers is sorted in non-decreasing order',
      '-1000 <= target <= 1000',
      'The tests are generated such that there is exactly one solution.',
    ],
    examples: [
      {
        input: 'numbers = [2,7,11,15], target = 9',
        output: '[1,2]',
        explanation: 'numbers[1] + numbers[2] = 2 + 7 = 9',
      },
      { input: 'numbers = [2,3,4], target = 6', output: '[1,3]' },
    ],
    starterCode: {
      js: 'function twoSum(numbers, target) {\n  // your code here\n}',
      ts: 'function twoSum(numbers: number[], target: number): number[] {\n  // your code here\n  return [];\n}',
      py: 'from typing import List\n\nclass Solution:\n    def twoSum(self, numbers: List[int], target: int) -> List[int]:\n        # your code here\n        pass',
    },
    tests: [
      { id: 't1', input: [[2, 7, 11, 15], 9], expected: [1, 2], hidden: false },
      { id: 't2', input: [[2, 3, 4], 6], expected: [1, 3], hidden: false },
      { id: 't3', input: [[-1, 0], -1], expected: [1, 2], hidden: false },
      { id: 't4', input: [[1, 2, 3, 4, 4, 9, 56, 90], 8], expected: [4, 5], hidden: true },
    ],
    hints: [
      'The array is sorted — start one pointer at the first element and one at the last.',
      'If the pair sums above the target, move the right pointer left; if below, move the left pointer right.',
      'Return 1-indexed positions, so add 1 to both pointer indices.',
    ],
    xp: 80,
  },

  {
    slug: 'binary-search-classic',
    algorithmSlug: 'binary-search',
    title: 'Classic Binary Search',
    difficulty: 'easy',
    statementMarkdown:
      'Given a sorted array of distinct integers `nums` and a target value `target`, return the index of `target` in `nums`, or -1 if it is not present. You must write an algorithm with O(log n) runtime complexity.',
    constraints: ['1 <= nums.length <= 10^4', '-10^4 <= nums[i], target <= 10^4', 'nums is sorted in ascending order'],
    examples: [
      { input: 'nums = [-1,0,3,5,9,12], target = 9', output: '4', explanation: '9 exists in nums and its index is 4.' },
      { input: 'nums = [-1,0,3,5,9,12], target = 2', output: '-1', explanation: '2 does not exist in nums so return -1.' },
    ],
    starterCode: {
      js: 'function search(nums, target) {\n  // your code here\n}',
      ts: 'function search(nums: number[], target: number): number {\n  // your code here\n  return -1;\n}',
      py: 'def search(nums: list[int], target: int) -> int:\n    # your code here\n    pass',
    },
    tests: [
      { id: 't1', input: [[-1, 0, 3, 5, 9, 12], 9], expected: 4, hidden: false },
      { id: 't2', input: [[-1, 0, 3, 5, 9, 12], 2], expected: -1, hidden: false },
      { id: 't3', input: [[5], 5], expected: 0, hidden: true },
      { id: 't4', input: [[], 1], expected: -1, hidden: true },
    ],
    hints: ['Maintain low and high pointers.', 'Compare nums[mid] to target and shrink the search range accordingly.'],
    xp: 100,
  },
  {
    slug: 'first-bad-version',
    algorithmSlug: 'binary-search',
    title: 'Find First True in Sorted Boolean Function',
    difficulty: 'easy',
    statementMarkdown:
      'You are given `n` versions `[1, 2, ..., n]` and an `isBad(version)` predicate that is false then becomes true and stays true. Find the first bad version using the fewest calls to `isBad`.',
    constraints: ['1 <= n <= 2^31 - 1'],
    examples: [{ input: 'n = 5, firstBad = 4', output: '4' }],
    starterCode: {
      js: 'function firstBadVersion(n, isBad) {\n  // your code here\n}',
      ts: 'function firstBadVersion(n: number, isBad: (v: number) => boolean): number {\n  // your code here\n  return 1;\n}',
      py: 'def first_bad_version(n: int, is_bad) -> int:\n    # your code here\n    pass',
    },
    tests: [
      { id: 't1', input: [5, 4], expected: 4, hidden: false },
      { id: 't2', input: [1, 1], expected: 1, hidden: true },
    ],
    hints: ['Binary search on the predicate, not on values.', 'Narrow the range using isBad(mid) to decide direction.'],
    xp: 100,
  },
  {
    slug: 'merge-sorted-arrays',
    algorithmSlug: 'merge-sort',
    title: 'Merge Two Sorted Arrays',
    difficulty: 'easy',
    statementMarkdown: 'Merge two sorted integer arrays `a` and `b` into a single sorted array and return it.',
    constraints: ['0 <= a.length, b.length <= 10^4'],
    examples: [{ input: 'a = [1,3,5], b = [2,4,6]', output: '[1,2,3,4,5,6]' }],
    starterCode: {
      js: 'function mergeSorted(a, b) {\n  // your code here\n}',
      ts: 'function mergeSorted(a: number[], b: number[]): number[] {\n  // your code here\n  return [];\n}',
      py: 'def merge_sorted(a: list[int], b: list[int]) -> list[int]:\n    # your code here\n    pass',
    },
    tests: [
      { id: 't1', input: [[1, 3, 5], [2, 4, 6]], expected: [1, 2, 3, 4, 5, 6], hidden: false },
      { id: 't2', input: [[], [1]], expected: [1], hidden: true },
    ],
    hints: ['Use two pointers, one per array.', 'Append remaining elements once one array is exhausted.'],
    xp: 110,
  },
  {
    slug: 'kth-largest-element',
    algorithmSlug: 'quicksort',
    title: 'Kth Largest Element in an Array',
    difficulty: 'medium',
    statementMarkdown: 'Given an integer array `nums` and an integer `k`, return the kth largest element (not the kth distinct element).',
    constraints: ['1 <= k <= nums.length <= 10^4'],
    examples: [{ input: 'nums = [3,2,1,5,6,4], k = 2', output: '5' }],
    starterCode: {
      js: 'function findKthLargest(nums, k) {\n  // your code here\n}',
      ts: 'function findKthLargest(nums: number[], k: number): number {\n  // your code here\n  return 0;\n}',
      py: 'def find_kth_largest(nums: list[int], k: int) -> int:\n    # your code here\n    pass',
    },
    tests: [
      { id: 't1', input: [[3, 2, 1, 5, 6, 4], 2], expected: 5, hidden: false },
      { id: 't2', input: [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4], expected: 4, hidden: true },
    ],
    hints: ['Use quickselect, a variant of quicksort partitioning.', 'You do not need to fully sort the array.'],
    xp: 150,
  },
  {
    slug: 'reverse-linked-list',
    algorithmSlug: 'linked-list-reversal',
    title: 'Reverse a Singly Linked List',
    difficulty: 'easy',
    statementMarkdown: 'Given the head of a singly linked list represented as an array, return the array representing the reversed list.',
    constraints: ['0 <= list.length <= 5000'],
    examples: [{ input: 'list = [1,2,3,4,5]', output: '[5,4,3,2,1]' }],
    starterCode: {
      js: 'function reverseList(list) {\n  // your code here\n}',
      ts: 'function reverseList(list: number[]): number[] {\n  // your code here\n  return [];\n}',
      py: 'def reverse_list(items: list[int]) -> list[int]:\n    # your code here\n    pass',
    },
    tests: [
      { id: 't1', input: [[1, 2, 3, 4, 5]], expected: [5, 4, 3, 2, 1], hidden: false },
      { id: 't2', input: [[]], expected: [], hidden: true },
    ],
    hints: ['Track previous and next pointers as you iterate.', 'The new head is the old tail.'],
    xp: 90,
  },
  {
    slug: 'valid-parentheses',
    algorithmSlug: 'stack-basics',
    title: 'Valid Parentheses',
    difficulty: 'easy',
    statementMarkdown:
      'Given a string `s` containing just the characters `(){}[]`, determine if the input string is valid: every open bracket must be closed by the same type in the correct order.',
    constraints: ['1 <= s.length <= 10^4'],
    examples: [
      { input: 's = "()[]{}"', output: 'true' },
      { input: 's = "(]"', output: 'false' },
    ],
    starterCode: {
      js: 'function isValid(s) {\n  // your code here\n}',
      ts: 'function isValid(s: string): boolean {\n  // your code here\n  return false;\n}',
      py: 'def is_valid(s: str) -> bool:\n    # your code here\n    pass',
    },
    tests: [
      { id: 't1', input: ['()[]{}'], expected: true, hidden: false },
      { id: 't2', input: ['(]'], expected: false, hidden: false },
      { id: 't3', input: ['{[]}'], expected: true, hidden: true },
    ],
    hints: ['Push opening brackets onto a stack.', 'On a closing bracket, check the stack top matches.'],
    xp: 90,
  },
  {
    slug: 'binary-tree-level-order',
    algorithmSlug: 'level-order',
    title: 'Binary Tree Level Order Traversal',
    difficulty: 'medium',
    statementMarkdown:
      'Given the root of a binary tree represented as a nested object `{ val, left, right }` (or null), return the level order traversal of its nodes\' values as an array of arrays.',
    constraints: ['0 <= number of nodes <= 2000'],
    examples: [{ input: 'root = {val:3,left:{val:9},right:{val:20,left:{val:15},right:{val:7}}}', output: '[[3],[9,20],[15,7]]' }],
    starterCode: {
      js: 'function levelOrder(root) {\n  // your code here\n}',
      ts: 'type TreeNode = { val: number; left?: TreeNode | null; right?: TreeNode | null } | null;\nfunction levelOrder(root: TreeNode): number[][] {\n  // your code here\n  return [];\n}',
      py: 'def level_order(root) -> list[list[int]]:\n    # your code here\n    pass',
    },
    tests: [
      { id: 't1', input: [{ val: 3, left: { val: 9 }, right: { val: 20, left: { val: 15 }, right: { val: 7 } } }], expected: [[3], [9, 20], [15, 7]], hidden: false },
      { id: 't2', input: [null], expected: [], hidden: true },
    ],
    hints: ['Use a queue and process one full level at a time.', 'Track the number of nodes at the current level before dequeuing.'],
    xp: 130,
  },
  {
    slug: 'number-of-islands',
    algorithmSlug: 'bfs',
    title: 'Number of Islands',
    difficulty: 'medium',
    statementMarkdown:
      'Given an `m x n` 2D binary grid `grid` which represents a map of "1"s (land) and "0"s (water), return the number of islands. An island is surrounded by water and formed by connecting adjacent lands horizontally or vertically.',
    constraints: ['1 <= m, n <= 300'],
    examples: [{ input: 'grid = [["1","1","0"],["0","1","0"],["0","0","1"]]', output: '2' }],
    starterCode: {
      js: 'function numIslands(grid) {\n  // your code here\n}',
      ts: 'function numIslands(grid: string[][]): number {\n  // your code here\n  return 0;\n}',
      py: 'def num_islands(grid: list[list[str]]) -> int:\n    # your code here\n    pass',
    },
    tests: [
      {
        id: 't1',
        input: [
          [
            ['1', '1', '0'],
            ['0', '1', '0'],
            ['0', '0', '1'],
          ],
        ],
        expected: 2,
        hidden: false,
      },
    ],
    hints: ['Use BFS or DFS to flood-fill and mark visited land cells.', 'Increment a counter each time you start a flood-fill from unvisited land.'],
    xp: 140,
  },
  {
    slug: 'course-schedule',
    algorithmSlug: 'topological-sort',
    title: 'Course Schedule',
    difficulty: 'medium',
    statementMarkdown:
      'There are `numCourses` courses labeled 0 to numCourses-1. Given `prerequisites` where `prerequisites[i] = [a, b]` indicates you must take b before a, return true if you can finish all courses (i.e., no cycle exists).',
    constraints: ['1 <= numCourses <= 2000'],
    examples: [
      { input: 'numCourses = 2, prerequisites = [[1,0]]', output: 'true' },
      { input: 'numCourses = 2, prerequisites = [[1,0],[0,1]]', output: 'false' },
    ],
    starterCode: {
      js: 'function canFinish(numCourses, prerequisites) {\n  // your code here\n}',
      ts: 'function canFinish(numCourses: number, prerequisites: number[][]): boolean {\n  // your code here\n  return false;\n}',
      py: 'def can_finish(num_courses: int, prerequisites: list[list[int]]) -> bool:\n    # your code here\n    pass',
    },
    tests: [
      { id: 't1', input: [2, [[1, 0]]], expected: true, hidden: false },
      { id: 't2', input: [2, [[1, 0], [0, 1]]], expected: false, hidden: false },
    ],
    hints: ['Build an adjacency list and detect cycles via DFS coloring or Kahn\'s algorithm.', 'A cycle means the courses cannot all be completed.'],
    xp: 140,
  },
  {
    slug: 'network-delay-time',
    algorithmSlug: 'dijkstra',
    title: 'Network Delay Time',
    difficulty: 'hard',
    statementMarkdown:
      'You are given a network of `n` nodes labeled 1 to n. `times[i] = [u, v, w]` means a signal travels from u to v with time w. Starting from node `k`, return the time it takes for all nodes to receive the signal, or -1 if impossible.',
    constraints: ['1 <= n <= 100', '1 <= times.length <= 6000'],
    examples: [{ input: 'times = [[2,1,1],[2,3,1],[3,4,1]], n = 4, k = 2', output: '2' }],
    starterCode: {
      js: 'function networkDelayTime(times, n, k) {\n  // your code here\n}',
      ts: 'function networkDelayTime(times: number[][], n: number, k: number): number {\n  // your code here\n  return -1;\n}',
      py: 'def network_delay_time(times: list[list[int]], n: int, k: int) -> int:\n    # your code here\n    pass',
    },
    tests: [
      { id: 't1', input: [[[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2], expected: 2, hidden: false },
      { id: 't2', input: [[[1, 2, 1]], 2, 1], expected: 1, hidden: true },
    ],
    hints: ["Run Dijkstra's algorithm from node k.", 'The answer is the maximum distance among all reachable nodes.'],
    xp: 170,
  },
];
