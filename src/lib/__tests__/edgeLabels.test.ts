import { describe, expect, it } from "vitest";
import {
  nodeObstacles,
  PILL_H,
  placeEdgeLabels,
  type LabelEdge,
  type LabelNode,
} from "@/lib/edgeLabels";

const area = (a: { x0: number; y0: number; x1: number; y1: number }, b: typeof a): number => {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return w > 0 && h > 0 ? w * h : 0;
};

// the Dijkstra "textbook road map" layout shape: a short vertical edge B-D
const nodes: LabelNode[] = [
  { id: "A", x: 50, y: 12 },
  { id: "B", x: 20, y: 38 },
  { id: "C", x: 80, y: 38 },
  { id: "D", x: 20, y: 62 },
  { id: "E", x: 80, y: 62 },
  { id: "F", x: 50, y: 88 },
];
const edges: LabelEdge[] = [
  ["A", "B"],
  ["A", "C"],
  ["B", "C"],
  ["B", "D"],
  ["C", "E"],
  ["E", "D"],
  ["D", "F"],
].map(([from, to]) => ({ from: from!, to: to!, width: 7 }));

describe("placeEdgeLabels", () => {
  it("keeps every pill on or right beside its edge, and is deterministic", () => {
    const a = placeEdgeLabels(nodes, edges, 1.4);
    const b = placeEdgeLabels(nodes, edges, 1.4);
    expect([...a]).toEqual([...b]);
    for (const e of edges) {
      const p = a.get(`${e.from}-${e.to}`)!;
      const f = nodes.find((n) => n.id === e.from)!;
      const t = nodes.find((n) => n.id === e.to)!;
      const len = Math.hypot(t.x - f.x, t.y - f.y);
      const cross = ((t.x - f.x) * (p.y - f.y) - (t.y - f.y) * (p.x - f.x)) / len;
      expect(Math.abs(cross)).toBeLessThan(8); // at most just beside the line
      const along = ((p.x - f.x) * (t.x - f.x) + (p.y - f.y) * (t.y - f.y)) / (len * len);
      expect(along).toBeGreaterThan(0.15);
      expect(along).toBeLessThan(0.85);
    }
  });

  it("no pill covers a node circle or badge, nor another pill, at every realistic scale", () => {
    for (const k of [0.8, 1, 1.2, 1.4]) {
      const placed = placeEdgeLabels(nodes, edges, k);
      const pills = edges.map((e) => {
        const p = placed.get(`${e.from}-${e.to}`)!;
        return {
          x0: p.x - (e.width * k) / 2,
          y0: p.y - (PILL_H * k) / 2,
          x1: p.x + (e.width * k) / 2,
          y1: p.y + (PILL_H * k) / 2,
        };
      });
      // the soft state icon (weight < 1) may be grazed; everything else may not
      const hard = nodes.flatMap((n) => nodeObstacles(n, k)).filter((o) => (o.weight ?? 1) === 1);
      pills.forEach((p, i) => {
        for (const o of hard) expect(area(p, o)).toBeLessThan(0.01);
        for (let j = i + 1; j < pills.length; j++) expect(area(p, pills[j]!)).toBeLessThan(0.01);
      });
    }
  });

  it("uses the exact middle when it is already clear", () => {
    const n: LabelNode[] = [
      { id: "A", x: 10, y: 50 },
      { id: "B", x: 90, y: 50 },
    ];
    const p = placeEdgeLabels(n, [{ from: "A", to: "B", width: 6 }], 1).get("A-B")!;
    expect(p).toEqual({ x: 50, y: 50 });
  });
});
