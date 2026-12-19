import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getProductImageUrls } from "@/lib/shop.functions";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useT, type Key } from "@/lib/i18n";
import { currencyForRegion, useRegion } from "@/lib/region";
import { bestDiscount, CATEGORIES, categoryOf, fromPrice, listPrice, PAY_REGIONS, purchasable, sellable, shopText, usdtPrice, variantPrice, type Category } from "@/lib/shop";
import { money } from "@/lib/currency";

export { money } from "@/lib/currency";

export type Variant = Tables<"product_variants">;
export type Product = Tables<"products"> & { product_variants: Variant[]; image_url: string | null };

/** Admin-only: signs any product image, including hidden products. Visitors get links from getProductImageUrls. */
export async function signProductImages(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data } = await supabase.storage.from("product-images").createSignedUrls(paths, 3600);
  return Object.fromEntries((data ?? []).flatMap((x) => (x.path && x.signedUrl ? [[x.path, x.signedUrl]] : [])));
}

/** Signed image links last an hour, so the list is refreshed well before they expire. */
export function useProducts() {
  const imageUrls = useServerFn(getProductImageUrls);
  return useQuery({
    queryKey: ["products"],
    staleTime: 20 * 60 * 1000,
    refetchInterval: 20 * 60 * 1000,
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase.from("products").select("*, product_variants(*)").eq("active", true).order("sort").order("id");
      if (error) throw error;
      const urls = await imageUrls().catch((): Record<string, string> => ({}));
      return data.map((p) => ({ ...p, image_url: p.image_path ? (urls[p.image_path] ?? null) : null }));
    },
  });
}

export const USDT_RATE_KEY = ["usdtRate"];
/** TMT per 1 USDT for the informational USDT price; 0 hides it. */
export function useUsdtRate(): number {
  const { data } = useQuery({
    queryKey: USDT_RATE_KEY,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data } = await supabase.from("site_settings").select("enabled,value").eq("key", "usdt_tmt_rate").maybeSingle();
      return data?.enabled ? Number(data.value ?? 0) : 0;
    },
  });
  return data ?? 0;
}
export const usdtLabel = (tmt: number | null, rate: number) => { const v = usdtPrice(tmt ?? 0, rate); return v === null ? null : `≈ ${v} USDT`; };

export const categoryKey = (c: Category): Key => `cat_${c}`;

export function ProductImage({ url, title, color, className = "", eager = false }: { url: string | null; title: string; color: string; className?: string; eager?: boolean }) {
  return (
    <div className={`relative overflow-hidden bg-secondary/50 ${className}`} style={{ ["--accent-c" as string]: color || "var(--primary)" }}>
      {url ? (
        <img src={url} alt={title} width={640} height={480} loading={eager ? "eager" : "lazy"} {...(eager ? { fetchPriority: "high" as const } : {})} className="h-full w-full object-cover" />
      ) : (
        <div className="product-fallback grid h-full w-full place-items-center font-display text-5xl font-bold" aria-hidden>{title.trim().charAt(0).toUpperCase()}</div>
      )}
    </div>
  );
}

