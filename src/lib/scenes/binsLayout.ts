import type { BinsScene } from "@/engine/types";
import type { Box } from "@/lib/scenes/rect";
import {
  allBoxes,
  flow,
  PAD,
  startBoard,
  textAt,
  TOP,
  type BoardDrawing,
  type NamedBox,
} from "@/lib/scenes/board";
import { clamp, roomScale, textWidth } from "@/lib/scenes/text";

export interface BinsLayout extends BoardDrawing {
  bins: Array<Box & { key: string; hot: boolean }>;
  boxes: NamedBox[];
}
const written = (w: string): string => (w === "" ? '""' : w);

/** Words on top, the sorting bench in the middle, one bin per key below. */
export function layoutBins(f: BinsScene, size: { width: number; height: number }): BinsLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const chipH = rowH + 6;
  const widths = f.words.map((w) => textWidth(written(w), fontPx) + 14);
  const { spots, rows } = flow(widths, W, 6);
  const wordsY = TOP + rowH + 6;
  const chips = spots.map((s, i) => ({
    x: s.x,
    y: wordsY + s.row * (chipH + 5),
    w: widths[i]!,
    h: chipH,
  }));
  f.words.forEach((w, i) =>
    d.tiles.push({ id: `word-${i}`, text: written(w), state: f.states[i]!, fontPx, ...chips[i]! }),
  );

  const benchY = wordsY + rows * (chipH + 5) + 6;
  const letter = clamp(H * 0.12, 24, 52 * big);
  const label = f.sorted ? "key" : "word";
  const labelW = textWidth("word", fontPx) + 10;
  const benchX = Math.max(PAD, (W - labelW - f.benchSlots * (letter + 4) + 4) / 2);
  d.texts.push({
    id: "bench",
    text: label,
    tone: "muted",
    x: benchX,
    y: benchY + (letter - rowH) / 2,
    w: textWidth(label, fontPx),
    h: rowH,
  });
  const at = (k: number): Box => ({
    x: benchX + labelW + k * (letter + 4),
    y: benchY,
    w: letter,
    h: letter,
  });
  for (let k = 0; k < f.benchSlots; k += 1) d.slots.push(at(k));
  const chip = f.current ? chips[f.current.word] : undefined;
  for (const l of f.bench)
    d.tiles.push({
      id: l.id,
      text: l.text,
      state: "frontier",
      fontPx: clamp(Math.floor(letter * 0.5), fontPx, 24 * big),
      ...at(l.slot),
      ...(chip ? { from: { x: chip.x, y: chip.y } } : {}),
    });

  const binsY = benchY + letter + 8;
  const longest = Math.max(2, ...f.words.map((w) => w.length));
  const least = textWidth("0".repeat(longest), fontPx) + 16;
  const cols = Math.min(f.binCount, Math.max(1, Math.floor((W - 2 * PAD + 6) / (least + 6))));
  const binRows = Math.ceil(f.binCount / cols);
  const binW = Math.min((W - 2 * PAD + 6) / cols - 6, 220 * big);
  const binStep = (H - 5 - binsY + 6) / binRows;
  const wordStep = Math.min((binStep - 6 - rowH - 6) / f.binDepth, 62 * big);
  const binH = rowH + 6 + wordStep * f.binDepth;
  const bin0 = (W - cols * (binW + 6) + 6) / 2;
  const bins: BinsLayout["bins"] = [];
  f.bins.forEach((b, k) => {
    const x = bin0 + (k % cols) * (binW + 6);
    const y = binsY + Math.floor(k / cols) * binStep;
    bins.push({ key: b.key, hot: f.current?.bin === k, x, y, w: binW, h: binH });
    d.texts.push(textAt(d, `bin-${k}`, written(b.key), x + binW / 2, y + 2, W, "hot"));
    b.words.forEach((i, j) =>
      d.tiles.push({
        id: `in-${i}`,
        text: written(f.words[i]!),
        state: "visited",
        fontPx: clamp(Math.floor(Math.min(wordStep * 0.45, binW / 9)), fontPx, 22 * big),
        x: x + 4,
        y: y + rowH + 3 + wordStep * j,
        w: binW - 8,
        h: wordStep - 3,
        from: { x: chips[i]!.x, y: chips[i]!.y },
      }),
    );
  });
  return { ...d, bins, boxes: allBoxes(d) };
}
