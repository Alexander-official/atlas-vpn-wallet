import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { CatalogGrid } from "@/components/Catalog";
import { ArrowLeftRight, Gauge, Headphones, ShieldCheck, Zap } from "lucide-react";
import { PlansGrid } from "@/components/Plans";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/auth";
import { BrandMark } from "@/components/BrandMark";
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

function Index() {
  const { t } = useT();
  const { session } = useSession();
  const { cat } = Route.useSearch();
  const navigate = Route.useNavigate();
  const target = session ? "/dashboard" : "/auth";
  const words = t("heroTitle").split(" ");
  return (
    <main className="overflow-hidden">
      <Banners />
      <section className="hero-aurora relative border-b border-border/70">
        <div className="relative mx-auto grid max-w-6xl gap-14 px-4 pb-16 pt-14 sm:pb-24 sm:pt-20 lg:grid-cols-[1.05fr_.95fr] lg:items-center">
          <div>
            <div className="rise inline-flex items-center gap-2 rounded-full border border-border bg-secondary/45 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground backdrop-blur-xl">
              <span className="h-2 w-2 rounded-full bg-signal shadow-[0_0_12px_var(--signal)]" />{t("heroTag")}
            </div>
            <h1 style={{ animationDelay: "100ms" }} className="rise mt-7 max-w-2xl font-display text-5xl font-bold leading-[1.02] tracking-[-0.055em] sm:text-7xl">
              {words.slice(0, -1).join(" ")} <span className="text-gradient">{words.slice(-1)}</span>
            </h1>
            <p style={{ animationDelay: "220ms" }} className="rise mt-6 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">{t("heroSub")}</p>
            <div style={{ animationDelay: "340ms" }} className="rise mt-9 flex flex-wrap items-center gap-3">
              <Link to={target} className="primary-button rounded-2xl px-6 py-3.5 font-semibold">{t("getStarted")}</Link>
              <a href="https://t.me/shopzara0" target="_blank" rel="noreferrer" className="rounded-2xl border border-border bg-secondary/40 px-5 py-3.5 font-mono text-sm text-foreground transition-colors hover:border-primary/40 hover:text-primary">@shopzara0</a>
            </div>
          </div>

          <div style={{ animationDelay: "280ms" }} className="rise relative mx-auto w-full max-w-md lg:mx-0">
            <div className="absolute -inset-8 rounded-full bg-primary/10 blur-3xl" aria-hidden />
            <div className="glass-card float relative overflow-hidden rounded-[30px] p-6 sm:p-7">
              <div className="card-sheen" aria-hidden />
              <div className="relative flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                <span>ShopZara / VPN</span><span>VLESS · XRAY</span>
              </div>
              <div className="relative mt-9 flex items-center gap-4">
                <BrandMark className="h-14 w-14 rounded-2xl border border-border/60" />
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-signal"><span className="h-2 w-2 rounded-full bg-signal" />{t("connected")}</div>
                  <div className="mt-1 font-display text-2xl font-bold tracking-tight">ShopZara Premium</div>
                </div>
              </div>
              <div className="relative mt-8 grid grid-cols-3 gap-3 border-y border-border py-5">
                <div><div className="text-[11px] text-muted-foreground">{t("ping")}</div><div className="mt-1.5 font-mono text-lg font-medium">24 <span className="text-xs text-muted-foreground">ms</span></div></div>
                <div className="border-x border-border px-3"><div className="text-[11px] text-muted-foreground">{t("traffic")}</div><div className="mt-1.5 font-mono text-lg font-medium">80 <span className="text-xs text-muted-foreground">GB</span></div></div>
                <div className="pl-2"><div className="text-[11px] text-muted-foreground">{t("logs")}</div><div className="mt-1.5 font-mono text-lg font-medium">0</div></div>
              </div>
              <div className="relative mt-5 flex h-16 items-end gap-1.5" aria-hidden>
                {Array.from({ length: 24 }, (_, i) => (
                  <span key={i} className="bar flex-1 rounded-full bg-gradient-to-t from-primary/25 to-primary" style={{ height: `${30 + ((i * 37) % 70)}%`, animationDelay: `${(i % 7) * 120}ms` }} />
                ))}
              </div>
            </div>
            <div className="glass-card absolute -bottom-5 -left-3 flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold shadow-xl sm:-left-8">
              <Zap className="h-4 w-4 text-primary" />{t("feat2")}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-3 px-4 py-8 sm:grid-cols-3">
        {[
          { icon: ShieldCheck, label: t("feat1"), n: "01" },
          { icon: Gauge, label: t("feat2"), n: "02" },
          { icon: Headphones, label: t("feat3"), n: "03" },
        ].map((f) => (
          <div key={f.n} className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card/50 p-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><f.icon className="h-5 w-5" /></span>
            <span className="text-sm font-semibold">{f.label}</span><span className="ml-auto font-mono text-[10px] text-muted-foreground">{f.n}</span>
          </div>
        ))}
      </section>

      <section id="shop" className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-10">
        <div className="mb-7">
          <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">ShopZara / {t("shop")}</div>
          <h2 className="mt-2 font-display text-4xl font-bold tracking-tight">{t("shop")}</h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{t("shopSub")}</p>
        </div>
        <CatalogGrid category={cat} onCategory={(next) => navigate({ to: ".", search: next ? { cat: next } : {}, resetScroll: false, replace: true })} />
        <Link to="/exchange" className="glass-card mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-[28px] p-5 transition-transform duration-300 hover:-translate-y-1 sm:p-6">
          <span className="min-w-0"><span className="block font-display text-xl font-bold tracking-tight">{t("exchange")}</span><span className="mt-1 block text-sm leading-5 text-muted-foreground">{t("exchangeSub")}</span></span>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><ArrowLeftRight className="h-5 w-5" /></span>
        </Link>
      </section>

      <section id="plans" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-24 pt-12">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div><div className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">ShopZara / VPN</div><h2 className="mt-2 font-display text-4xl font-bold tracking-tight">{t("plans")}</h2></div>
          <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex"><span className="h-2 w-2 rounded-full bg-signal" />{t("connected")}</div>
        </div>
        <PlansGrid renderAction={() => (
          <Link to={target} className="primary-button block rounded-2xl py-3 text-center text-sm font-semibold">{t("buy")}</Link>
        )} />
      </section>
    </main>
  );
}
