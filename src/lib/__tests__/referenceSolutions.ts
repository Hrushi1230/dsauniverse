/**
 * One correct answer per question, written the way a student would from the starter
 * code. The grader has to accept every one of them; see `grader-catalog.test.ts`.
 */
export const referenceSolutions: Record<string, string> = {
  "two-sum": `function twoSum(a, t) {
    let l = 0, r = a.length - 1;
    while (a[l] + a[r] !== t) a[l] + a[r] < t ? l++ : r--;
    return [l + 1, r + 1];
  }`,
  "binary-search-classic": `function search(a, t) {
    let l = 0, r = a.length - 1;
    while (l <= r) { const m = (l + r) >> 1; if (a[m] === t) return m; if (a[m] < t) l = m + 1; else r = m - 1; }
    return -1;
  }`,
  "first-bad-version": `function solution(isBadVersion) {
    return function (n) {
      let l = 1, r = n;
      while (l < r) { const m = l + Math.floor((r - l) / 2); if (isBadVersion(m)) r = m; else l = m + 1; }
      return l;
    };
  }`,
  "merge-sorted-arrays": `function merge(a, m, b, n) {
    let i = m - 1, j = n - 1, k = m + n - 1;
    while (j >= 0) a[k--] = i >= 0 && a[i] > b[j] ? a[i--] : b[j--];
  }`,
  "kth-largest-element": `function findKthLargest(a, k) { return a.sort((x, y) => y - x)[k - 1]; }`,
  "reverse-linked-list": `function reverseList(h) {
    let p = null;
    while (h) [h.next, p, h] = [p, h, h.next];
    return p;
  }`,
  "valid-parentheses": `function isValid(s) {
    const close = { ")": "(", "]": "[", "}": "{" }, st = [];
    for (const c of s) if (close[c]) { if (st.pop() !== close[c]) return false; } else st.push(c);
    return st.length === 0;
  }`,
  "binary-tree-level-order": `function levelOrder(root) {
    const out = [];
    const go = (n, d) => { if (!n) return; (out[d] ??= []).push(n.val); go(n.left, d + 1); go(n.right, d + 1); };
    go(root, 0);
    return out;
  }`,
  "number-of-islands": `function numIslands(g) {
    const sink = (r, c) => { if (g[r]?.[c] !== "1") return 0; g[r][c] = "0"; sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1); return 1; };
    let n = 0;
    for (let r = 0; r < g.length; r++) for (let c = 0; c < g[0].length; c++) n += sink(r, c);
    return n;
  }`,
  "course-schedule": `function canFinish(n, pre) {
    const state = Array(n).fill(0);
    const ok = (c) => {
      if (state[c]) return state[c] === 2;
      state[c] = 1;
      for (const [a, b] of pre) if (a === c && !ok(b)) return false;
      state[c] = 2;
      return true;
    };
    for (let c = 0; c < n; c++) if (!ok(c)) return false;
    return true;
  }`,
  "network-delay-time": `function networkDelayTime(times, n, k) {
    const d = Array(n + 1).fill(Infinity); d[k] = 0; d[0] = 0;
    for (let i = 0; i < n; i++) for (const [u, v, w] of times) d[v] = Math.min(d[v], d[u] + w);
    const m = Math.max(...d);
    return m === Infinity ? -1 : m;
  }`,
  "linear-search-find-target": `function findTarget(a, t) { for (let i = 0; i < a.length; i++) if (a[i] === t) return i; return -1; }`,
  "bubble-sort-steps": `function countSwaps(a) {
    let n = 0;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) n++;
    return n;
  }`,
  "insertion-sort-list": `function insertionSort(a) {
    for (let i = 1; i < a.length; i++) { const x = a[i]; let j = i; while (j > 0 && a[j - 1] > x) { a[j] = a[j - 1]; j--; } a[j] = x; }
    return a;
  }`,
  "sort-colors": `function sortColors(a) {
    const n = [0, 0, 0];
    for (const x of a) n[x]++;
    for (let i = 0; i < a.length; i++) a[i] = i < n[0] ? 0 : i < n[0] + n[1] ? 1 : 2;
  }`,
  "search-rotated-sorted-array": `function searchRotated(a, t) {
    let l = 0, r = a.length - 1;
    while (l <= r) {
      const m = (l + r) >> 1;
      if (a[m] === t) return m;
      if (a[l] <= a[m]) { if (a[l] <= t && t < a[m]) r = m - 1; else l = m + 1; }
      else if (a[m] < t && t <= a[r]) l = m + 1; else r = m - 1;
    }
    return -1;
  }`,
  "find-minimum-in-rotated-sorted-array": `function findMin(a) {
    let l = 0, r = a.length - 1;
    while (l < r) { const m = (l + r) >> 1; if (a[m] > a[r]) l = m + 1; else r = m; }
    return a[l];
  }`,
  "peak-index-in-mountain-array": `function peakIndexInMountainArray(a) {
    let l = 0, r = a.length - 1;
    while (l < r) { const m = (l + r) >> 1; if (a[m] < a[m + 1]) l = m + 1; else r = m; }
    return l;
  }`,
  "max-consecutive-ones-iii": `function longestOnes(a, k) {
    let l = 0, best = 0;
    for (let r = 0; r < a.length; r++) { if (!a[r]) k--; while (k < 0) if (!a[l++]) k++; best = Math.max(best, r - l + 1); }
    return best;
  }`,
  "minimum-size-subarray-sum": `function minSubArrayLen(t, a) {
    let l = 0, sum = 0, best = Infinity;
    for (let r = 0; r < a.length; r++) { sum += a[r]; while (sum >= t) { best = Math.min(best, r - l + 1); sum -= a[l++]; } }
    return best === Infinity ? 0 : best;
  }`,
  "longest-substring-without-repeating-characters": `function lengthOfLongestSubstring(s) {
    const at = {}; let l = 0, best = 0;
    for (let r = 0; r < s.length; r++) { l = Math.max(l, (at[s[r]] ?? -1) + 1); at[s[r]] = r; best = Math.max(best, r - l + 1); }
    return best;
  }`,
  "container-with-most-water": `function maxArea(h) {
    let l = 0, r = h.length - 1, best = 0;
    while (l < r) { best = Math.max(best, Math.min(h[l], h[r]) * (r - l)); h[l] < h[r] ? l++ : r--; }
    return best;
  }`,
  "trapping-rain-water": `function trap(h) {
    let sum = 0;
    for (let i = 0; i < h.length; i++) sum += Math.min(Math.max(...h.slice(0, i + 1)), Math.max(...h.slice(i))) - h[i];
    return sum;
  }`,
  "middle-of-linked-list": `function middleNode(h) { let s = h; while (h && h.next) { s = s.next; h = h.next.next; } return s; }`,
  "merge-two-sorted-lists": `function mergeTwoLists(a, b) {
    if (!a || !b) return a || b;
    if (a.val > b.val) [a, b] = [b, a];
    a.next = mergeTwoLists(a.next, b);
    return a;
  }`,
  "linked-list-cycle": `function hasCycle(h) { const seen = new Set(); while (h) { if (seen.has(h)) return true; seen.add(h); h = h.next; } return false; }`,
  "remove-nth-node-from-end": `function removeNthFromEnd(head, n) {
    const all = [new ListNode(0, head)];
    while (all.at(-1).next) all.push(all.at(-1).next);
    const before = all[all.length - n - 1];
    before.next = before.next.next;
    return all[0].next;
  }`,
  "min-stack": `class MinStack {
    constructor() { this.s = []; }
    push(v) { this.s.push([v, Math.min(v, this.s.at(-1)?.[1] ?? v)]); }
    pop() { return this.s.pop(); }
    top() { return this.s.at(-1)[0]; }
    getMin() { return this.s.at(-1)[1]; }
  }`,
  "evaluate-reverse-polish-notation": `function evalRPN(tokens) {
    const s = [];
    for (const t of tokens) {
      if (!["+", "-", "*", "/"].includes(t)) { s.push(Number(t)); continue; }
      const b = s.pop(), a = s.pop();
      s.push(t === "+" ? a + b : t === "-" ? a - b : t === "*" ? a * b : Math.trunc(a / b));
    }
    return s[0];
  }`,
  "daily-temperatures": `var dailyTemperatures = function (t) {
    const out = new Int32Array(t.length), st = [];
    t.forEach((x, i) => { while (st.length && t[st.at(-1)] < x) { const j = st.pop(); out[j] = i - j; } st.push(i); });
    return out;
  }`,
  "implement-queue-using-stacks": `class MyQueue {
    constructor() { this.a = []; this.b = []; }
    push(x) { return this.a.push(x); }
    peek() { if (!this.b.length) while (this.a.length) this.b.push(this.a.pop()); return this.b.at(-1); }
    pop() { this.peek(); return this.b.pop(); }
    empty() { return !this.a.length && !this.b.length; }
  }`,
  "two-sum-hash-map": `function twoSum(a, t) {
    const at = new Map();
    for (let i = 0; i < a.length; i++) { if (at.has(t - a[i])) return [i, at.get(t - a[i])]; at.set(a[i], i); }
  }`,
  "group-anagrams": `function keyOf(w) { return [...w].sort().join(""); }
  function groupAnagrams(words) {
    const m = new Map();
    for (const w of [...words].reverse()) m.set(keyOf(w), [...(m.get(keyOf(w)) ?? []), w]);
    return [...m.values()];
  }`,
  "validate-binary-search-tree": `function isValidBST(root) {
    const v = []; const go = (n) => { if (n) { go(n.left); v.push(n.val); go(n.right); } }; go(root);
    return v.every((x, i) => i === 0 || v[i - 1] < x);
  }`,
  "maximum-depth-of-binary-tree": `const maxDepth = (r) => (r ? 1 + Math.max(maxDepth(r.left), maxDepth(r.right)) : 0);`,
  "invert-binary-tree": `function invertTree(r) { return r && new TreeNode(r.val, invertTree(r.right), invertTree(r.left)); }`,
  "lowest-common-ancestor-bst": `function lowestCommonAncestor(r, p, q) {
    while ((p.val - r.val) * (q.val - r.val) > 0) r = p.val < r.val ? r.left : r.right;
    return r;
  }`,
  "top-k-frequent-elements": `function topKFrequent(a, k) {
    const n = {}; for (const x of a) n[x] = (n[x] ?? 0) + 1;
    return Object.keys(n).map(Number).sort((x, y) => n[y] - n[x]).slice(0, k).reverse();
  }`,
  "clone-graph": `function cloneGraph(node) {
    const made = new Map();
    const copy = (n) => {
      if (!n) return null;
      if (!made.has(n)) { const c = new Node(n.val); made.set(n, c); c.neighbors = [...n.neighbors].reverse().map(copy); }
      return made.get(n);
    };
    return copy(node);
  }`,
  "number-of-connected-components": `function countComponents(n, edges) {
    const p = Array.from({ length: n }, (_, i) => i); const find = (x) => (p[x] === x ? x : find(p[x]));
    for (const [a, b] of edges) { const x = find(a), y = find(b); if (x !== y) { p[x] = y; n--; } }
    return n;
  }`,
  "search-insert-position": `function searchInsert(a, t) { let l = 0, r = a.length; while (l < r) { const m = (l + r) >> 1; if (a[m] < t) l = m + 1; else r = m; } return l; }`,
  "koko-eating-bananas": `function minEatingSpeed(piles, h) {
    let l = 1, r = Math.max(...piles);
    while (l < r) { const m = Math.floor((l + r) / 2); if (piles.reduce((s, p) => s + Math.ceil(p / m), 0) <= h) r = m; else l = m + 1; }
    return l;
  }`,
  "best-time-to-buy-and-sell-stock": `function maxProfit(p) { let low = Infinity, best = 0; for (const x of p) { low = Math.min(low, x); best = Math.max(best, x - low); } return best; }`,
  "valid-palindrome": `function isPalindrome(s) { const t = s.toLowerCase().replace(/[^a-z0-9]/g, ""); return t === [...t].reverse().join(""); }`,
  "move-zeroes": `function moveZeroes(a) { let w = 0; for (const x of [...a]) if (x) a[w++] = x; while (w < a.length) a[w++] = 0; return a; }`,
  "remove-duplicates-from-sorted-array": `function removeDuplicates(a) { let k = 1; for (const x of a) if (x > a[k - 1]) a[k++] = x; return k; }`,
  "three-sum": `function threeSum(a) {
    a.sort((x, y) => x - y); const out = [];
    for (let i = 0; i < a.length; i++) {
      if (i && a[i] === a[i - 1]) continue;
      let l = i + 1, r = a.length - 1;
      while (l < r) {
        const s = a[i] + a[l] + a[r];
        if (s < 0) l++; else if (s > 0) r--;
        else { out.push([a[i], a[l], a[r]]); while (a[l] === a[l + 1]) l++; l++; r--; }
      }
    }
    return out;
  }`,
  "diameter-of-binary-tree": `function diameterOfBinaryTree(a) {
    const kids = a.map(() => []); const q = [0]; let i = 1;
    while (i < a.length) { const p = q.shift(); for (let s = 0; s < 2 && i < a.length; s++, i++) if (a[i] !== null) { kids[p].push(i); q.push(i); } }
    let best = 0;
    const tall = (n) => { const h = kids[n].map(tall).sort((x, y) => y - x); best = Math.max(best, (h[0] ?? 0) + (h[1] ?? 0)); return 1 + (h[0] ?? 0); };
    tall(0);
    return best;
  }`,
  "binary-tree-right-side-view": `function rightSideView(a) {
    let row = a.length ? [a[0]] : [], i = 1; const out = [];
    while (row.length) { out.push(row.at(-1)); const next = a.slice(i, i + 2 * row.length); i += 2 * row.length; row = next.filter((x) => x !== null); }
    return out;
  }`,
  "climbing-stairs": `function climbStairs(n) { let a = 1, b = 1; while (--n) [a, b] = [b, a + b]; return b; }`,
  "house-robber": `function rob(a) { let x = 0, y = 0; for (const v of a) [x, y] = [y, Math.max(y, x + v)]; return y; }`,
  "coin-change": `function coinChange(coins, amount) {
    const d = [0]; for (let i = 1; i <= amount; i++) d[i] = 1 + Math.min(...coins.map((c) => d[i - c] ?? Infinity));
    return d[amount] === Infinity ? -1 : d[amount];
  }`,
  "longest-increasing-subsequence": `function lengthOfLIS(a) { const t = []; for (const x of a) { let i = t.findIndex((y) => y >= x); if (i < 0) i = t.length; t[i] = x; } return t.length; }`,
  "unique-paths": `function uniquePaths(m, n) { let r = 1; for (let i = 1; i < m; i++) r = (r * (n - 1 + i)) / i; return Math.round(r); }`,
  "longest-common-subsequence": `function longestCommonSubsequence(a, b) {
    const memo = {}; const f = (i, j) => (i === a.length || j === b.length ? 0 : (memo[i + "," + j] ??= a[i] === b[j] ? 1 + f(i + 1, j + 1) : Math.max(f(i + 1, j), f(i, j + 1))));
    return f(0, 0);
  }`,
  "edit-distance": `function minDistance(a, b) {
    const memo = {}; const f = (i, j) => (i === a.length ? b.length - j : j === b.length ? a.length - i : (memo[i + "," + j] ??= a[i] === b[j] ? f(i + 1, j + 1) : 1 + Math.min(f(i + 1, j + 1), f(i + 1, j), f(i, j + 1))));
    return f(0, 0);
  }`,
  "selection-sort-k-passes": `function afterPasses(a, k) {
    const front = [], rest = [...a];
    while (k-- > 0) { const m = rest.indexOf(Math.min(...rest)); front.push(rest[m]); rest[m] = rest[0]; rest.shift(); }
    return [...front, ...rest];
  }`,
  "count-smaller-numbers": `function smallerNumbers(a) { const s = [...a].sort((x, y) => x - y); return a.map((x) => s.indexOf(x)); }`,
  "build-min-heap": `function buildHeap(a) {
    const h = [];
    const rise = (i) => { const p = (i - 1) >> 1; if (i > 0 && h[p] > h[i]) { [h[p], h[i]] = [h[i], h[p]]; rise(p); } };
    for (const x of a) rise(h.push(x) - 1);
    return h;
  }`,
};
