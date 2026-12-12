import { useT } from "@/lib/i18n";

const APPS = [
  { os: "Android", name: "Hiddify", url: "https://play.google.com/store/apps/details?id=app.hiddify.com" },
  { os: "iPhone", name: "Streisand", url: "https://apps.apple.com/app/streisand/id6450534064" },
  { os: "Windows", name: "Hiddify", url: "https://github.com/hiddify/hiddify-app/releases" },
  { os: "macOS", name: "Hiddify", url: "https://github.com/hiddify/hiddify-app/releases" },
];

export function ConnectHelp() {
  const { t } = useT();
  return (
    <details className="group mt-4 rounded-2xl border border-border bg-secondary/30 px-4 py-3">
      <summary className="cursor-pointer list-none text-sm font-medium text-primary">{t("guide")} <span className="inline-block transition-transform group-open:rotate-90">›</span></summary>
      <ol className="mt-3 space-y-1.5 text-sm text-muted-foreground">
        {(["step1", "step2", "step3"] as const).map((k, i) => <li key={k}><span className="font-mono text-primary">0{i + 1}</span> {t(k)}</li>)}
      </ol>
      <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {APPS.map((a) => (
          <a key={a.os} href={a.url} target="_blank" rel="noreferrer" className="rounded-lg border border-border px-3 py-2 text-sm hover:border-primary">
            <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{a.os}</div>
            <div className="font-medium">{a.name}</div>
          </a>
        ))}
      </div>
    </details>
  );
}
