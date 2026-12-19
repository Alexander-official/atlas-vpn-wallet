import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { CatalogGrid, categoryKey, useProducts } from "@/components/Catalog";
import { ArrowLeftRight, ArrowRight, CreditCard, Gamepad2, Headphones, LayoutGrid, Music, ShieldCheck, Sparkles, Star, Tv, Users, Zap, type LucideIcon } from "lucide-react";
import { bestDiscount, CATEGORIES, categoryOf, PAY_REGIONS, sellable, type Category } from "@/lib/shop";
import heroImage from "@/assets/home-hero.jpg.asset.json";
import { PlansGrid } from "@/components/Plans";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/auth";
import { Banners } from "@/components/Banners";

export const Route = createFileRoute("/")({
  validateSearch: z.object({ cat: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "ShopZara — VPN, subscriptions and game currency" },
      { name: "description", content: "VPN plans from 199₽ / 150 TMT a month, subscriptions to popular services, game currency and currency exchange. Telegram support." },
      { property: "og:title", content: "ShopZara — VPN, subscriptions and game currency" },
      { property: "og:description", content: "VPN plans from 199₽ / 150 TMT a month, subscriptions to popular services, game currency and currency exchange. Telegram support." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const CATEGORY_ICONS: Record<Category, LucideIcon> = { streaming: Tv, music: Music, ai: Sparkles, games: Gamepad2, social: Users, cards: CreditCard, other: LayoutGrid };

function Index() {
  const { t } = useT();
  const { session } = useSession();
  const { cat } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: products } = useProducts();
  const target = session ? "/dashboard" : "/auth";
  const words = t("heroTitle").split(" ");
  const all = sellable(products ?? []);
  const present = CATEGORIES.filter((c) => all.some((p) => categoryOf(p.category) === c));
  const maxOff = Math.max(0, ...all.flatMap((p) => PAY_REGIONS.map((r) => bestDiscount(p.product_variants, r))));
  const tile = "group flex min-w-0 flex-col items-center gap-2 rounded-2xl border border-border bg-card p-2.5 text-center transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-primary/40 sm:p-3";
  const tileIcon = "grid h-12 w-12 place-items-center rounded-xl bg-stage text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:h-14 sm:w-14";
  const tileLabel = "w-full truncate text-xs font-semibold sm:text-sm";
  const heading = "font-display text-xl font-bold tracking-tight sm:text-2xl";
  return (
    <main className="overflow-hidden">
      <Banners />
      <section className="relative isolate overflow-hidden bg-stage text-stage-foreground">
        <img src={heroImage.url} alt="" fetchPriority="high" width={1792} height={1008} className="absolute inset-0 -z-10 size-full object-cover object-[72%_center] sm:object-right" />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-stage via-stage/80 to-transparent sm:via-stage/55" aria-hidden />
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-20 lg:py-28">
          <div className="max-w-[68%] sm:max-w-xl">
            <div className="rise font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-stage-foreground/75 sm:text-xs">{t("heroTag")}</div>
            <h1 style={{ animationDelay: "100ms" }} className="rise mt-3 font-display text-[28px] font-bold leading-[1.08] tracking-tight sm:mt-5 sm:text-6xl">
              {words.slice(0, -2).join(" ")} <span className="text-primary">{words.slice(-2).join(" ")}</span>
            </h1>
            <p style={{ animationDelay: "220ms" }} className="rise mt-3 text-sm leading-6 text-stage-foreground/75 sm:mt-5 sm:text-lg sm:leading-7">{t("heroSub")}</p>
            <div style={{ animationDelay: "340ms" }} className="rise mt-6 flex flex-wrap items-center gap-2.5 sm:mt-9 sm:gap-3">
              <a href="#shop" className="primary-button inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold sm:min-h-12 sm:px-6 sm:text-base">{t("goShopping")}<ArrowRight className="h-4 w-4" aria-hidden /></a>
              <a href="#plans" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-stage-foreground/25 bg-stage/60 px-5 text-sm font-semibold text-stage-foreground transition-colors hover:border-primary sm:min-h-12 sm:px-6 sm:text-base"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden />VPN</a>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-5 sm:pt-8">
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5 lg:grid-cols-4">
          {[
            { icon: Zap, label: t("trust1"), sub: t("trust1Sub") },
            { icon: ShieldCheck, label: t("trust2"), sub: t("trust2Sub") },
            { icon: Headphones, label: t("feat3"), sub: t("trust3Sub") },
            { icon: Star, label: t("trust4"), sub: t("trust4Sub") },
          ].map((f) => (
            <div key={f.label} className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-primary/30 bg-primary/10 text-primary"><f.icon className="h-5 w-5" aria-hidden /></span>
              <span className="min-w-0"><span className="block text-xs font-semibold leading-4 sm:text-sm sm:leading-5">{f.label}</span><span className="block text-[11px] leading-4 text-muted-foreground sm:text-xs">{f.sub}</span></span>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-8 sm:pt-12">
        <h2 className={heading}>{t("popularCats")}</h2>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3 lg:grid-cols-9">
          <a href="#plans" className={tile}><span className={tileIcon}><ShieldCheck className="h-6 w-6" aria-hidden /></span><span className={tileLabel}>VPN</span></a>
          {present.map((c) => {
            const Icon = CATEGORY_ICONS[c];
            return <Link key={c} to="/" search={{ cat: c }} hash="shop" className={tile}><span className={tileIcon}><Icon className="h-6 w-6" aria-hidden /></span><span className={tileLabel}>{t(categoryKey(c))}</span></Link>;
          })}
          <Link to="/exchange" className={tile}><span className={tileIcon}><ArrowLeftRight className="h-6 w-6" aria-hidden /></span><span className={tileLabel}>{t("exchange")}</span></Link>
        </div>
      </section>

      <section id="shop" className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-8 sm:pt-12">
        <h2 className={heading}>{t("popularProducts")}</h2>
        <p className="mb-4 mt-1.5 max-w-xl text-sm leading-6 text-muted-foreground">{t("shopSub")}</p>
        <CatalogGrid category={cat} onCategory={(next) => navigate({ to: ".", search: next ? { cat: next } : {}, resetScroll: false, replace: true })} />
      </section>

      {maxOff > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-8 sm:pt-12">
          <div className="relative isolate overflow-hidden rounded-2xl bg-stage p-5 text-stage-foreground sm:p-8">
            <img src={heroImage.url} alt="" loading="lazy" width={1792} height={1008} className="absolute inset-0 -z-10 size-full object-cover object-right opacity-70" />
            <div className="absolute inset-0 -z-10 bg-linear-to-r from-stage via-stage/85 to-transparent" aria-hidden />
            <div className="max-w-[75%] sm:max-w-md">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-primary sm:text-xs">{t("saleTag")}</div>
              <div className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-4xl">{t("saveUpTo").replace("{n}", String(maxOff))}</div>
              <p className="mt-1.5 text-sm leading-6 text-stage-foreground/75">{t("saleSub")}</p>
              <a href="#shop" className="primary-button mt-4 inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-semibold">{t("viewAll")}</a>
            </div>
          </div>
        </section>
      )}

      <section id="plans" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-24 pt-10 sm:pt-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className={heading}>VPN · {t("plans")}</h2>
          <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex"><span className="h-2 w-2 rounded-full bg-signal" />{t("connected")}</div>
        </div>
        <PlansGrid renderAction={() => (
          <Link to={target} className="primary-button block rounded-2xl py-3 text-center text-sm font-semibold">{t("buy")}</Link>
        )} />
      </section>
    </main>
  );
}
