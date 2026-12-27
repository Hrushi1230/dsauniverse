import { describe, expect, it } from "vitest";
import { migratePrefsState as migrate, usePrefsStore } from "@/stores/prefsStore";

describe("preferences saved by older versions", () => {
  it("starts with no name, no email and no paid plan", () => {
    const { profile, billingPlan } = usePrefsStore.getInitialState();
    expect(profile.fullName).toBe("");
    expect(profile.email).toBe("");
    expect(billingPlan).toBe("free");
  });

  it("removes the sample person", () => {
    const out = migrate(
      {
        playbackSpeed: 2,
        billingPlan: "pro-annual",
        profile: { fullName: "Arjun Rao", email: "a@b.test" },
      },
      2,
    );
    expect(out.profile.fullName).toBe("");
    expect(out.profile.email).toBe("");
    expect(out.billingPlan).toBe("free");
    expect(out.playbackSpeed).toBe(2);
  });

  it("keeps a name the learner typed but not their email", () => {
    const out = migrate({ profile: { fullName: "Sam", email: "sam@site.test" } }, 2);
    expect(out.profile.fullName).toBe("Sam");
    expect(out.profile.email).toBe("");
  });

  it("upgrades version 1 data too", () => {
    const out = migrate({ playbackSpeed: 0.5 }, 1);
    expect(out.playbackSpeed).toBe(0.5);
    expect(out.profile.fullName).toBe("");
    expect(out.billingPlan).toBe("free");
  });
});
