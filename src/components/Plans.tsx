import { useEffect } from "react";
import { Check, Globe2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useT, type Lang } from "@/lib/i18n";
import type { Tables } from "@/integrations/supabase/types";
import { currencyForRegion, PLANS_FOCUS_KEY, priceForRegion, useRegion, type Region } from "@/lib/region";

export type Plan = Tables<"plans">;

export function usePlans() {
  return useQuery({
    queryKey: ["plans"],
    queryFn: async () => {
      const { data, error } = await supabase.from("plans").select("*").eq("active", true).order("sort");
      if (error) throw error;
      return data;
    },
  });
}

export type TrField = "title" | "description" | "badge" | "features" | "countries";
export type PlanTr = Partial<Record<Lang, Partial<Record<TrField, string>>>>;

export function planTr(p: Plan): PlanTr {
  const v = p.translations;
  return v && typeof v === "object" && !Array.isArray(v) ? (v as PlanTr) : {};
}

/** Explicitly blank translations stay blank; never borrow another language's copy. */
export function planText(p: Plan, lang: Lang, f: TrField): string {
  const own = planTr(p)[lang]?.[f];
  if (typeof own === "string") return own.trim();
  return lang === "ru" || (f === "title" && /^\d+$/.test(p.title)) ? p[f] : "";
}

/** Lossless is a Turkmenistan feature; Russia keeps the separate whitelist line. */
export function featuresForRegion(features: string, region: Region): string[] {
  return features
    .split("\n")
    .map((feature) => feature.trim())
    .filter((feature) => feature && (region === "TM" || !/lossless/i.test(feature)));
}

export function localizedPlanTitle(p: Plan, lang: Lang, trialLabel: string, monthLabel: string) {
  const own = planTr(p)[lang]?.title?.trim();
  if (p.is_trial) return own || trialLabel;
  const value = own || (lang === "ru" || /^\d+$/.test(p.title) ? p.title : `${Math.max(1, Math.round(p.duration_days / 30))}`);
  return /^\d+$/.test(value) ? `${value} ${monthLabel}` : value;
}

export function usePlanTitle() {
  const { t, lang } = useT();
  return (p: Plan) => localizedPlanTitle(p, lang, t("trial"), t("month"));
}

export function PlansGrid({ renderAction, trialUsed }: { renderAction: (p: Plan) => React.ReactNode; trialUsed?: boolean }) {
  const { t, lang } = useT();
  const { region } = useRegion();
  const selectedRegion = region ?? "RU";
  const currency = currencyForRegion(selectedRegion);
  const { data: plans } = usePlans();
  const title = usePlanTitle();
  const list = (plans ?? []).filter((p) => !(p.is_trial && trialUsed));

  useEffect(() => {
    if (!plans) return;
    let shouldFocus = false;
    try {
      shouldFocus = sessionStorage.getItem(PLANS_FOCUS_KEY) === "1";
    } catch {
      return;
    }
    if (!shouldFocus) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById("plans")?.scrollIntoView({ block: "start" });
      try {
        sessionStorage.removeItem(PLANS_FOCUS_KEY);
      } catch {
        // Scrolling still succeeds when session storage is unavailable.
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [plans, selectedRegion]);
  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
      {list.map((p, i) => {
        const accent = p.color || "var(--primary)";
        const badge = planText(p, lang, "badge");
        const desc = planText(p, lang, "description");
        const feats = featuresForRegion(planText(p, lang, "features"), selectedRegion);
        const countries = planText(p, lang, "countries").split(",").map((c) => c.trim()).filter(Boolean);
        return (
          <div key={p.id} style={{ animationDelay: `${i * 90}ms`, ["--accent-c" as string]: accent }} className="plan-card glass-card rise group relative flex flex-col rounded-[28px] p-5 transition-transform duration-300 hover:-translate-y-1.5 sm:p-6">
            <div className="relative flex min-h-6 items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                {p.is_trial ? `${p.duration_days} ${t("days")} · ${t("trialNote")}` : `${p.duration_days} ${t("days")}`}
              </span>
              {badge && <span className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-primary-foreground" style={{ background: accent }}>{badge}</span>}
            </div>
            <div className="relative mt-5 font-display text-3xl font-bold tracking-tight">{title(p)}</div>
            {desc && <p className="relative mt-2 min-h-10 text-sm leading-5 text-muted-foreground">{desc}</p>}
            <div className="relative mt-6 flex items-baseline gap-2">
              <div className="font-display text-3xl font-bold tracking-tight" style={{ color: p.color || undefined }}>
                {priceForRegion(p, selectedRegion)} {currency === "rub" ? "₽" : "Zcoin"}
              </div>
            </div>
            <ul className="relative mt-6 space-y-2.5 border-t border-border pt-5 text-sm">
              <li className="flex items-center gap-2.5"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/10" style={{ color: accent }}><Check className="h-3 w-3" /></span>{p.traffic_gb_month} {t("gbTotal")}</li>
              {feats.map((f) => <li key={f} className="flex items-center gap-2.5"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/10" style={{ color: accent }}><Check className="h-3 w-3" /></span><span className="min-w-0">{f}</span></li>)}
            </ul>
            {countries.length > 0 && (
              <div className="relative mt-5">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground"><Globe2 className="h-3.5 w-3.5" />{t("countries")}</div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {countries.map((c) => <span key={c} className="rounded-lg border border-border bg-secondary/45 px-2.5 py-1 text-[11px]">{c}</span>)}
                </div>
              </div>
            )}
            <div className="relative mt-6 flex-1" />
            <div className="relative">{renderAction(p)}</div>
          </div>
        );
      })}
    </div>
  );
}
