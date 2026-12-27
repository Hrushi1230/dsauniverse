import { describe, expect, it } from "vitest";
import { buildDataExport } from "@/lib/data-export";
import { learnerName } from "@/lib/learner-name";

describe("buildDataExport", () => {
  it("returns exactly what was saved", () => {
    const progress = { state: { xp: 5, problems: { "two-sum": { attempts: 1 } } }, version: 2 };
    const prefs = { state: { profile: { fullName: "Sam" } }, version: 3 };
    const out = buildDataExport(JSON.stringify(progress), JSON.stringify(prefs), "2026-01-01");
    expect(out).toEqual({
      app: "algora",
      exportedAtISO: "2026-01-01",
      progress,
      preferences: prefs,
    });
  });

  it("keeps unreadable data as text and missing data as null", () => {
    const out = buildDataExport("{broken", null, "2026-01-01");
    expect(out.progress).toBe("{broken");
    expect(out.preferences).toBeNull();
  });
});

describe("learnerName", () => {
  it("falls back to Learner when there is no name", () => {
    for (const empty of ["", "   ", null, undefined]) {
      expect(learnerName(empty)).toEqual({ full: "Learner", first: "Learner", initials: "L" });
    }
  });

  it("splits a name into first name and initials", () => {
    expect(learnerName("  sam   de  vries ")).toEqual({
      full: "sam de vries",
      first: "sam",
      initials: "SD",
    });
    expect(learnerName("李")).toEqual({ full: "李", first: "李", initials: "李" });
  });
});
