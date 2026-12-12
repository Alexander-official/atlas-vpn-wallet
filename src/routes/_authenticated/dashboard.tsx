import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Plus, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PlansGrid } from "@/components/Plans";
import { errKey, useT } from "@/lib/i18n";
import { useProfile } from "@/lib/auth";
import { useServerFn } from "@tanstack/react-start";
import { purchasePlan } from "@/lib/vpn.functions";
import { ConnectHelp } from "@/components/ConnectHelp";
import { notifyEvent } from "@/lib/notify.functions";

export const Route = createFileRoute("/_authenticated/dashboard")({
  beforeLoad: ({ context }) => { if (context.isAdmin) throw redirect({ to: "/admin" }); },
  head: () => ({ meta: [{ title: "Dashboard — ShopZara" }, { name: "description", content: "Your balance and VPN subscriptions." }, { property: "og:title", content: "Dashboard — ShopZara" }, { property: "og:description", content: "Your balance and VPN subscriptions." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { userId } = Route.useRouteContext();
  const { t } = useT();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: profile } = useProfile(userId);
  const [method, setMethod] = useState<"rub" | "tmt">("rub");
  const [amount, setAmount] = useState("");

  const { data: subs } = useQuery({
    queryKey: ["subs", userId],
    refetchInterval: 20000,
    queryFn: async () => (await supabase.from("subscriptions").select("*").eq("user_id", userId).order("created_at", { ascending: false })).data ?? [],
  });
  const { data: topups } = useQuery({
    queryKey: ["topups", userId],
    refetchInterval: 15000,
    queryFn: async () => (await supabase.from("topups").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(20)).data ?? [],
  });

  const purchase = useServerFn(purchasePlan);
  const notify = useServerFn(notifyEvent);
  const buy = useMutation({
    mutationFn: async ({ plan, currency }: { plan: string; currency: "rub" | "tmt" }) => {
      const r = await purchase({ data: { planId: plan, currency } });
      if (!r.ok) throw new Error(r.error);
    },
    onSuccess: () => {
      toast.success(t("bought"));
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["subs"] });
    },
    onError: (e) => {
      const k = errKey(e);
      toast.error(k ? t(k) : e.message);
    },
  });

  const topup = useMutation({
    mutationFn: async () => {
      const a = Number(amount);
      if (!(a > 0)) throw new Error(t("amount"));
      const { data: row, error } = await supabase.from("topups").insert({ user_id: userId, method, amount: a }).select("id").single();
      if (error) throw error;
      notify({ data: { kind: "topup", id: row.id } }).catch(() => {});
      await supabase.from("messages").insert({ user_id: userId, sender_id: userId, body: `${t("topupMsg")}: ${a} ${method === "rub" ? "₽ (T-Bank)" : "TMT"}` });
    },
    onSuccess: () => {
      setAmount("");
      qc.invalidateQueries({ queryKey: ["topups"] });
      navigate({ to: "/support" });
    },
    onError: (e) => toast.error(e.message),
  });

  const status = (s: string) => (s === "approved" ? t("approved") : s === "rejected" ? t("rejected") : t("pending"));
  const card = "glass-card rounded-[28px] p-6";

  return (
    <main className="hero-aurora mx-auto max-w-6xl space-y-10 px-4 py-10 sm:py-12">
      <div className="grid gap-4 md:grid-cols-[1fr_1.25fr]">
        <div className={`${card} relative overflow-hidden`}>
          <div className="card-sheen" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{t("balance")} · {profile?.username}</div>
            <WalletCards className="h-5 w-5 text-primary" />
          </div>
          <div className="relative mt-7 font-display text-5xl font-bold tracking-[-0.04em]">{Number(profile?.balance_rub ?? 0)} <span className="text-3xl text-muted-foreground">₽</span></div>
          <div className="relative mt-2 font-display text-2xl font-semibold text-muted-foreground">{Number(profile?.balance_tmt ?? 0)} <span className="text-base">TMT</span></div>
          <div className="relative mt-7 flex items-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground"><span className="h-2 w-2 rounded-full bg-signal" />ShopZara / Wallet</div>
        </div>
        <div className={card}>
          <div className="flex items-center gap-2 font-display text-xl font-bold"><Plus className="h-5 w-5 text-primary" />{t("topup")}</div>
          <div className="mt-5 flex flex-wrap gap-2">
            {(["rub", "tmt"] as const).map((m) => (
              <button key={m} onClick={() => setMethod(m)} className={`rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${method === m ? "border-primary/40 bg-primary/10 text-primary" : "border-border bg-secondary/35 text-muted-foreground"}`}>
                {m === "rub" ? "₽ T-Bank" : "TMT"}
              </button>
            ))}
            <span className="rounded-xl border border-dashed border-border px-4 py-2 text-sm text-muted-foreground">{t("binanceSoon")}</span>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); topup.mutate(); }} className="mt-4 flex gap-2">
            <input type="number" min="1" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={t("amount")} aria-label={t("amount")} className="w-full rounded-2xl border border-input bg-background/60 px-4 py-3 outline-hidden focus:border-primary/60" />
            <button disabled={topup.isPending} className="primary-button shrink-0 rounded-2xl px-5 py-3 text-sm font-semibold disabled:opacity-50">{t("sendRequest")}</button>
          </form>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">{t("topupHint")}</p>
        </div>
      </div>

      <section>
        <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">ShopZara / VPN</div>
        <h2 className="mb-6 font-display text-3xl font-bold tracking-tight">{t("plans")}</h2>
        <PlansGrid trialUsed={profile?.trial_used ?? false} renderAction={(p) => (
          <div className="grid grid-cols-2 gap-2">
            <button disabled={buy.isPending} onClick={() => buy.mutate({ plan: p.id, currency: "rub" })} className="primary-button rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50">{Number(p.price_rub)} ₽</button>
            <button disabled={buy.isPending} onClick={() => buy.mutate({ plan: p.id, currency: "tmt" })} className="rounded-xl border border-primary/30 bg-primary/10 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/15 disabled:opacity-50">{Number(p.price_tmt)} TMT</button>
          </div>
        )} />
      </section>

      <section>
        <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">ShopZara / VPN</div>
        <h2 className="mb-6 font-display text-3xl font-bold tracking-tight">{t("mySubs")}</h2>
        {subs?.length ? (
          <div className="space-y-3">
            {subs.map((s) => (
              <div key={s.id} className={card}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="font-display text-xl font-bold">{s.plan_title} {s.is_gift && <span className="mr-2 rounded-full bg-primary/10 px-2.5 py-1 align-middle font-mono text-[10px] uppercase text-primary">{t("gift")}</span>}<span className="font-normal text-muted-foreground">· {s.traffic_gb_month} {t("gbMonth")}</span></div>
                  <div className="rounded-full bg-signal/10 px-3 py-1 font-mono text-xs text-signal">{t("until")} {new Date(s.expires_at).toLocaleDateString()}</div>
                </div>
                {s.config ? (
                  <div className="mt-4 flex gap-2">
                    <code className="min-w-0 flex-1 truncate rounded-xl border border-border bg-background/50 px-3 py-2.5 font-mono text-xs text-muted-foreground">{s.config}</code>
                    <button aria-label={t("copy")} onClick={() => { navigator.clipboard.writeText(s.config ?? ""); toast.success(t("copied")); }} className="rounded-xl border border-border bg-secondary/45 px-3 text-sm transition-colors hover:border-primary/40 hover:text-primary"><Copy className="h-4 w-4" /></button>
                  </div>
                ) : (
                  <div className="mt-3 text-sm text-muted-foreground">{t("configPending")}</div>
                )}
                {s.config && <ConnectHelp />}
              </div>
            ))}
          </div>
        ) : <p className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">{t("noSubs")}</p>}
      </section>

      {!!topups?.length && (
        <section>
          <h2 className="mb-5 font-display text-3xl font-bold tracking-tight">{t("myTopups")}</h2>
          <div className="glass-card divide-y divide-border overflow-hidden rounded-[28px]">
            {topups.map((x) => (
              <div key={x.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 px-5 py-4 text-sm">
                <div className="min-w-0">
                  <div className="font-semibold">{Number(x.amount)} {x.method === "tmt" ? "TMT" : "₽"}</div>
                  {x.admin_note && <div className="mt-1 text-muted-foreground">{x.admin_note}</div>}
                </div>
                <div className="font-mono text-xs text-muted-foreground">{status(x.status)}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
