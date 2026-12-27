/**
 * Stable identities for array elements across a run, so a value that moves
 * (swap, shift) keeps one id and the view can show it travelling instead of
 * one cell vanishing and another appearing.
 *
 * Rules, applied frame to frame:
 * 1. A slot whose value did not change keeps its id.
 * 2. Every other value takes the id of the nearest still-unclaimed slot in the
 *    previous frame that held an equal value.
 * 3. A value with no match (written fresh, e.g. a merge write) gets a new id.
 *
 * Frames that are not arrays are passed as `null`; matching resumes against the
 * last array frame seen.
 */
export type ArrayValues = ReadonlyArray<number | string>;

export function trackArrayIdentities(
  frames: ReadonlyArray<ArrayValues | null>,
): Array<string[] | null> {
  const out: Array<string[] | null> = [];
  let prevValues: ArrayValues | null = null;
  let prevIds: string[] = [];
  let nextId = 0;
  const fresh = () => `e${nextId++}`;

  for (const values of frames) {
    if (!values) {
      out.push(null);
      continue;
    }
    let ids: string[];
    if (!prevValues) {
      ids = values.map(fresh);
    } else {
      const prev = prevValues;
      ids = new Array<string>(values.length);
      const claimed = new Set<number>();
      for (let i = 0; i < values.length; i++) {
        if (i < prev.length && prev[i] === values[i]) {
          ids[i] = prevIds[i]!;
          claimed.add(i);
        }
      }
      for (let i = 0; i < values.length; i++) {
        if (ids[i] !== undefined) continue;
        let best = -1;
        for (let j = 0; j < prev.length; j++) {
          if (claimed.has(j) || prev[j] !== values[i]) continue;
          if (best === -1 || Math.abs(j - i) < Math.abs(best - i)) best = j;
        }
        if (best === -1) {
          ids[i] = fresh();
        } else {
          ids[i] = prevIds[best]!;
          claimed.add(best);
        }
      }
    }
    out.push(ids);
    prevValues = values;
    prevIds = ids;
  }
  return out;
}
