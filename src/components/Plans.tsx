import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useT, type Lang } from "@/lib/i18n";
import type { Tables } from "@/integrations/supabase/types";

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

/** Text for the visitor's language, falling back to the plan's default field. */
export function planText(p: Plan, lang: Lang, f: TrField): string {
  return planTr(p)[lang]?.[f]?.trim() || p[f];
}

export function usePlanTitle() {
  const { t, lang } = useT();
  return (p: Plan) => {
    const own = planTr(p)[lang]?.title?.trim();
    if (own) return own;
    return p.is_trial ? t("trial") : /^\d+$/.test(p.title) ? `${p.title} ${t("month")}` : p.title;
  };
}

export function PlansGrid({ renderAction, trialUsed }: { renderAction: (p: Plan) => React.ReactNode; trialUsed?: boolean }) {
  const { t, lang } = useT();
  const { data: plans } = usePlans();
  const title = usePlanTitle();
  const list = (plans ?? []).filter((p) => !(p.is_trial && trialUsed));
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {list.map((p, i) => {
        const accent = p.color || "var(--primary)";
        const badge = planText(p, lang, "badge");
        const desc = planText(p, lang, "description");
        const feats = planText(p, lang, "features").split("\n").map((f) => f.trim()).filter(Boolean);
        const countries = planText(p, lang, "countries").split(",").map((c) => c.trim()).filter(Boolean);
        return (
        <div key={p.id} style={{ animationDelay: `${i * 90}ms`, borderTopColor: accent, ["--accent-c" as string]: accent }} className="rise group relative flex flex-col rounded-2xl border border-t-4 border-border bg-card p-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[8px_8px_0_0_var(--accent-c)]">
          {badge && <span className="absolute -top-3 right-5 rounded-full px-3 py-0.5 font-mono text-[11px] uppercase tracking-widest text-white" style={{ background: accent }}>{badge}</span>}
          <div className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            {p.is_trial ? `${p.duration_days} ${t("days")} · ${t("trialNote")}` : `${p.duration_days} ${t("days")}`}
          </div>
          <div className="mt-2 font-display text-5xl">{title(p)}</div>
          {desc && <p className="mt-2 text-sm text-muted-foreground">{desc}</p>}
          <div className="mt-5 flex items-baseline gap-3">
            <div className="font-mono text-2xl font-medium" style={{ color: p.color || undefined }}>{Number(p.price_rub)} ₽</div>
            <div className="font-mono text-sm text-muted-foreground">/ {Number(p.price_tmt)} TMT</div>
          </div>
          <ul className="mt-5 space-y-1.5 text-sm">
            <li className="flex gap-2"><span style={{ color: accent }}>✓</span>{p.traffic_gb_month} {t("gbMonth")}</li>
            {feats.map((f) => <li key={f} className="flex gap-2"><span style={{ color: accent }}>✓</span><span className="min-w-0">{f}</span></li>)}
          </ul>
          {countries.length > 0 && (
            <div className="mt-5">
              <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{t("countries")}</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {countries.map((c) => <span key={c} className="rounded-full border border-border px-2.5 py-0.5 text-xs">{c}</span>)}
              </div>
            </div>
          )}
          <div className="mt-6 flex-1" />
          {renderAction(p)}
        </div>
        );
      })}
    </div>
  );
}
