import type { LedgerScene } from "@/engine/types";
import type { Box } from "@/lib/scenes/rect";
import {
  allBoxes,
  PAD,
  startBoard,
  textAt,
  TOP,
  type BoardDrawing,
  type NamedBox,
} from "@/lib/scenes/board";
import { clamp, roomScale, textWidth } from "@/lib/scenes/text";

export interface LedgerLayout extends BoardDrawing {
  page: Box;
  /** from the needed value to its line, or to the page's edge when it is missing */
  look: { x1: number; y1: number; turn: number; x2: number; y2: number; hit: boolean } | null;
  boxes: NamedBox[];
}

export function layoutLedger(
  f: LedgerScene,
  size: { width: number; height: number },
): LedgerLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const n = f.nums.length;
  const header = "value → index";
  /* a wide canvas has no height to spare, so the ledger stands beside the numbers */
  const beside = W >= 1.35 * H;
  const pageW = clamp(W * (beside ? 0.3 : 0.34), textWidth(header, fontPx) + 16, 260 * big);
  const between = clamp(W * 0.12, 26, 150);
  const leftW = beside ? W - pageW - PAD - 14 : W;
  const pitch = Math.min((leftW - 2 * PAD) / n, 72 * big);
  const gap = clamp(pitch * 0.12, 2, 8);
  const w = pitch - gap;
  const x0 = (leftW - pitch * n + gap) / 2;
  const start = TOP + rowH + 6;
  const h = clamp(Math.min(w, H * 0.19), 24, 72 * big);
  const y = start + rowH + 10;
  const cx = (i: number): number => x0 + pitch * i + w / 2;
  f.nums.forEach((v, i) => {
    d.tiles.push({
      id: `num-${i}`,
      text: String(v),
      state: f.states[i]!,
      fontPx: clamp(Math.floor(Math.min(h * 0.46, w / (3 * 0.62))), fontPx, 26 * big),
      x: x0 + pitch * i,
      y,
      w,
      h,
    });
    d.texts.push(textAt(d, `index-${i}`, String(i), cx(i), y + h + 2, W));
  });
  if (f.current !== null) {
    const tw = textWidth("i", fontPx) + 8;
    const c = cx(f.current);
    d.tags.push({
      id: "tag-i",
      text: "i",
      cx: c,
      x: c - tw / 2,
      y: start,
      w: tw,
      h: rowH,
      stemTo: y - 2,
    });
  }

  const needW = clamp(W * 0.12, textWidth("not there", fontPx), 110 * big);
  const pageX = beside ? leftW + 6 : (W - pageW - between - needW) / 2 + needW + between;
  const pageY = beside ? TOP : y + h + rowH + 10;
  const rowsY = pageY + rowH + 5;
  const rowStep = Math.min((H - 7 - rowsY) / f.capacity, (beside ? 62 : 44) * big);
  const page = { x: pageX, y: pageY, w: pageW, h: rowsY - pageY + rowStep * f.capacity + 2 };
  d.texts.push(textAt(d, "header", header, pageX + pageW / 2, pageY + 2, W));
  const row = (k: number): Box => ({
    x: pageX + 5,
    y: rowsY + rowStep * k,
    w: pageW - 10,
    h: rowStep - 3,
  });
  const hitRow = f.need?.hit ?? null;
  f.rows.forEach((r, k) =>
    d.tiles.push({
      id: `row-${r.value}`,
      text: `${r.value} → ${r.at}`,
      state: hitRow === k ? "found" : "visited",
      fontPx,
      ...row(k),
      from: { x: cx(r.at) - (pageW - 10) / 2, y },
    }),
  );

  let look: LedgerLayout["look"] = null;
  if (f.need) {
    const needH = clamp(H * 0.15, 26, 64 * big);
    const nx = beside ? (leftW - needW) / 2 : pageX - between - needW;
    const top = y + h + rowH + 4;
    const mid = beside ? (top + H) / 2 : page.y + page.h / 2;
    const box = { x: nx, y: mid - needH / 2, w: needW, h: needH };
    d.texts.push(textAt(d, "need", "need", nx + needW / 2, box.y - rowH - 2, W));
    d.tiles.push({
      id: "need-tile",
      text: String(f.need.value),
      state: hitRow === null ? "frontier" : "found",
      fontPx: clamp(Math.floor(Math.min(needH * 0.5, needW / (4.6 * 0.62))), fontPx, 26 * big),
      ...box,
    });
    if (f.need.checked) {
      const verdict = hitRow === null ? "not there" : "found";
      d.texts.push(textAt(d, "verdict", verdict, nx + needW / 2, box.y + needH + 2, W, "hot"));
      const to = hitRow === null ? null : row(hitRow);
      look = {
        x1: nx + needW + 4,
        y1: mid,
        // climbs in the empty strip beside the page, so it never runs over a number
        turn: page.x - 7,
        x2: to ? to.x - 2 : page.x - 6,
        y2: to ? to.y + to.h / 2 : mid,
        hit: hitRow !== null,
      };
    }
  }
  return { ...d, page, look, boxes: allBoxes(d) };
}
