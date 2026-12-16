import { describe, expect, it } from "vitest";
import { shortfall, usdtPrice, safeBannerLink } from "@/lib/shop";
import { bestDiscount, discountPercent, salePrice, variantDiscount, variantPrice } from "@/lib/shop";
import { exchangeAmountError, exchangeReceive, fromPrice, pairLabel, payRegion, purchasable, sellable, shopText } from "@/lib/shop";

const v = (price_rub: number, price_tmt: number, active = true, sort = 1) => ({ price_rub, price_tmt, active, sort });

describe("shop pricing", () => {
  it("hides options that have no price in the visitor's currency", () => {
    const list = [v(199, 0, true, 2), v(0, 150, true, 1), v(500, 400, false, 3)];
    expect(purchasable(list, "RU")).toEqual([list[0]]);
    expect(purchasable(list, "TM")).toEqual([list[1]]);
  });
  it("shows the lowest purchasable price, or none", () => {
    expect(fromPrice([v(549, 430), v(199, 150), v(50, 40, false)], "RU")).toBe(199);
    expect(fromPrice([v(549, 430), v(199, 150)], "TM")).toBe(150);
    expect(fromPrice([v(0, 0)], "RU")).toBeNull();
  });
  it("lists a product for everyone when it has a price in any currency", () => {
    const tmtOnly = { product_variants: [v(0, 100)] };
    const both = { product_variants: [v(500, 100)] };
    const none = { product_variants: [v(0, 0), v(500, 100, false)] };
    expect(sellable([tmtOnly, both, none])).toEqual([tmtOnly, both]);
  });
  it("opens a product in the visitor's currency, or the other one when it has no price there", () => {
    expect(payRegion([v(500, 100)], "TM")).toBe("TM");
    expect(payRegion([v(500, 100)], "RU")).toBe("RU");
    expect(payRegion([v(0, 100)], "RU")).toBe("TM");
    expect(payRegion([v(500, 0)], "TM")).toBe("RU");
  });
});

describe("shop discounts", () => {
  it("shows 25% when a 100 TMT item is discounted to 75", () => {
    expect(discountPercent(100, 75)).toBe(25);
    const item = { price_rub: 500, price_tmt: 100, sale_price_rub: 0, sale_price_tmt: 75 };
    expect(variantPrice(item, "TM")).toBe(75);
    expect(variantDiscount(item, "TM")).toBe(25);
  });
  it("keeps the regular price where no discount is set or the sale price is not lower", () => {
    const item = { price_rub: 500, price_tmt: 100, sale_price_rub: 0, sale_price_tmt: 75 };
    expect(variantPrice(item, "RU")).toBe(500);
    expect(variantDiscount(item, "RU")).toBe(0);
    expect(salePrice(100, 100)).toBe(100);
    expect(salePrice(100, 120)).toBe(100);
    expect(discountPercent(100, 120)).toBe(0);
  });
  it("uses the discounted price as the starting price and the biggest discount as the badge", () => {
    const list = [{ ...v(500, 100), sale_price_tmt: 75 }, { ...v(900, 200), sale_price_tmt: 100 }, { ...v(50, 10, false), sale_price_tmt: 1 }];
    expect(fromPrice(list, "TM")).toBe(75);
    expect(bestDiscount(list, "TM")).toBe(50);
    expect(bestDiscount(list, "RU")).toBe(0);
  });
});

describe("shop text", () => {
  const tr = { tr: { title: "", description: "", label: "1 ay" }, en: { description: "Shared plan" } };
  it("keeps brand names when a language has no own title", () => {
    expect(shopText(tr, "tr", "title", "Netflix", true)).toBe("Netflix");
    expect(shopText(tr, "tk", "title", "Netflix", true)).toBe("Netflix");
    expect(shopText(tr, "tr", "label", "1 месяц", true)).toBe("1 ay");
  });
  it("never borrows another language's description", () => {
    expect(shopText(tr, "tr", "description", "Русский текст")).toBe("");
    expect(shopText(tr, "tk", "description", "Русский текст")).toBe("");
    expect(shopText(tr, "en", "description", "Русский текст")).toBe("Shared plan");
    expect(shopText(tr, "ru", "description", "Русский текст")).toBe("Русский текст");
  });
});

describe("exchange", () => {
  it("computes the payout from the admin rate, rounded to 2 decimals", () => {
    expect(exchangeReceive(1000, 0.25)).toBe(250);
    expect(exchangeReceive(10, 19.555)).toBe(195.55);
    expect(exchangeReceive(0, 5)).toBe(0);
    expect(exchangeReceive(10, 0)).toBe(0);
  });
  it("enforces the admin's minimum and maximum", () => {
    const limits = { min_amount: 100, max_amount: 5000 };
    expect(exchangeAmountError(0, limits)).toBe("bad");
    expect(exchangeAmountError(99, limits)).toBe("min");
    expect(exchangeAmountError(5001, limits)).toBe("max");
    expect(exchangeAmountError(100, limits)).toBeNull();
    expect(exchangeAmountError(999999, { min_amount: 0, max_amount: null })).toBeNull();
  });
  it("labels the chain on the sending side", () => {
    expect(pairLabel({ from_code: "USDT", to_code: "TMT", chain: "TRC20" })).toBe("USDT (TRC20) → TMT");
    expect(pairLabel({ from_code: "RUB", to_code: "TMT", chain: "" })).toBe("RUB → TMT");
  });
});

describe("top-up redirect", () => {
  it("asks for the missing whole amount only when the balance does not cover the price", () => {
    expect(shortfall(100, 30)).toBe(70);
    expect(shortfall(100, 100)).toBe(0);
    expect(shortfall(75, 200)).toBe(0);
    expect(shortfall(99.5, 99)).toBe(1);
  });
});

describe("informational USDT price", () => {
  it("divides the TMT price by the admin rate and hides it without a rate or price", () => {
    expect(usdtPrice(150, 18)).toBe(8.33);
    expect(usdtPrice(180, 18)).toBe(10);
    expect(usdtPrice(150, 0)).toBeNull();
    expect(usdtPrice(0, 18)).toBeNull();
  });
});

describe("banner links", () => {
  it("follows only in-site paths and https addresses", () => {
    expect(safeBannerLink(" /#plans ")).toBe("/#plans");
    expect(safeBannerLink("https://t.me/shopzara0")).toBe("https://t.me/shopzara0");
    expect(safeBannerLink("//evil.example")).toBe("");
    expect(safeBannerLink("javascript:alert(1)")).toBe("");
    expect(safeBannerLink("http://plain.example")).toBe("");
  });
});
