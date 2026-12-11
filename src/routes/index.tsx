import { createFileRoute, Link } from "@tanstack/react-router";
import { PlansGrid } from "@/components/Plans";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ShopZara — fast, private VPN" },
      { name: "description", content: "VPN plans from 199₽ / 150 TMT a month. 80 GB monthly, Telegram support." },
      { property: "og:title", content: "ShopZara — fast, private VPN" },
      { property: "og:description", content: "VPN plans from 199₽ / 150 TMT a month. 80 GB monthly, Telegram support." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { t } = useT();
  const { session } = useSession();
  const target = session ? "/dashboard" : "/auth";
  return (
    <main>
      <section className="relative border-b border-border">
        <div className="grid-bg absolute inset-0" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-16 sm:pt-24 lg:grid-cols-[1.3fr_1fr] lg:items-end">
          <div>
            <div className="rise font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">{t("heroTag")}</div>
            <h1 style={{ animationDelay: "120ms" }} className="rise mt-6 font-display text-6xl leading-[0.95] tracking-tight sm:text-8xl">
              {t("heroTitle").split(" ").slice(0, -1).join(" ")}{" "}
              <em className="text-primary">{t("heroTitle").split(" ").slice(-1)}</em>
            </h1>
            <p style={{ animationDelay: "260ms" }} className="rise mt-8 max-w-md text-lg text-muted-foreground">{t("heroSub")}</p>
            <div style={{ animationDelay: "380ms" }} className="rise mt-10 flex flex-wrap items-center gap-3">
              <Link to={target} className="rounded-full bg-ink px-7 py-3.5 font-medium text-ink-foreground transition-colors hover:bg-primary">{t("getStarted")}</Link>
              <a href="https://t.me/arslan_online" target="_blank" rel="noreferrer" className="px-4 py-3 font-mono text-sm underline decoration-primary underline-offset-4">t.me/arslan_online</a>
            </div>
          </div>
          <div style={{ animationDelay: "450ms" }} className="rise"><div className="float rounded-2xl bg-ink p-6 text-ink-foreground shadow-[12px_12px_0_0_var(--primary)]">
            <div className="flex items-center justify-between font-mono text-xs uppercase tracking-widest opacity-60">
              <span>shopzara</span><span>v2ray · xray</span>
            </div>
            <div className="mt-10 flex items-center gap-3">
              <span className="relative flex h-3 w-3"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal opacity-60 motion-reduce:animate-none" /><span className="relative inline-flex h-3 w-3 rounded-full bg-signal" /></span>
              <span className="font-display text-4xl">{t("connected")}</span>
            </div>
            <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-ink-foreground/15 pt-5 font-mono text-sm">
              <div><dt className="text-xs opacity-50">{t("ping")}</dt><dd className="mt-1">24 ms</dd></div>
              <div><dt className="text-xs opacity-50">{t("traffic")}</dt><dd className="mt-1">80 GB</dd></div>
              <div><dt className="text-xs opacity-50">{t("logs")}</dt><dd className="mt-1">0</dd></div>
            </dl>
            <div className="mt-6 flex h-14 items-end gap-1" aria-hidden>
              {Array.from({ length: 28 }, (_, i) => (
                <span key={i} className="bar flex-1 rounded-sm bg-primary/80" style={{ height: `${30 + ((i * 37) % 70)}%`, animationDelay: `${(i % 7) * 120}ms` }} />
              ))}
            </div>
          </div></div>
        </div>
        <div className="relative mx-auto flex max-w-6xl flex-wrap gap-x-10 gap-y-2 border-t border-border px-4 py-5 font-mono text-xs uppercase tracking-widest text-muted-foreground">
          <span>01 — {t("feat1")}</span><span>02 — {t("feat2")}</span><span>03 — {t("feat3")}</span>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="mb-10 font-display text-5xl">{t("plans")}</h2>
        <PlansGrid renderAction={() => (
          <Link to={target} className="block rounded-full bg-primary py-2.5 text-center text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85">{t("buy")}</Link>
        )} />
      </section>
    </main>
  );
}
