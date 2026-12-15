import { useQuery } from "@tanstack/react-query";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/components/Catalog";
import { useT } from "@/lib/i18n";

export function MyOrders({ userId }: { userId: string }) {
  const { t, lang } = useT();
  const { data: orders } = useQuery({
    queryKey: ["orders", userId],
    refetchInterval: 15000,
    queryFn: async () => (await supabase.from("orders").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(30)).data ?? [],
  });
  if (!orders?.length) return null;
  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); toast.success(t("copied")); } catch { toast.error(t("copyFailed")); }
  };
  return (
    <section id="orders" className="scroll-mt-24">
      <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">ShopZara / {t("shop")}</div>
      <h2 className="mb-6 font-display text-3xl font-bold tracking-tight">{t("myOrders")}</h2>
      <div className="space-y-3">
        {orders.map((o) => (
          <article key={o.id} className="glass-card rounded-[24px] p-4 sm:p-5">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <h3 className="truncate font-display text-lg font-bold tracking-tight">{o.product_title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{o.variant_label} · {money(Number(o.price), o.currency === "tmt" ? "tmt" : "rub")} · {new Date(o.created_at).toLocaleDateString(lang)}</p>
              </div>
              <span className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${o.status === "delivered" ? "border-signal/40 text-signal" : o.status === "pending" ? "border-primary/40 text-primary" : "border-border text-muted-foreground"}`}>
                {t(o.status === "delivered" ? "orderDelivered" : o.status === "pending" ? "orderPending" : "orderCancelled")}
              </span>
            </div>
            {o.status === "pending" && <p className="mt-3 text-sm leading-6 text-muted-foreground">{t("orderPendingHint")}</p>}
            {o.status === "cancelled" && o.admin_note && <p className="mt-3 text-sm leading-6 text-muted-foreground">{o.admin_note}</p>}
            {o.status === "delivered" && o.delivery_content && (
              <div className="mt-4 rounded-2xl border border-border bg-background/50 p-3 sm:p-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{t("orderData")}</div>
                <pre className="mt-2 whitespace-pre-wrap break-all font-mono text-sm leading-6">{o.delivery_content}</pre>
                <button type="button" onClick={() => copy(o.delivery_content ?? "")} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary/10 px-4 text-sm font-semibold text-primary hover:bg-primary/15"><Copy className="h-4 w-4" />{t("orderCopy")}</button>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
