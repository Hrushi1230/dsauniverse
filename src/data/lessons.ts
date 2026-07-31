import type { Lesson } from './types';

export const lessons: Lesson[] = [
  {
    slug: 'binary-search',
    algorithmSlug: 'binary-search',
    title: 'Mastering Binary Search',
    estMinutes: 15,
    xp: 100,
    sections: [
      {
        id: 'intro',
        heading: 'Why Binary Search?',
        markdown:
          'Imagine looking up a word in a physical dictionary. You would not start from page one and read every word — you would flip to the middle, decide whether your word comes before or after, and repeat. Binary search formalizes this intuition for sorted arrays, cutting the search space in half at every step.',
      },
      {
        id: 'invariant',
        heading: 'The Core Invariant',
        markdown:
          'Binary search maintains two pointers, `low` and `high`, that bound the region where the target could still be. At each step we compute `mid = low + Math.floor((high - low) / 2)` (avoiding overflow) and compare `arr[mid]` to the target. If it matches, we are done. If the target is smaller, we discard the right half by setting `high = mid - 1`; otherwise we discard the left half with `low = mid + 1`.',
        visualStep: 1,
      },
      {
        id: 'complexity',
        heading: 'Why O(log n)?',
        markdown:
          'Each comparison eliminates half of the remaining elements. Starting with n elements, after k halvings we have n / 2^k elements left. The search ends when this reaches 1, so k = log2(n). This logarithmic growth is why binary search scales beautifully — searching a billion sorted items takes at most about 30 comparisons.',
        visualStep: 2,
      },
      {
        id: 'variants',
        heading: 'Common Variants',
        markdown:
          'Beyond exact-match search, binary search underlies "lower bound" (first index where value >= target) and "upper bound" (first index where value > target) searches, which are essential for range queries. It also generalizes to "search on the answer" problems, where you binary search over a monotonic predicate rather than an array index.',
      },
      {
        id: 'pitfalls',
        heading: 'Pitfalls to Avoid',
        markdown:
          'The classic bug is computing `mid = (low + high) / 2`, which can overflow in languages with fixed-size integers — prefer `low + (high - low) / 2`. Another common mistake is an incorrect loop condition (`low < high` vs `low <= high`), which can cause infinite loops or missed elements. Always trace through a 1-element and 2-element array by hand to validate your bounds.',
      },
    ],
    quiz: [
      {
        id: 'q1',
        kind: 'mcq',
        prompt: 'What is the time complexity of binary search on a sorted array of n elements?',
        options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
        answerIndex: 1,
        explanation: 'Binary search halves the search space each iteration, giving O(log n) time.',
      },
      {
        id: 'q2',
        kind: 'true-false',
        prompt: 'Binary search can be applied directly to an unsorted array.',
        options: ['True', 'False'],
        answerIndex: 1,
        explanation: 'The array must be sorted for binary search comparisons to correctly narrow the search space.',
      },
      {
        id: 'q3',
        kind: 'predict-step',
        prompt: 'Given sorted array [2, 4, 6, 8, 10, 12] searching for 10, what is `mid` on the first iteration (0-indexed, low=0, high=5)?',
        options: ['Index 2 (value 6)', 'Index 3 (value 8)', 'Index 5 (value 12)', 'Index 0 (value 2)'],
        answerIndex: 0,
        explanation: 'mid = 0 + floor((5-0)/2) = 2, which holds value 6.',
      },
      {
        id: 'q4',
        kind: 'mcq',
        prompt: 'Why is `low + Math.floor((high - low) / 2)` preferred over `Math.floor((low + high) / 2)`?',
        options: [
          'It is faster to compute',
          'It avoids potential integer overflow for large indices',
          'It changes the algorithm complexity',
          'It works on unsorted arrays',
        ],
        answerIndex: 1,
        explanation: 'Adding low and high directly can overflow in fixed-width integer languages; the alternative avoids this.',
      },
    ],
  },
  {
    slug: 'bfs',
    algorithmSlug: 'bfs',
    title: 'Breadth-First Search Explained',
    estMinutes: 20,
    xp: 130,
    sections: [
      {
        id: 'intro',
        heading: 'Exploring Layer by Layer',
        markdown:
          'BFS explores a graph outward from a starting node, visiting all direct neighbors before moving to neighbors-of-neighbors. This layered exploration guarantees that when BFS first reaches a node, it has found the shortest path to it in terms of number of edges (for unweighted graphs).',
      },
      {
        id: 'mechanics',
        heading: 'The Queue-Driven Mechanism',
        markdown:
          'BFS uses a queue to track nodes to visit next. We start by enqueueing the source and marking it visited. Then we repeatedly dequeue a node, process it, and enqueue any unvisited neighbors, marking them visited immediately upon enqueueing (not upon dequeueing) to avoid duplicate enqueues.',
        visualStep: 1,
      },
      {
        id: 'shortest-path',
        heading: 'Why BFS Finds Shortest Paths',
        markdown:
          'Because BFS visits nodes in increasing order of distance from the source, the first time a node is discovered, it is via a shortest path. Tracking a `parent` map as you visit nodes lets you reconstruct the actual path after the search completes.',
        visualStep: 2,
      },
      {
        id: 'complexity',
        heading: 'Time and Space Complexity',
        markdown:
          'BFS visits every vertex once and examines every edge once (or twice for undirected graphs), giving O(V + E) time. Space is O(V) for the visited set and queue, which can hold up to an entire graph layer at once.',
      },
      {
        id: 'applications',
        heading: 'Real-World Applications',
        markdown:
          'BFS powers shortest-route features in unweighted networks, level-order tree printing, finding connected components, and "degrees of separation" features in social networks. It is also the foundation for more advanced algorithms like 0-1 BFS and multi-source BFS.',
      },
    ],
    quiz: [
      {
        id: 'q1',
        kind: 'mcq',
        prompt: 'Which data structure is central to a standard BFS implementation?',
        options: ['Stack', 'Queue', 'Priority queue', 'Hash set only'],
        answerIndex: 1,
        explanation: 'BFS processes nodes in FIFO order using a queue to explore level by level.',
      },
      {
        id: 'q2',
        kind: 'true-false',
        prompt: 'BFS guarantees the shortest path in terms of edge count for unweighted graphs.',
        options: ['True', 'False'],
        answerIndex: 0,
        explanation: 'Because BFS explores nodes in order of distance, the first discovery of a node is via the shortest path.',
      },
      {
        id: 'q3',
        kind: 'mcq',
        prompt: 'What is the time complexity of BFS on a graph with V vertices and E edges?',
        options: ['O(V^2)', 'O(V + E)', 'O(E log V)', 'O(V log V)'],
        answerIndex: 1,
        explanation: 'BFS visits each vertex once and each edge at most twice, giving O(V + E).',
      },
      {
        id: 'q4',
        kind: 'order-steps',
        prompt: 'Order these BFS steps correctly: (A) Dequeue a node, (B) Enqueue source and mark visited, (C) Enqueue unvisited neighbors and mark them visited, (D) Repeat until queue is empty.',
        options: ['B, A, C, D', 'A, B, C, D', 'B, C, A, D', 'C, B, A, D'],
        answerIndex: 0,
        explanation: 'BFS starts by enqueueing the source, then repeatedly dequeues and processes nodes, enqueueing neighbors.',
      },
    ],
  },
  {
    slug: 'dfs',
    algorithmSlug: 'dfs',
    title: 'Depth-First Search Explained',
    estMinutes: 20,
    xp: 130,
    sections: [
      {
        id: 'intro',
        heading: 'Going Deep First',
        markdown:
          'DFS explores a graph by diving as deep as possible along one path before backtracking to explore other branches. It mirrors how you might explore a maze: keep going forward, and only turn back when you hit a dead end.',
      },
      {
        id: 'implementation',
        heading: 'Recursive and Iterative Forms',
        markdown:
          'DFS can be implemented recursively, where the call stack naturally tracks the path, or iteratively using an explicit stack. In both forms, we mark nodes visited as we enter them and recurse or push their unvisited neighbors.',
        visualStep: 1,
      },
      {
        id: 'use-cases',
        heading: 'Cycle Detection and Connectivity',
        markdown:
          'DFS is the backbone of cycle detection (if we reach an already-visited node in the current recursion path, there is a cycle), connected component labeling, and computing entry/exit times used in algorithms like Tarjan\'s for strongly connected components.',
        visualStep: 2,
      },
      {
        id: 'topo-sort',
        heading: 'DFS and Topological Sorting',
        markdown:
          'For directed acyclic graphs, running DFS and recording nodes in post-order (when we finish exploring all descendants) and then reversing that order produces a valid topological sort — an ordering respecting all dependency edges.',
      },
      {
        id: 'complexity',
        heading: 'Complexity and Pitfalls',
        markdown:
          'DFS runs in O(V + E) time and O(V) space for the visited set and recursion/explicit stack. A common pitfall is stack overflow on very deep or large graphs when using naive recursion; an iterative approach with an explicit stack avoids this.',
      },
    ],
    quiz: [
      {
        id: 'q1',
        kind: 'mcq',
        prompt: 'DFS most naturally uses which mechanism to track nodes to explore?',
        options: ['A queue', 'A stack (explicit or via recursion)', 'A priority queue', 'A hash map only'],
        answerIndex: 1,
        explanation: 'DFS follows a path as deep as possible, which matches LIFO order provided by a stack or recursion call stack.',
      },
      {
        id: 'q2',
        kind: 'true-false',
        prompt: 'DFS can be used to detect cycles in a directed graph.',
        options: ['True', 'False'],
        answerIndex: 0,
        explanation: 'Detecting a back edge to a node currently in the recursion stack indicates a cycle.',
      },
      {
        id: 'q3',
        kind: 'mcq',
        prompt: 'What is a common risk when implementing DFS recursively on very large graphs?',
        options: ['Incorrect results', 'Stack overflow due to deep recursion', 'Slower than BFS always', 'It cannot detect connectivity'],
        answerIndex: 1,
        explanation: 'Deep recursive calls can exceed the call stack limit; an iterative version with an explicit stack avoids this.',
      },
      {
        id: 'q4',
        kind: 'mcq',
        prompt: 'How is topological sort derived from DFS?',
        options: [
          'Sort nodes alphabetically after DFS',
          'Reverse the post-order finish sequence of DFS',
          'Use the pre-order sequence directly',
          'DFS cannot produce a topological sort',
        ],
        answerIndex: 1,
        explanation: 'Recording finish times and reversing them yields a valid topological order for a DAG.',
      },
    ],
  },
  {
    slug: 'quicksort',
    algorithmSlug: 'quicksort',
    title: 'Understanding Quicksort',
    estMinutes: 22,
    xp: 140,
    sections: [
      {
        id: 'intro',
        heading: 'Divide by Partitioning',
        markdown:
          'Quicksort picks a pivot element and partitions the array so all elements less than the pivot land on its left and all greater land on its right. It then recursively sorts each partition, eventually producing a fully sorted array without needing extra merge steps.',
      },
      {
        id: 'partition-scheme',
        heading: 'The Lomuto Partition Scheme',
        markdown:
          'A common approach: choose the last element as pivot, maintain an index `i` marking the boundary of elements known to be less than the pivot, iterate through the array swapping elements less than the pivot into position, and finally swap the pivot into its correct sorted spot.',
        visualStep: 1,
      },
      {
        id: 'pivot-choice',
        heading: 'Why Pivot Choice Matters',
        markdown:
          'If the pivot consistently splits the array unevenly (e.g., always picking the smallest or largest element on already-sorted input), quicksort degrades to O(n^2). Techniques like choosing a random pivot, median-of-three, or Introsort (switching to heap sort on bad recursion depth) mitigate this.',
        visualStep: 2,
      },
      {
        id: 'complexity',
        heading: 'Average vs Worst Case',
        markdown:
          'On average, a random pivot splits the array roughly in half, giving the recurrence T(n) = 2T(n/2) + O(n), which resolves to O(n log n). In the worst case, an unbalanced split every time gives T(n) = T(n-1) + O(n), which is O(n^2).',
      },
      {
        id: 'in-place',
        heading: 'In-Place Efficiency',
        markdown:
          'Unlike merge sort, quicksort partitions in place, requiring only O(log n) extra space for the recursion stack (on average), making it a popular choice for general-purpose sorting where memory is a concern.',
      },
    ],
    quiz: [
      {
        id: 'q1',
        kind: 'mcq',
        prompt: "What is quicksort's average-case time complexity?",
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'],
        answerIndex: 1,
        explanation: 'A balanced partition on average leads to the O(n log n) recurrence.',
      },
      {
        id: 'q2',
        kind: 'mcq',
        prompt: "What causes quicksort's worst-case O(n^2) behavior?",
        options: [
          'Using recursion instead of iteration',
          'Consistently unbalanced pivot splits',
          'Sorting already-random data',
          'Using too much memory',
        ],
        answerIndex: 1,
        explanation: 'If the pivot always creates a highly unbalanced split, the recursion depth becomes O(n) with O(n) work each level.',
      },
      {
        id: 'q3',
        kind: 'true-false',
        prompt: 'Quicksort is generally considered a stable sort by default.',
        options: ['True', 'False'],
        answerIndex: 1,
        explanation: 'Standard in-place quicksort implementations do not preserve the relative order of equal elements.',
      },
      {
        id: 'q4',
        kind: 'predict-step',
        prompt: 'Using Lomuto partition with last element as pivot on [3, 1, 4, 1, 5], what is the pivot value?',
        options: ['3', '1', '4', '5'],
        answerIndex: 3,
        explanation: 'The last element of the array, 5, is chosen as the pivot in this scheme.',
      },
    ],
  },
  {
    slug: 'merge-sort',
    algorithmSlug: 'merge-sort',
    title: 'Understanding Merge Sort',
    estMinutes: 20,
    xp: 130,
    sections: [
      {
        id: 'intro',
        heading: 'Divide, Conquer, Merge',
        markdown:
          'Merge sort follows the classic divide-and-conquer pattern: split the array into two halves, recursively sort each half, then merge the two sorted halves into a single sorted array. The merging step is where the real work happens.',
      },
      {
        id: 'merge-step',
        heading: 'The Merge Operation',
        markdown:
          'To merge two sorted arrays, use two pointers, one for each array, comparing the elements they point to and appending the smaller one to the result, advancing that pointer. Once one array is exhausted, append the remainder of the other.',
        visualStep: 1,
      },
      {
        id: 'recurrence',
        heading: 'Analyzing the Recurrence',
        markdown:
          'Merge sort splits the array in half (T(n/2) twice) and does O(n) work to merge, giving the recurrence T(n) = 2T(n/2) + O(n). By the Master Theorem, this resolves to O(n log n) in all cases — best, average, and worst.',
        visualStep: 2,
      },
      {
        id: 'stability',
        heading: 'Stability and Predictability',
        markdown:
          'Merge sort is stable (equal elements retain their relative order) as long as the merge step picks from the left array on ties. This predictability and guaranteed O(n log n) performance make it ideal when consistent behavior matters more than raw speed.',
      },
      {
        id: 'tradeoffs',
        heading: 'Space Tradeoff',
        markdown:
          'Unlike quicksort, merge sort requires O(n) auxiliary space for the temporary arrays used during merging. This makes it less memory-efficient but its guaranteed worst-case performance makes it valuable for large-scale, external, or linked-list sorting.',
      },
    ],
    quiz: [
      {
        id: 'q1',
        kind: 'mcq',
        prompt: 'What is the time complexity of merge sort in the worst case?',
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'],
        answerIndex: 1,
        explanation: 'Merge sort guarantees O(n log n) in all cases due to its balanced divide-and-conquer structure.',
      },
      {
        id: 'q2',
        kind: 'mcq',
        prompt: 'How much extra space does standard merge sort typically require?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n^2)'],
        answerIndex: 2,
        explanation: 'Merge sort needs auxiliary arrays proportional to the input size for the merge step.',
      },
      {
        id: 'q3',
        kind: 'true-false',
        prompt: 'Merge sort is a stable sorting algorithm.',
        options: ['True', 'False'],
        answerIndex: 0,
        explanation: 'When implemented to prefer the left array on ties, merge sort preserves relative order of equal elements.',
      },
      {
        id: 'q4',
        kind: 'order-steps',
        prompt: 'Order the steps of merge sort: (A) Merge sorted halves, (B) Recursively sort each half, (C) Split array into two halves.',
        options: ['C, B, A', 'A, B, C', 'B, C, A', 'C, A, B'],
        answerIndex: 0,
        explanation: 'Merge sort first splits, then recursively sorts each half, then merges the sorted results.',
      },
    ],
  },
  {
    slug: 'dijkstra',
    algorithmSlug: 'dijkstra',
    title: "Dijkstra's Shortest Path Algorithm",
    estMinutes: 25,
    xp: 160,
    sections: [
      {
        id: 'intro',
        heading: 'Finding Cheapest Paths',
        markdown:
          "Dijkstra's algorithm finds the shortest (lowest total weight) path from a source node to every other node in a graph with non-negative edge weights, generalizing BFS to weighted graphs.",
      },
      {
        id: 'mechanics',
        heading: 'Greedy Relaxation with a Priority Queue',
        markdown:
          'The algorithm maintains a distance estimate for every node, initialized to infinity except the source (0). It repeatedly extracts the unvisited node with the smallest known distance from a priority queue, and "relaxes" each outgoing edge: if going through this node offers a shorter path to a neighbor, update that neighbor\'s distance.',
        visualStep: 1,
      },
      {
        id: 'why-nonneg',
        heading: 'Why Non-Negative Weights Matter',
        markdown:
          "Dijkstra's greedy choice assumes that once a node is popped with its minimal distance, that distance can never be improved later. Negative edge weights break this assumption, since a longer path taken later could still result in a smaller total via a negative edge — for such graphs, use Bellman-Ford instead.",
        visualStep: 2,
      },
      {
        id: 'complexity',
        heading: 'Complexity with a Binary Heap',
        markdown:
          'Using a binary heap as the priority queue, each extraction is O(log V) and each edge relaxation may trigger a heap update, giving overall O((V + E) log V) time. Space is O(V) for the distance array and heap.',
      },
      {
        id: 'applications',
        heading: 'Applications',
        markdown:
          "Dijkstra's algorithm underlies GPS navigation systems, network routing protocols like OSPF, and flight-connection optimizers — anywhere you need the cheapest route through a weighted network with non-negative costs.",
      },
    ],
    quiz: [
      {
        id: 'q1',
        kind: 'mcq',
        prompt: "Dijkstra's algorithm requires which property of edge weights?",
        options: ['All weights must be equal', 'Weights must be non-negative', 'Weights must be integers', 'No requirement on weights'],
        answerIndex: 1,
        explanation: "Dijkstra's greedy approach fails to produce correct results with negative edge weights.",
      },
      {
        id: 'q2',
        kind: 'mcq',
        prompt: "What data structure is typically used to efficiently implement Dijkstra's algorithm?",
        options: ['A simple array', 'A min-priority queue (binary heap)', 'A stack', 'A hash set only'],
        answerIndex: 1,
        explanation: 'A min-heap allows efficiently extracting the node with the smallest tentative distance.',
      },
      {
        id: 'q3',
        kind: 'mcq',
        prompt: "What is the time complexity of Dijkstra's algorithm using a binary heap?",
        options: ['O(V + E)', 'O((V + E) log V)', 'O(V^2)', 'O(V^3)'],
        answerIndex: 1,
        explanation: 'Each of the O(V + E) heap operations costs O(log V), giving O((V + E) log V) overall.',
      },
      {
        id: 'q4',
        kind: 'true-false',
        prompt: 'Dijkstra\'s algorithm is a special case that generalizes BFS to weighted graphs.',
        options: ['True', 'False'],
        answerIndex: 0,
        explanation: 'When all edge weights are equal, Dijkstra reduces to essentially the same behavior as BFS.',
      },
    ],
  },
];
