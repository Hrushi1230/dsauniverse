import type { CellState, ThermoScene } from "@/engine/types";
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

export interface ThermoLayout extends BoardDrawing {
  tubes: Array<Box & { key: string; state: CellState; fill: number }>;
  bulb: number;
  measure: { x1: number; x2: number; y: number } | null;
  boxes: NamedBox[];
}

/** Temperatures over their thermometers, day numbers, answers, then the days still waiting. */
export function layoutThermo(
  f: ThermoScene,
  size: { width: number; height: number },
): ThermoLayout {
  const { width: W, height: H } = size;
  const d = startBoard(f.readout, size);
  const { fontPx, rowH } = d;
  const big = roomScale(W, H);
  const n = f.temps.length;
  const gutter = textWidth("wait", fontPx) + 8;
  const pitch = Math.min((W - 2 * PAD - gutter) / n, 84 * big);
  const x0 = PAD + gutter + (W - 2 * PAD - gutter - pitch * n) / 2;
  const cx = (i: number): number => x0 + pitch * (i + 0.5);

  const tileH = rowH + 4;
  const measureY = TOP + rowH + 5;
  const tempY = measureY + rowH + 9;
  const stackY = H - 5 - tileH;
  const waitY = stackY - 8 - tileH;
  const dayY = waitY - 3 - rowH;
  const bulb = clamp(pitch * 0.2, 6, 13 * big);
  const tubeW = bulb * 1.1;
  const tubeTop = tempY + rowH + 3;
  const tubeH = dayY - 3 - bulb - tubeTop;
  const cold = Math.min(...f.temps) - 4;
  const hot = Math.max(...f.temps);

  const tubes = f.temps.map((t, i) => ({
    key: `tube-${i}`,
    id: `tube-${i}`,
    state: f.states[i]!,
    fill: (t - cold) / (hot - cold),
    x: cx(i) - tubeW / 2,
    y: tubeTop,
    w: tubeW,
    h: tubeH,
  }));
  const labelX = x0 - gutter;
  for (const [text, y] of [
    ["day", dayY],
    ["wait", waitY + (tileH - rowH) / 2],
  ] as const)
    d.texts.push({
      id: text,
      text,
      tone: "muted",
      x: labelX,
      y,
      w: textWidth(text, fontPx),
      h: rowH,
    });
  f.temps.forEach((t, i) => {
    d.texts.push(textAt(d, `temp-${i}`, String(t), cx(i), tempY, W, "title"));
    d.texts.push(textAt(d, `day-${i}`, String(i), cx(i), dayY, W));
    const box = { x: cx(i) - pitch * 0.42, y: waitY, w: pitch * 0.84, h: tileH };
    d.slots.push(box);
    const wait = f.waits[i];
    if (wait !== null && wait !== undefined)
      d.tiles.push({ id: `wait-${i}`, text: String(wait), state: "visited", fontPx, ...box });
  });

  const label = "waiting days";
  d.texts.push({
    id: "waiting",
    text: label,
    tone: "muted",
    x: labelX,
    y: stackY + (tileH - rowH) / 2,
    w: textWidth(label, fontPx),
    h: rowH,
  });
  const stackX = labelX + textWidth(label, fontPx) + 8;
  const slotW = Math.min((W - PAD - stackX) / f.capacity, 44 * big);
  const spot = (k: number): Box => ({ x: stackX + slotW * k, y: stackY, w: slotW - 4, h: tileH });
  for (let k = 0; k < f.capacity; k += 1) d.slots.push(spot(k));
  f.waiting.forEach((day, k) =>
    d.tiles.push({
      id: `stack-${day}`,
      text: String(day),
      state: "frontier",
      fontPx,
      ...spot(k),
      from: { x: cx(day) - (slotW - 4) / 2, y: dayY },
    }),
  );

  let measure: ThermoLayout["measure"] = null;
  if (f.measure) {
    const x1 = cx(f.measure.from);
    const x2 = cx(f.measure.to);
    measure = { x1, x2, y: measureY + rowH + 2 };
    d.texts.push(textAt(d, "measure", f.measure.label, (x1 + x2) / 2, measureY, W, "hot"));
  }
  const bodies = tubes.map((t) => ({
    id: t.id,
    x: t.x - (bulb - t.w / 2),
    y: t.y,
    w: 2 * bulb,
    h: t.h + bulb,
  }));
  return { ...d, tubes, bulb, measure, boxes: [...allBoxes(d), ...bodies] };
}
