import { describe, expect, it } from "vitest";
import { counterLabel } from "@/lib/counterLabel";

describe("counterLabel", () => {
  it("splits camelCase counter names into words", () => {
    expect(counterLabel("edgesRelaxed")).toBe("edges relaxed");
    expect(counterLabel("siftDowns")).toBe("sift downs");
  });
  it("leaves plain and already-spaced names alone", () => {
    expect(counterLabel("swaps")).toBe("swaps");
    expect(counterLabel("api calls")).toBe("api calls");
  });
});
