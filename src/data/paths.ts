import type { Path } from './types';

export const paths: Path[] = [
  {
    slug: 'interview-sprint',
    title: 'Interview Sprint',
    subtitle: 'A focused 6-week track covering the algorithms most commonly asked in technical interviews.',
    weeks: 6,
    audience: 'Engineers with 2-6 weeks until an interview who need high-yield coverage fast.',
    outcomes: [
      'Solve array and string problems with two-pointer and sliding-window fluency',
      'Traverse and manipulate trees and graphs confidently under time pressure',
      'Recognize when to reach for hashing, heaps, or binary search',
      'Explain time/space tradeoffs out loud while coding',
    ],
    modules: [
      {
        title: 'Week 1-2: Array & String Foundations',
        itemSlugs: ['two-pointers', 'sliding-window', 'binary-search', 'linear-search'],
      },
      {
        title: 'Week 3: Sorting Toolbox',
        itemSlugs: ['merge-sort', 'quicksort', 'heap-sort', 'counting-sort'],
      },
      {
        title: 'Week 4: Linked Lists, Stacks & Queues',
        itemSlugs: ['linked-list-reversal', 'stack-basics', 'queue-basics'],
      },
      {
        title: 'Week 5: Trees & Heaps',
        itemSlugs: ['bst-insert', 'bst-traversals', 'level-order', 'heap-insert'],
      },
      {
        title: 'Week 6: Graphs & Hashing Under Pressure',
        itemSlugs: ['hash-table-chaining', 'bfs', 'dfs', 'union-find'],
      },
    ],
  },
  {
    slug: 'cs-fundamentals',
    title: 'CS Fundamentals',
    subtitle: 'A comprehensive 12-week journey through the core data structures and algorithms taught in a CS curriculum.',
    weeks: 12,
    audience: 'Self-taught developers or students who want a rigorous, ground-up foundation.',
    outcomes: [
      'Understand the trade-offs between fundamental data structures',
      'Implement sorting and searching algorithms from scratch',
      'Reason about graph algorithms and their complexity',
      'Build intuition for when each algorithm applies',
    ],
    modules: [
      {
        title: 'Module 1: Searching Basics',
        itemSlugs: ['linear-search', 'binary-search'],
      },
      {
        title: 'Module 2: Elementary Sorting',
        itemSlugs: ['bubble-sort', 'insertion-sort', 'selection-sort'],
      },
      {
        title: 'Module 3: Divide & Conquer Sorting',
        itemSlugs: ['merge-sort', 'quicksort'],
      },
      {
        title: 'Module 4: Linear Data Structures',
        itemSlugs: ['stack-basics', 'queue-basics', 'linked-list-reversal'],
      },
      {
        title: 'Module 5: Array Techniques',
        itemSlugs: ['two-pointers', 'sliding-window'],
      },
      {
        title: 'Module 6: Trees',
        itemSlugs: ['bst-insert', 'bst-traversals', 'level-order'],
      },
      {
        title: 'Module 7: Heaps & Priority Queues',
        itemSlugs: ['heap-insert', 'heap-sort'],
      },
      {
        title: 'Module 8: Hashing',
        itemSlugs: ['hash-table-chaining', 'counting-sort'],
      },
      {
        title: 'Module 9: Graph Traversal',
        itemSlugs: ['bfs', 'dfs'],
      },
      {
        title: 'Module 10: Weighted Graphs',
        itemSlugs: ['dijkstra', 'topological-sort'],
      },
      {
        title: 'Module 11: Disjoint Sets',
        itemSlugs: ['union-find'],
      },
      {
        title: 'Module 12: Capstone Review',
        itemSlugs: ['quicksort', 'bfs', 'dijkstra', 'union-find'],
      },
    ],
  },
  {
    slug: 'graphs-deep-dive',
    title: 'Graphs Deep Dive',
    subtitle: 'A 4-week intensive on graph representations, traversal, and shortest-path algorithms.',
    weeks: 4,
    audience: 'Learners who have basic DS/A knowledge and want to master graph algorithms specifically.',
    outcomes: [
      'Model problems using adjacency lists and choose the right traversal',
      'Implement BFS and DFS iteratively and recursively',
      "Compute shortest paths with Dijkstra's algorithm",
      'Detect cycles and order dependencies with topological sort and union-find',
    ],
    modules: [
      {
        title: 'Week 1: Graph Representations & BFS',
        itemSlugs: ['queue-basics', 'bfs'],
      },
      {
        title: 'Week 2: Depth-First Search',
        itemSlugs: ['stack-basics', 'dfs'],
      },
      {
        title: 'Week 3: Shortest Paths',
        itemSlugs: ['heap-insert', 'dijkstra'],
      },
      {
        title: 'Week 4: Ordering & Connectivity',
        itemSlugs: ['topological-sort', 'union-find'],
      },
    ],
  },
  {
    slug: 'dp-from-zero',
    title: 'DP from Zero',
    subtitle: 'A 5-week ramp from recursion basics to comfortable dynamic-programming problem solving.',
    weeks: 5,
    audience: 'Learners who understand recursion but freeze up when a problem calls for DP.',
    outcomes: [
      'Recognize overlapping subproblems and optimal substructure',
      'Translate recursive solutions into memoized and tabulated forms',
      'Build the array and hashing intuition that underlies most DP transitions',
      'Practice on classic 1D and 2D DP problem shapes',
    ],
    modules: [
      {
        title: 'Week 1: Recursion Refresher',
        itemSlugs: ['bst-traversals', 'linked-list-reversal'],
      },
      {
        title: 'Week 2: Thinking in Subproblems',
        itemSlugs: ['merge-sort', 'binary-search'],
      },
      {
        title: 'Week 3: Tracking State with Arrays',
        itemSlugs: ['sliding-window', 'two-pointers'],
      },
      {
        title: 'Week 4: Memoization via Hashing',
        itemSlugs: ['hash-table-chaining'],
      },
      {
        title: 'Week 5: Graph-Shaped DP',
        itemSlugs: ['topological-sort', 'dijkstra'],
      },
    ],
  },
];

export function getPath(slug: string): Path | undefined {
  return paths.find((p) => p.slug === slug);
}
