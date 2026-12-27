export interface DataExport {
  app: "algora";
  exportedAtISO: string;
  progress: unknown;
  preferences: unknown;
}

function parseOrNull(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return raw;
  }
}

/**
 * Everything Algora keeps about a learner, as one plain object. It takes the raw
 * saved strings, so nothing is dropped or renamed on the way out.
 */
export function buildDataExport(
  progressRaw: string | null,
  preferencesRaw: string | null,
  exportedAtISO: string,
): DataExport {
  return {
    app: "algora",
    exportedAtISO,
    progress: parseOrNull(progressRaw),
    preferences: parseOrNull(preferencesRaw),
  };
}
