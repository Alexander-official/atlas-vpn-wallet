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

type Priced = { price_rub: number; price_tmt: number; active: boolean; sort: number };
export const variantPrice = (v: Pick<Priced, "price_rub" | "price_tmt">, region: Region) => Number(region === "TM" ? v.price_tmt : v.price_rub);

/** Options without a price in the visitor's currency cannot be bought there, so they are hidden. */
export function purchasable<T extends Priced>(variants: T[], region: Region): T[] {
  return variants.filter((v) => v.active && variantPrice(v, region) > 0).sort((a, b) => a.sort - b.sort);
}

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

export const exchangeReceive = (amount: number, rate: number) => (amount > 0 && rate > 0 ? Math.round(amount * rate * 100) / 100 : 0);

export function exchangeAmountError(amount: number, limits: { min_amount: number; max_amount: number | null }): "bad" | "min" | "max" | null {
  if (!(amount > 0)) return "bad";
  if (amount < Number(limits.min_amount)) return "min";
  if (limits.max_amount !== null && amount > Number(limits.max_amount)) return "max";
  return null;
}

export const pairSide = (code: string, chain = "") => (chain ? `${code} (${chain})` : code);
export const pairLabel = (r: { from_code: string; to_code: string; chain: string }) => `${pairSide(r.from_code, r.chain)} → ${r.to_code}`;
