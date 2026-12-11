import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useT } from "@/lib/i18n";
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

export function usePlanTitle() {
  const { t } = useT();
  return (p: Plan) => (p.is_trial ? t("trial") : /^\d+$/.test(p.title) ? `${p.title} ${t("month")}` : p.title);
}

export function PlansGrid({ renderAction, trialUsed }: { renderAction: (p: Plan) => React.ReactNode; trialUsed?: boolean }) {
  const { t } = useT();
  const { data: plans } = usePlans();
  const title = usePlanTitle();
  const list = (plans ?? []).filter((p) => !(p.is_trial && trialUsed));
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {list.map((p, i) => (
        <div key={p.id} style={{ animationDelay: `${i * 90}ms` }} className={`rise group relative flex flex-col rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[8px_8px_0_0_var(--primary)] ${i === 2 ? "border-ink bg-ink text-ink-foreground" : "border-border bg-card hover:border-primary/50"}`}>
          <div className="font-mono text-xs uppercase tracking-widest opacity-60">
            {p.is_trial ? `${p.duration_days} ${t("days")} · ${t("trialNote")}` : `${p.duration_days} ${t("days")}`}
          </div>
          <div className="mt-2 font-display text-5xl">{title(p)}</div>
          <div className="mt-6 space-y-1">
            <div className="font-mono text-2xl font-medium">{Number(p.price_rub)} ₽</div>
            <div className="font-mono text-sm opacity-60">{Number(p.price_tmt)} TMT</div>
          </div>
          <div className="mt-4 font-mono text-sm"><span className="text-primary">●</span> {p.traffic_gb_month} {t("gbMonth")}</div>
          <div className="mt-6 flex-1" />
          {renderAction(p)}
        </div>
      ))}
    </div>
  );
}
