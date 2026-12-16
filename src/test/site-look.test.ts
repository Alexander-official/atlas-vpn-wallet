import { describe, expect, it } from "vitest";
import { BACKGROUNDS, BANNER_STYLES, pick, THEMES } from "@/lib/site-look";

describe("site look", () => {
  it("keeps a look the owner chose", () => {
    expect(pick(THEMES, "crimson")).toBe("crimson");
    expect(pick(BACKGROUNDS, "grid")).toBe("grid");
    expect(pick(BANNER_STYLES, "stripes")).toBe("stripes");
  });
  it("falls back to the default look for unknown or missing values", () => {
    expect(pick(THEMES, "pink")).toBe("orange");
    expect(pick(BACKGROUNDS, null)).toBe("aurora");
    expect(pick(BANNER_STYLES, undefined)).toBe("");
  });
});
