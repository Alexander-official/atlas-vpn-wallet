import { describe, expect, it } from "vitest";
import { reorderBanners, sortValues } from "@/lib/banner-order";

const rows = [{ id: "a" }, { id: "b" }, { id: "c" }];

describe("reorderBanners", () => {
  it("moves a row one step down", () => {
    expect(reorderBanners(rows, "a", 1).map((r) => r.id)).toEqual(["b", "a", "c"]);
  });

  it("moves a row one step up", () => {
    expect(reorderBanners(rows, "c", -1).map((r) => r.id)).toEqual(["a", "c", "b"]);
  });

  it("keeps the list unchanged at the edges", () => {
    expect(reorderBanners(rows, "a", -1)).toBe(rows);
    expect(reorderBanners(rows, "c", 1)).toBe(rows);
    expect(reorderBanners(rows, "missing", 1)).toBe(rows);
  });

  it("does not mutate the original list", () => {
    reorderBanners(rows, "a", 1);
    expect(rows.map((r) => r.id)).toEqual(["a", "b", "c"]);
  });
});

describe("sortValues", () => {
  it("numbers the list 10, 20, 30 in the given order", () => {
    expect(sortValues([{ id: "x" }, { id: "y" }])).toEqual({ x: 10, y: 20 });
  });
});