export function CatalogGrid({ category, onCategory }: { category: string | undefined; onCategory: (c: Category | undefined) => void }) {
  const { t, lang } = useT();
  const { region } = useRegion();
  const selectedRegion = region ?? "RU";
  const { data: products, isLoading } = useProducts();
  const usdtRate = useUsdtRate();
  const all = sellable(products ?? []);
  const present = CATEGORIES.filter((c) => all.some((p) => categoryOf(p.category) === c));
  const active = present.find((c) => c === category);
  const list = active ? all.filter((p) => categoryOf(p.category) === active) : all;
  const chip = (on: boolean) => `min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"}`;

  if (isLoading) return <div className="grid grid-cols-3 gap-1.5 sm:gap-3 lg:grid-cols-5">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-32 animate-pulse rounded-xl border border-border bg-card sm:h-64 sm:rounded-2xl" />)}</div>;
  if (!all.length) return <p className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">{t("shopEmpty")}</p>;
  return (
    <div>
      {present.length > 1 && (
        <div className="mb-5 flex gap-2 overflow-x-auto pb-1" role="group" aria-label={t("shop")}>
          <button type="button" aria-pressed={!active} onClick={() => onCategory(undefined)} className={chip(!active)}>{t("catAll")}</button>
          {present.map((c) => <button key={c} type="button" aria-pressed={active === c} onClick={() => onCategory(c)} className={chip(active === c)}>{t(categoryKey(c))}</button>)}
        </div>
      )}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-3 lg:grid-cols-5">
        {list.map((p) => {
          const title = shopText(p.translations, lang, "title", p.title, true);
          const desc = shopText(p.translations, lang, "description", p.description);
          const badge = shopText(p.translations, lang, "badge", p.badge);
          const prices = [selectedRegion, ...PAY_REGIONS.filter((r) => r !== selectedRegion)].flatMap((r) => { const v = fromPrice(p.product_variants, r); return v === null ? [] : [money(v, currencyForRegion(r))]; });
          const usdt = usdtLabel(fromPrice(p.product_variants, "TM"), usdtRate);
          const payR = fromPrice(p.product_variants, selectedRegion) === null ? (PAY_REGIONS.find((r) => r !== selectedRegion) ?? selectedRegion) : selectedRegion;
          const cheapest = purchasable(p.product_variants, payR).sort((x, y) => variantPrice(x, payR) - variantPrice(y, payR))[0];
          const old = cheapest && listPrice(cheapest, payR) > variantPrice(cheapest, payR) ? money(listPrice(cheapest, payR), currencyForRegion(payR)) : null;
          const off = bestDiscount(p.product_variants, fromPrice(p.product_variants, selectedRegion) === null ? (PAY_REGIONS.find((r) => r !== selectedRegion) ?? selectedRegion) : selectedRegion);
          return (
            <Link key={p.id} to="/product/$id" params={{ id: p.id }} className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-primary/40 sm:rounded-2xl">
              <div className="relative">
                <ProductImage url={p.image_url} title={title} color={p.color} className="aspect-[16/10] sm:aspect-[4/3]" />
                {off > 0 && <span className="absolute right-1 top-1 rounded-full bg-primary px-1 py-0.5 text-[8px] font-bold text-primary-foreground sm:right-2 sm:top-2 sm:px-2 sm:py-0.5 sm:text-[11px]">−{off}%</span>}
                {badge && <span className="absolute left-1 top-1 max-w-[70%] truncate rounded-full px-1 py-0.5 text-[7px] font-bold uppercase tracking-wide text-primary-foreground sm:left-2 sm:top-2 sm:px-2 sm:text-[10px]" style={{ background: p.color || "var(--primary)" }}>{badge}</span>}
              </div>
              <div className="flex flex-1 flex-col p-1.5 sm:p-3">
                <h3 className="line-clamp-2 text-[11px] font-semibold leading-[14px] sm:text-sm sm:leading-5">{title}</h3>
                <div className="hidden truncate text-xs text-muted-foreground sm:block">{t(categoryKey(categoryOf(p.category)))}</div>
                <div className="mt-1 flex-1 sm:mt-2">
                  <span className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
                    <span className="truncate font-display text-[12px] font-bold tracking-tight text-primary sm:text-base">{prices[0]}</span>
                    {old && <span className="truncate text-[9px] text-muted-foreground line-through sm:text-xs">{old}</span>}
                  </span>
                  {(prices[1] || usdt) && <span className="block truncate text-[9px] font-medium leading-3 text-muted-foreground sm:text-[11px] sm:leading-4">{[prices[1], usdt].filter(Boolean).join(" · ")}</span>}
                </div>
                <span className="primary-button mt-2.5 hidden min-h-9 place-items-center rounded-lg text-xs font-semibold sm:grid">{t("buy")}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
