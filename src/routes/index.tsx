import { createFileRoute, Link } from "@tanstack/react-router";
import { PlansGrid } from "@/components/Plans";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ArslanVPN — fast, private VPN" },
      { name: "description", content: "VPN plans from 199₽ / 150 TMT a month. 80 GB monthly, Telegram support." },
      { property: "og:title", content: "ArslanVPN — fast, private VPN" },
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
      <section className="relative overflow-hidden border-b border-border">
        <div className="grid-bg absolute inset-0 opacity-60" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-4 py-24 sm:py-32">
          <div className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 font-mono text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" /> {t("heroTag")}
          </div>
          <h1 className="mt-6 max-w-3xl font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl">{t("heroTitle")}</h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">{t("heroSub")}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to={target} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">{t("getStarted")} →</Link>
            <a href="https://t.me/arslan_online" target="_blank" rel="noreferrer" className="rounded-full border border-border px-6 py-3 font-semibold">Telegram @arslan_online</a>
          </div>
          <div className="mt-14 flex flex-wrap gap-8 font-mono text-sm text-muted-foreground">
            <span>01 / {t("feat1")}</span><span>02 / {t("feat2")}</span><span>03 / {t("feat3")}</span>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="mb-8 font-display text-3xl font-bold">{t("plans")}</h2>
        <PlansGrid renderAction={() => (
          <Link to={target} className="block rounded-full bg-secondary py-2.5 text-center text-sm font-semibold transition-colors hover:bg-primary hover:text-primary-foreground">{t("buy")}</Link>
        )} />
      </section>
    </main>
  );
}
