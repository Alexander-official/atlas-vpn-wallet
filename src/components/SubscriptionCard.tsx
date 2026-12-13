import { Link } from "@tanstack/react-router";
import { CalendarDays, Check, Copy, Headphones, Hourglass, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/lib/i18n";
import { subscriptionDisplay } from "@/lib/subscription-display";
import type { Tables } from "@/integrations/supabase/types";
import { ConnectHelp } from "./ConnectHelp";
import { usePlans, usePlanTitle } from "./Plans";

export function SubscriptionCard({ subscription: s, featured = false }: { subscription: Tables<"subscriptions">; featured?: boolean }) {
  const { t, lang } = useT();
  const { data: plans } = usePlans();
  const planTitle = usePlanTitle();
  const plan = plans?.find((p) => p.id === s.plan_id);
  const title = plan ? planTitle(plan) : /^\d+$/.test(s.plan_title) ? `${s.plan_title} ${t("month")}` : s.plan_title;
  const { state, daysLeft } = subscriptionDisplay(s.expires_at, s.config);
  const date = new Date(s.expires_at).toLocaleDateString(lang === "tk" ? "tk-TM" : lang, { day: "numeric", month: "short", year: "numeric" });
  const copy = async () => {
    try { await navigator.clipboard.writeText(s.config ?? ""); toast.success(t("copied")); }
    catch { toast.error(t("copyFailed")); }
  };
  return (
    <article data-testid="subscription-card" className={`glass-card relative overflow-hidden rounded-[28px] p-5 sm:p-8 ${featured ? "border-primary/35" : ""}`}>
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" aria-hidden />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-primary/20 bg-primary/10 text-primary"><ShieldCheck className="h-6 w-6" /></span>
          <div className="min-w-0"><p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">ShopZara / VPN</p><h3 className="mt-1 break-words font-display text-2xl font-bold tracking-tight">{title}</h3></div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          {s.is_gift && <span className="rounded-full bg-primary/10 px-3 py-2 text-primary">{t("gift")}</span>}
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-2 ${state === "active" ? "bg-signal/10 text-signal" : "bg-secondary text-muted-foreground"}`}>
            {state === "active" ? <Check className="h-3.5 w-3.5" /> : <Hourglass className="h-3.5 w-3.5" />}
            {t(state === "active" ? "vpnActive" : state === "expired" ? "vpnExpired" : "pending")}
          </span>
        </div>
      </div>
      <div className="relative mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-border bg-background/30 p-4 sm:grid-cols-3 sm:p-5">
        <div><p className="text-xs text-muted-foreground">{t("vpnDaysLeft")}</p><p className="mt-2 font-display text-3xl font-semibold">{daysLeft}<span className="ml-2 text-xs font-normal text-muted-foreground">{t("days")}</span></p></div>
        <div><p className="text-xs text-muted-foreground">{t("vpnQuota")}</p><p className="mt-2 font-display text-3xl font-semibold">{s.traffic_gb_month}<span className="ml-2 text-xs font-normal text-muted-foreground">GB</span></p></div>
        <div className="col-span-2 border-t border-border pt-3 sm:col-span-1 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0"><p className="flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />{t("vpnExpires")}</p><p className="mt-2 text-sm font-semibold sm:mt-3">{date}</p></div>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">{t("vpnQuotaHint")}</p>
      {s.config ? (
        <div className="relative mt-6">
          <div className="mb-3 flex flex-col gap-1"><label htmlFor={`vpn-link-${s.id}`} className="text-sm font-semibold">{t("vpnLink")}</label><p className="text-xs text-muted-foreground">{t("vpnLinkHint")}</p></div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input id={`vpn-link-${s.id}`} readOnly value={s.config} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-xl border border-border bg-background/50 px-4 py-3.5 font-mono text-xs text-muted-foreground focus:outline-2 focus:outline-ring" />
            <button type="button" onClick={copy} className="primary-button inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"><Copy className="h-4 w-4" />{t("vpnCopyLink")}</button>
          </div>
          <ConnectHelp defaultOpen={featured && state === "active"} />
        </div>
      ) : <div role="status" className="mt-6 flex items-start gap-3 rounded-2xl border border-border bg-secondary/30 p-4"><Hourglass className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><div><p className="text-sm font-semibold">{t("configPending")}</p><p className="mt-1 text-xs leading-6 text-muted-foreground">{t("vpnKeyHint")}</p></div></div>}
      <div className="mt-5 flex flex-col gap-2 border-t border-border pt-4 text-xs sm:flex-row sm:items-center sm:justify-between"><p className="text-muted-foreground">{t("vpnHelp")}</p><Link to="/support" className="inline-flex min-h-10 items-center gap-2 font-semibold text-primary hover:underline"><Headphones className="h-4 w-4" />{t("support")}</Link></div>
    </article>
  );
}