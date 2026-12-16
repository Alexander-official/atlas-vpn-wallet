import type { Lang } from "@/lib/i18n";
import type { Region } from "@/lib/region";

export const CATEGORIES = ["streaming", "music", "ai", "games", "social", "cards", "other"] as const;
export type Category = (typeof CATEGORIES)[number];
export const categoryOf = (value: string): Category => CATEGORIES.find((c) => c === value) ?? "other";

type ShopTr = Partial<Record<Lang, Record<string, string>>>;
export function shopTr(value: unknown): ShopTr {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as ShopTr) : {};
}

/**
 * Per-language shop copy. Names (titles, option labels) fall back to the base value because brand
 * names are the same everywhere; other text never borrows another language's copy.
 */
export function shopText(translations: unknown, lang: Lang, field: string, base: string, isName = false): string {
  const own = shopTr(translations)[lang]?.[field];
  if (typeof own === "string" && (own.trim() || !isName)) return own.trim();
  return lang === "ru" || isName ? base : "";
}

type Prices = { price_rub: number; price_tmt: number; sale_price_rub?: number; sale_price_tmt?: number };
type Priced = Prices & { active: boolean; sort: number };
/** Regular price, before any discount. */
export const listPrice = (v: Prices, region: Region) => Number(region === "TM" ? v.price_tmt : v.price_rub);
/** A sale price counts only when it is a real discount; `buy_product` charges by the same rule. */
export function salePrice(regular: number, sale: number): number {
  return sale > 0 && sale < regular ? sale : regular;
}
/** What the buyer pays. */
export const variantPrice = (v: Prices, region: Region) => salePrice(listPrice(v, region), Number((region === "TM" ? v.sale_price_tmt : v.sale_price_rub) ?? 0));
/** Whole-percent discount shown next to a sale price: 100 → 75 is 25. */
export function discountPercent(regular: number, sale: number): number {
  return regular > 0 && salePrice(regular, sale) < regular ? Math.round((1 - sale / regular) * 100) : 0;
}
export const variantDiscount = (v: Prices, region: Region) => discountPercent(listPrice(v, region), variantPrice(v, region));

/** Options without a price in the visitor's currency cannot be bought there, so they are hidden. */
export function purchasable<T extends Priced>(variants: T[], region: Region): T[] {
  return variants.filter((v) => v.active && listPrice(v, region) > 0).sort((a, b) => a.sort - b.sort);
}

/** Biggest discount among a product's options, for the catalog badge. */
export const bestDiscount = (variants: Priced[], region: Region) => Math.max(0, ...purchasable(variants, region).map((v) => variantDiscount(v, region)));

export function fromPrice(variants: Priced[], region: Region): number | null {
  const prices = purchasable(variants, region).map((v) => variantPrice(v, region));
  return prices.length ? Math.min(...prices) : null;
}

/** The shop is the same for every visitor: a product is listed when it can be bought in at least one currency. */
export const PAY_REGIONS: Region[] = ["RU", "TM"];
export function sellable<T extends { product_variants: Priced[] }>(products: T[]): T[] {
  return products.filter((p) => PAY_REGIONS.some((r) => fromPrice(p.product_variants, r) !== null));
}

/** Currency a product page opens in: the visitor's own when the product is sold in it, else the other one. */
export function payRegion(variants: Priced[], preferred: Region): Region {
  return fromPrice(variants, preferred) !== null ? preferred : (PAY_REGIONS.find((r) => fromPrice(variants, r) !== null) ?? preferred);
}

/** Whole amount the buyer still has to top up before this price is affordable; 0 means the balance covers it. */
export const shortfall = (price: number | string, balance: number | string) => Math.max(0, Math.ceil(Number(price) - Number(balance)));

export const exchangeReceive = (amount: number, rate: number) => (amount > 0 && rate > 0 ? Math.round(amount * rate * 100) / 100 : 0);

export function exchangeAmountError(amount: number, limits: { min_amount: number; max_amount: number | null }): "bad" | "min" | "max" | null {
  if (!(amount > 0)) return "bad";
  if (amount < Number(limits.min_amount)) return "min";
  if (limits.max_amount !== null && amount > Number(limits.max_amount)) return "max";
  return null;
}

export const pairSide = (code: string, chain = "") => (chain ? `${code} (${chain})` : code);
export const pairLabel = (r: { from_code: string; to_code: string; chain: string }) => `${pairSide(r.from_code, r.chain)} → ${r.to_code}`;

/** Informational USDT price: the TMT price divided by the admin's rate. Null when either is missing; nothing is charged in USDT. */
export function usdtPrice(tmt: number, tmtPerUsdt: number): number | null {
  return tmt > 0 && tmtPerUsdt > 0 ? Math.round((tmt / tmtPerUsdt) * 100) / 100 : null;
}

/** Banner links are typed by an admin: only an in-site path or an https address is followed. */
export function safeBannerLink(link: string): string {
  const v = link.trim();
  return /^https:\/\/\S+$/.test(v) || /^\/(?!\/)\S*$/.test(v) ? v : "";
}
