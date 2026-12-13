import { describe, expect, it } from "vitest";
import { subscriptionDisplay } from "@/lib/subscription-display";

const now = Date.parse("2026-12-14T12:00:00Z");
describe("subscription presentation", () => {
  it("shows active only for an unexpired subscription with a key", () => {
    expect(subscriptionDisplay("2026-12-15T12:00:00Z", "https://example.test/sub", now)).toEqual({ state: "active", daysLeft: 1 });
  });
  it("shows preparing when a purchased subscription has no key", () => {
    expect(subscriptionDisplay("2026-12-15T12:00:00Z", null, now).state).toBe("preparing");
  });
  it("does not call an expired subscription active even when it has a key", () => {
    expect(subscriptionDisplay("2026-12-14T12:00:00Z", "https://example.test/sub", now)).toEqual({ state: "expired", daysLeft: 0 });
  });
  it("counts a partial remaining day without displaying negative days", () => {
    expect(subscriptionDisplay("2026-12-14T13:00:00Z", "key", now).daysLeft).toBe(1);
    expect(subscriptionDisplay("2026-12-13T12:00:00Z", "key", now).daysLeft).toBe(0);
  });
});