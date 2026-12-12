import { describe, expect, it } from "vitest";
import { currencyForRegion, priceForRegion } from "@/lib/region";

describe("country selection", () => {
  it("uses rubles and the RU panel currency for Russia", () => {
    expect(currencyForRegion("RU")).toBe("rub");
  });

  it("uses manats and the TM panel currency for Turkmenistan", () => {
    expect(currencyForRegion("TM")).toBe("tmt");
  });

  it("shows the selected country's concrete one-month price", () => {
    const plan = { price_rub: 199, price_tmt: 150 };
    expect(priceForRegion(plan, "RU")).toBe(199);
    expect(priceForRegion(plan, "TM")).toBe(150);
  });
});
