import { useState } from "react";
import { ArrowUpRight, ChevronDown, Download, Layers, Power } from "lucide-react";
import { useT } from "@/lib/i18n";

const APPS = [
  { os: "Android", name: "Hiddify", url: "https://play.google.com/store/apps/details?id=app.hiddify.com" },
  { os: "iPhone", name: "Streisand", url: "https://apps.apple.com/app/streisand/id6450534064" },
  { os: "Windows", name: "Hiddify", url: "https://github.com/hiddify/hiddify-app/releases" },
  { os: "macOS", name: "Hiddify", url: "https://github.com/hiddify/hiddify-app/releases" },
];

export function ConnectHelp({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const { t } = useT();
  const [device, setDevice] = useState("Android");
  const app = APPS.find((a) => a.os === device) ?? APPS[0]!;
  return (
    <details open={defaultOpen} className="group mt-6 border-t border-border pt-5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl py-2 font-semibold focus-visible:outline-2 focus-visible:outline-ring">
        <span>{t("guide")}</span><ChevronDown className="h-5 w-5 shrink-0 text-primary transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="mt-4">
        <p className="mb-3 text-xs font-medium text-muted-foreground">{t("vpnChooseDevice")}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label={t("vpnChooseDevice")}>
        {APPS.map((a) => (
          <button key={a.os} type="button" aria-pressed={device === a.os} onClick={() => setDevice(a.os)} className={`rounded-xl border px-3 py-3 text-left text-sm transition-colors ${device === a.os ? "border-primary/60 bg-primary/10 text-primary" : "border-border bg-secondary/30 text-muted-foreground hover:border-primary/40"}`}>
            <span className="block font-semibold">{a.os}</span><span className="mt-1 block text-xs">{a.name}</span>
          </button>
        ))}
        </div>
        <ol className="mt-5 grid gap-3 lg:grid-cols-3">
          {([
            { icon: Download, title: "vpnInstall", hint: "vpnInstallHint" },
            { icon: Layers, title: "vpnImport", hint: "vpnImportHint" },
            { icon: Power, title: "vpnConnect", hint: "vpnConnectHint" },
          ] as const).map((step, i) => (
            <li key={step.title} className="rounded-2xl border border-border bg-background/35 p-4">
              <div className="mb-4 flex items-center justify-between"><step.icon className="h-5 w-5 text-primary" /><span className="font-mono text-xs text-muted-foreground">0{i + 1}</span></div>
              <h4 className="text-sm font-semibold">{t(step.title)}</h4>
              <p className="mt-2 text-xs leading-6 text-muted-foreground">{t(step.hint)}</p>
              {i === 0 && <a href={app.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary hover:underline">{t("vpnInstall")} · {app.name}<ArrowUpRight className="h-4 w-4" /></a>}
            </li>
          ))}
        </ol>
      </div>
    </details>
  );
}
