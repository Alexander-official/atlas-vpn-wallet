import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Clock3, Zap } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { categoryKey, money, ProductImage, useProducts, usdtLabel, useUsdtRate } from "@/components/Catalog";
import { errKey, useT } from "@/lib/i18n";
import { useIsAdmin, useProfile, useSession } from "@/lib/auth";
import { currencyForRegion, useRegion, type Region } from "@/lib/region";
import { categoryOf, listPrice, PAY_REGIONS, payRegion, purchasable, shopText, shortfall, variantDiscount, variantPrice } from "@/lib/shop";
import { notifyEvent } from "@/lib/notify.functions";

export const Route = createFileRoute("/product/$id")({
  head: () => ({ meta: [{ title: "ShopZara — shop" }, { name: "description", content: "Subscriptions, accounts and game currency at ShopZara." }, { property: "og:title", content: "ShopZara — shop" }, { property: "og:description", content: "Subscriptions, accounts and game currency at ShopZara." }, { property: "og:type", content: "product" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ProductPage,
});

function ProductPage() {
  const { id } = Route.useParams();
  const { t, lang } = useT();
  const { region } = useRegion();
  const [pay, setPay] = useState<Region | null>(null);
  const { session, ready } = useSession();
  const userId = session?.user.id;
  const { data: isAdmin } = useIsAdmin(userId);
  const { data: profile } = useProfile(userId);
  const { data: products, isLoading } = useProducts();
  const usdtRate = useUsdtRate();
  const { data: stock } = useQuery({
    queryKey: ["stockCounts"],
    refetchInterval: 30000,
    queryFn: async () => Object.fromEntries(((await supabase.rpc("product_stock_counts")).data ?? []).map((x) => [x.variant_id, Number(x.available)])),
  });
  const qc = useQueryClient();
  const navigate = useNavigate();
  const notify = useServerFn(notifyEvent);
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const product = products?.find((p) => p.id === id);
  // The country choice only picks the default currency here; the buyer can pay in either one.
  const selectedRegion = pay ?? payRegion(product?.product_variants ?? [], region ?? "RU");
  const currency = currencyForRegion(selectedRegion);
  const payOptions = PAY_REGIONS.filter((r) => purchasable(product?.product_variants ?? [], r).length > 0);
  const variants = product ? purchasable(product.product_variants, selectedRegion) : [];
  const variant = variants.find((v) => v.id === picked) ?? variants[0];

  const buy = useMutation({
    mutationFn: async () => {
      if (!variant) throw new Error("not_available");
      const { data: orderId, error } = await supabase.rpc("buy_product", { p_variant: variant.id, p_currency: currency, p_note: note });
      if (error) throw error;
      notify({ data: { kind: "order", id: orderId } }).catch(() => {});
      const { data: order } = await supabase.from("orders").select("status").eq("id", orderId).single();
      return order?.status === "delivered";
    },
    onSuccess: (instant) => {
      toast.success(t(instant ? "orderDoneInstant" : "orderDoneManual"));
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["stockCounts"] });
      navigate({ to: "/dashboard", hash: "orders" });
    },
    onError: (e) => {
      const k = errKey(e);
      if (k === "err_insufficient_balance" && variant) {
        // The server is the judge of the balance: when it says no, take the buyer straight to top-up.
        toast.error(t("needTopup"));
        qc.invalidateQueries({ queryKey: ["profile"] });
        navigate({ to: "/dashboard", search: { cur: currency, amount: Math.max(1, shortfall(variantPrice(variant, selectedRegion), balance)) }, hash: "topup" });
        return;
      }
      toast.error(k ? t(k) : t("err_not_available"));
    },
  });

  const back = <Link to="/" hash="shop" className="inline-flex min-h-11 items-center gap-2 rounded-xl text-sm font-medium text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" />{t("shopBack")}</Link>;
  if (isLoading) return <main className="mx-auto max-w-5xl px-4 py-10"><div className="glass-card h-96 animate-pulse rounded-[28px]" /></main>;
  if (!product) return <main className="mx-auto max-w-5xl px-4 py-10">{back}<p className="mt-6 rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">{t("shopNotFound")}</p></main>;

  const title = shopText(product.translations, lang, "title", product.title, true);
  const desc = shopText(product.translations, lang, "description", product.description);
  const badge = shopText(product.translations, lang, "badge", product.badge);
  const noteLabel = shopText(product.translations, lang, "note", product.note_label);
  const balance = Number((currency === "rub" ? profile?.balance_rub : profile?.balance_tmt) ?? 0);
  const need = profile && variant ? shortfall(variantPrice(variant, selectedRegion), balance) : 0;
  const inStock = variant ? (stock?.[variant.id] ?? 0) > 0 : false;

  return (
    <main className="hero-aurora">
      <div className="mx-auto max-w-5xl px-3 pb-24 pt-12 sm:px-4 sm:pb-12 sm:pt-20">
      {back}
      <div className="mt-4 grid gap-5 md:grid-cols-[1fr_1.05fr] md:gap-8">
        <ProductImage url={product.image_url} title={title} color={product.color} eager className="glass-card aspect-[4/3] rounded-[28px] md:sticky md:top-24 md:self-start" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">{t(categoryKey(categoryOf(product.category)))}</span>
            {badge && <span className="rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-primary-foreground" style={{ background: product.color || "var(--primary)" }}>{badge}</span>}
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
          {desc && <p className="mt-4 whitespace-pre-line text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">{desc}</p>}

          <div className="glass-card mt-6 rounded-[24px] p-4 sm:p-5">
            {variants.length === 0 ? <p className="text-sm text-muted-foreground">{t("shopUnavailable")}</p> : (
              <form onSubmit={(e) => { e.preventDefault(); buy.mutate(); }}>
                {payOptions.length > 1 && (
                  <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{t("shopPayIn")}</span>
                    <div className="flex rounded-full border border-border bg-secondary/40 p-1" role="radiogroup" aria-label={t("shopPayIn")}>
                      {payOptions.map((r) => (
                        <button key={r} type="button" role="radio" aria-checked={r === selectedRegion} onClick={() => setPay(r)} className={`min-h-9 rounded-full px-4 text-sm font-semibold transition-colors ${r === selectedRegion ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{r === "RU" ? "₽ RUB" : "TMT"}</button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{t("shopChoose")}</div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t("shopChoose")}>
                  {variants.map((v) => {
                    const on = v.id === variant?.id;
                    return (
                      <button key={v.id} type="button" role="radio" aria-checked={on} onClick={() => setPicked(v.id)} className={`grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${on ? "border-primary bg-primary/10" : "border-border bg-secondary/30 hover:border-primary/40"}`}>
                        <span className="min-w-0 text-sm font-semibold">{shopText(v.translations, lang, "label", v.label, true)}</span>
                        <span className="text-right">
                          {variantDiscount(v, selectedRegion) > 0 && (
                            <span className="mb-0.5 flex items-center justify-end gap-1.5 text-xs">
                              <s className="text-muted-foreground">{money(listPrice(v, selectedRegion), currency)}</s>
                              <b className="rounded-full bg-destructive px-1.5 py-0.5 text-[10px] text-white">−{variantDiscount(v, selectedRegion)}%</b>
                            </span>
                          )}
                          <span className="block font-display text-base font-bold">{money(variantPrice(v, selectedRegion), currency)}</span>
                          {usdtLabel(variantPrice(v, "TM"), usdtRate) && <span className="block text-[11px] font-medium text-muted-foreground">{usdtLabel(variantPrice(v, "TM"), usdtRate)}</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
                  {inStock ? <Zap className="mt-0.5 h-4 w-4 shrink-0 text-signal" /> : <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />}
                  {t(inStock ? "shopInstant" : "shopManual")}
                </p>
                {product.needs_note && (
                  <label className="mt-4 block text-sm font-medium">
                    {noteLabel}
                    <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} required className="mt-2 w-full rounded-2xl border border-input bg-background/60 px-4 py-3 text-base outline-hidden focus:border-primary/60" />
                  </label>
                )}
                {!ready ? null : isAdmin ? null : session && need > 0 ? (
                  <>
                    <p role="status" className="mt-5 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm leading-6">{t("needTopup")} <b className="whitespace-nowrap">{t("needMore")}: {money(need, currency)}</b></p>
                    <Link to="/dashboard" search={{ cur: currency, amount: need }} hash="topup" className="primary-button mt-3 grid min-h-12 w-full place-items-center rounded-2xl px-5 text-center text-sm font-semibold">{t("shopTopup")} · {money(need, currency)}</Link>
                    <div className="mt-3 text-xs text-muted-foreground">{t("shopBalance")}: <b className="text-foreground">{money(balance, currency)}</b></div>
                  </>
                ) : session ? (
                  <>
                    <button disabled={buy.isPending} className="primary-button mt-5 min-h-12 w-full rounded-2xl px-5 text-sm font-semibold disabled:opacity-50">
                      {t("buy")}{variant ? ` · ${money(variantPrice(variant, selectedRegion), currency)}` : ""}
                    </button>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>{t("shopBalance")}: <b className="text-foreground">{money(balance, currency)}</b></span>
                      <Link to="/dashboard" hash="topup" className="font-semibold text-primary hover:underline">{t("shopTopup")}</Link>
                    </div>
                  </>
                ) : (
                  <Link to="/auth" className="primary-button mt-5 grid min-h-12 w-full place-items-center rounded-2xl px-5 text-sm font-semibold">{t("shopLogin")}</Link>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
      </div>
    </main>
  );
}
