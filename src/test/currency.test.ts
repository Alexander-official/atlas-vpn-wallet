import { describe, expect, it } from "vitest";
import { money, zcoinFromTmt } from "@/lib/currency";

describe("Zcoin display currency", () => {
  it("converts 150 TMT to exactly 150 Zcoin", () => {
    expect(zcoinFromTmt(150)).toBe(150);
  });

  it("shows 75 Zcoin for a TMT balance and keeps ruble prices in ₽", () => {
    expect(money(75, "tmt")).toBe("75 Zcoin");
    expect(money(199, "rub")).toBe("199 ₽");
  });
});
