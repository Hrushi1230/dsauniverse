import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PREVIEW_IMAGE, SITE_URL } from "@/data/site";
import { Route as DevEngineRoute } from "@/routes/dev.engine";

describe("link preview picture", () => {
  const file = readFileSync("public/og-image.png");

  it("is a real PNG of the size the page tags promise", () => {
    expect(file.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(file.readUInt32BE(16)).toBe(PREVIEW_IMAGE.width);
    expect(file.readUInt32BE(20)).toBe(PREVIEW_IMAGE.height);
    expect(file.subarray(-8, -4).toString("latin1")).toBe("IEND");
  });

  it("is small enough for chat apps to show", () => {
    expect(file.length).toBeLessThan(300_000);
  });

  it("has a full https address, because previews ignore paths", () => {
    expect(PREVIEW_IMAGE.url).toBe(`${SITE_URL}/og-image.png`);
    expect(new URL(PREVIEW_IMAGE.url).protocol).toBe("https:");
  });
});

describe("the engine harness page", () => {
  afterEach(() => vi.unstubAllEnvs());
  const open = () => (DevEngineRoute.options.beforeLoad as unknown as () => void)();

  it("opens on a local dev server", () => {
    vi.stubEnv("DEV", true);
    expect(open).not.toThrow();
  });

  it("is not found on the published site", () => {
    vi.stubEnv("DEV", false);
    let thrown: unknown;
    try {
      open();
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toMatchObject({ isNotFound: true });
  });
});
