import { createFileRoute, Link } from "@tanstack/react-router";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/guide")({
  head: () => ({
    meta: [
      { title: "How to connect — ShopZara" },
      { name: "description", content: "Set up ShopZara VPN on Android, iPhone, Windows and Mac in three steps." },
      { property: "og:title", content: "How to connect — ShopZara" },
      { property: "og:description", content: "Set up ShopZara VPN on Android, iPhone, Windows and Mac in three steps." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Guide,
});

const APPS = [
  { os: "Android", apps: [
    { name: "Hiddify", url: "https://play.google.com/store/apps/details?id=app.hiddify.com", rec: true },
    { name: "v2rayNG", url: "https://github.com/2dust/v2rayNG/releases" },
  ] },
  { os: "iPhone / iPad", apps: [
    { name: "Streisand", url: "https://apps.apple.com/app/streisand/id6450534064", rec: true },
    { name: "V2Box", url: "https://apps.apple.com/app/v2box-v2ray-client/id6446814690" },
  ] },
  { os: "Windows", apps: [
    { name: "Hiddify", url: "https://github.com/hiddify/hiddify-app/releases", rec: true },
    { name: "v2rayN", url: "https://github.com/2dust/v2rayN/releases" },
  ] },
  { os: "macOS", apps: [
    { name: "Hiddify", url: "https://github.com/hiddify/hiddify-app/releases", rec: true },
    { name: "V2Box", url: "https://apps.apple.com/app/v2box-v2ray-client/id6446814690" },
  ] },
];

function Guide() {
  const { t } = useT();
  return (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="rise font-display text-6xl sm:text-7xl">{t("guide")}</h1>
      <p className="rise mt-4 max-w-lg text-lg text-muted-foreground" style={{ animationDelay: "100ms" }}>{t("guideSub")}</p>
      <ol className="mt-12 grid gap-4 md:grid-cols-3">
        {(["step1", "step2", "step3"] as const).map((k, i) => (
          <li key={k} className="rise rounded-2xl border border-border bg-card p-6" style={{ animationDelay: `${150 + i * 90}ms` }}>
            <div className="font-display text-5xl text-primary">0{i + 1}</div>
            <p className="mt-4">{t(k)}</p>
          </li>
        ))}
      </ol>
      <div className="mt-14 grid gap-4 sm:grid-cols-2">
        {APPS.map((g) => (
          <div key={g.os} className="rounded-2xl border border-border bg-card p-6">
            <div className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{g.os}</div>
            <div className="mt-4 space-y-2">
              {g.apps.map((a) => (
                <a key={a.name} href={a.url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl border border-border px-4 py-3 transition-colors hover:border-primary">
                  <span className="font-medium">{a.name}</span>
                  {a.rec ? <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs text-primary-foreground">{t("recommended")}</span> : <span className="text-muted-foreground">→</span>}
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-12">
        <Link to="/dashboard" className="rounded-full bg-ink px-7 py-3.5 font-medium text-ink-foreground hover:bg-primary">{t("dashboard")} →</Link>
      </div>
    </main>
  );
}
