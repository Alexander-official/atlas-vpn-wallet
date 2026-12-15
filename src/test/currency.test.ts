import { describe, expect, it } from "vitest";
import { money } from "@/lib/currency";

describe("display currency", () => {
  it("shows TMT balances without conversion", () => {
    expect(money(150, "tmt")).toBe("150 TMT");
    expect(money(75, "tmt")).toBe("75 TMT");
  });

  it("keeps ruble prices in ₽", () => {
    expect(money(199, "rub")).toBe("199 ₽");
  });
});
