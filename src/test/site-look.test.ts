import { describe, expect, it } from "vitest";
import { accentVars, BACKGROUNDS, BANNER_STYLES, buildLook, clampDim, fitWithin, pick, THEMES, validAccent } from "@/lib/site-look";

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
  it("accepts only a full hex color as the owner's own color", () => {
    expect(validAccent("#EC4899")).toBe("#ec4899");
    expect(validAccent("red")).toBe("");
    expect(validAccent("#fff")).toBe("");
    expect(validAccent("#ec4899;background:url(x)")).toBe("");
    expect(accentVars("nope")).toBeNull();
  });
  it("puts dark text on a light own color and white text on a dark one", () => {
    expect(accentVars("#fde047")?.["--primary-foreground"]).toBe("oklch(0.2 0.02 70)");
    expect(accentVars("#1d4ed8")?.["--primary-foreground"]).toBe("oklch(0.99 0.003 75)");
  });
  it("uses the default theme when the own color is missing and the default background when the photo is missing", () => {
    expect(buildLook({ theme: "custom", background: "image", accent: "", imagePath: "" })).toMatchObject({ theme: "orange", background: "aurora" });
    expect(buildLook({ theme: "custom", background: "image", accent: "#ec4899", imagePath: "site/bg.jpg", dim: 30 })).toEqual({ theme: "custom", background: "image", accent: "#ec4899", imagePath: "site/bg.jpg", dim: 30 });
  });
  it("ignores a photo path outside the site folder", () => {
    expect(buildLook({ background: "image", imagePath: "products/secret.jpg" }).background).toBe("aurora");
  });
  it("keeps the photo dimming between 0 and 85 percent", () => {
    expect(clampDim(200)).toBe(85);
    expect(clampDim(-5)).toBe(0);
    expect(clampDim(null)).toBe(55);
  });
  it("shrinks a large gallery photo to fit and leaves a small one alone", () => {
    expect(fitWithin(4000, 3000, 1920)).toEqual({ width: 1920, height: 1440 });
    expect(fitWithin(800, 600, 1920)).toEqual({ width: 800, height: 600 });
  });
});
