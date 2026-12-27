import { describe, expect, it } from "vitest";
import { APP_NAV, SITE_FOOTER_COLS, SITE_NAV, SETTINGS_NAV, getFooterLinkTarget } from "@/data/nav";
import { UNBUILT_PAGES } from "@/lib/unbuilt";

describe("canonical navigation (S0.3 / S1.9)", () => {
  it("defines APP_NAV with unique ids and valid routes", () => {
    expect(APP_NAV.length).toBeGreaterThan(0);
    const ids = new Set(APP_NAV.map((i) => i.id));
    expect(ids.size).toBe(APP_NAV.length);
    for (const item of APP_NAV) {
      expect(item.to.startsWith("/")).toBe(true);
    }
  });

  it("defines SITE_NAV and SITE_FOOTER_COLS without empty labels or links", () => {
    expect(SITE_NAV.length).toBeGreaterThan(0);
    for (const item of SITE_NAV) {
      expect(item.label.length).toBeGreaterThan(0);
      expect(item.to.startsWith("/")).toBe(true);
    }
    expect(SITE_FOOTER_COLS.length).toBeGreaterThan(0);
    for (const col of SITE_FOOTER_COLS) {
      expect(col.links.length).toBeGreaterThan(0);
    }
  });

  it("defines SETTINGS_NAV with icons and routes", () => {
    expect(SETTINGS_NAV.length).toBeGreaterThan(0);
    for (const item of SETTINGS_NAV) {
      expect(typeof item.icon).not.toBe("undefined");
      expect(item.to.startsWith("/")).toBe(true);
    }
  });

  it("never links to a page whose feature is not built", () => {
    const targets = [
      ...APP_NAV.map((i) => i.to),
      ...SITE_NAV.map((i) => i.to),
      ...SETTINGS_NAV.map((i) => i.to),
      ...SITE_FOOTER_COLS.flatMap((c) => c.links.map(getFooterLinkTarget)),
    ];
    for (const to of targets) expect(Object.keys(UNBUILT_PAGES)).not.toContain(to);
  });

  it("gives every footer link its own page rather than the home page", () => {
    for (const label of SITE_FOOTER_COLS.flatMap((c) => c.links)) {
      expect(getFooterLinkTarget(label)).not.toBe("/");
    }
    expect(SITE_NAV.map((i) => i.to)).not.toContain("/");
  });
});
