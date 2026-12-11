import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
  const card = "rounded-2xl border border-border bg-card p-6";

  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
        <div className={card}>
          <div className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{t("balance")} · {profile?.username}</div>
          <div className="mt-4 font-display text-6xl">{Number(profile?.balance_rub ?? 0)} ₽</div>
          <div className="mt-1 font-display text-2xl  text-muted-foreground">{Number(profile?.balance_tmt ?? 0)} TMT</div>
        </div>
        <div className={card}>
          <div className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{t("topup")}</div>
          <div className="mt-4 flex flex-wrap gap-2">
            {(["rub", "tmt"] as const).map((m) => (
              <button key={m} onClick={() => setMethod(m)} className={`rounded-full border px-4 py-1.5 text-sm ${method === m ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
                {m === "rub" ? "₽ T-Bank" : "TMT"}
              </button>
            ))}
            <span className="rounded-full border border-dashed border-border px-4 py-1.5 text-sm text-muted-foreground">{t("binanceSoon")}</span>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); topup.mutate(); }} className="mt-4 flex gap-2">
            <input type="number" min="1" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={t("amount")} aria-label={t("amount")} className="w-full rounded-full border border-input bg-background px-4 py-2 outline-hidden focus:border-primary" />
            <button disabled={topup.isPending} className="shrink-0 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">{t("sendRequest")}</button>
          </form>
          <p className="mt-3 text-sm text-muted-foreground">{t("topupHint")}</p>
        </div>
      </div>

      <section>
        <h2 className="mb-4 font-display text-4xl">{t("plans")}</h2>
        <PlansGrid trialUsed={profile?.trial_used ?? false} renderAction={(p) => (
          <div className="grid grid-cols-2 gap-2">
            <button disabled={buy.isPending} onClick={() => buy.mutate({ plan: p.id, currency: "rub" })} className="rounded-full bg-primary py-2 text-sm font-medium text-primary-foreground hover:opacity-85">{Number(p.price_rub)} ₽</button>
            <button disabled={buy.isPending} onClick={() => buy.mutate({ plan: p.id, currency: "tmt" })} className="rounded-full bg-primary py-2 text-sm font-medium text-primary-foreground hover:opacity-85">{Number(p.price_tmt)} TMT</button>
          </div>
        )} />
      </section>

      <section>
        <h2 className="mb-4 font-display text-4xl">{t("mySubs")}</h2>
        {subs?.length ? (
          <div className="space-y-3">
            {subs.map((s) => (
              <div key={s.id} className={card}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="font-display text-lg ">{s.plan_title} · {s.traffic_gb_month} {t("gbMonth")}</div>
                  <div className="font-mono text-sm text-muted-foreground">{t("until")} {new Date(s.expires_at).toLocaleDateString()}</div>
                </div>
                {s.config ? (
                  <div className="mt-3 flex gap-2">
                    <code className="min-w-0 flex-1 truncate rounded-lg bg-muted px-3 py-2 font-mono text-xs">{s.config}</code>
                    <button onClick={() => { navigator.clipboard.writeText(s.config ?? ""); toast.success(t("copied")); }} className="rounded-full border border-border px-3 text-sm">{t("copy")}</button>
                  </div>
                ) : (
                  <div className="mt-3 text-sm text-muted-foreground">{t("configPending")}</div>
                )}
                {s.config && <ConnectHelp />}
              </div>
            ))}
          </div>
        ) : <p className="text-muted-foreground">{t("noSubs")}</p>}
      </section>

      {!!topups?.length && (
        <section>
          <h2 className="mb-4 font-display text-4xl">{t("myTopups")}</h2>
          <div className="divide-y divide-border rounded-2xl border border-border bg-card">
            {topups.map((x) => (
              <div key={x.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <div className="font-semibold">{Number(x.amount)} {x.method === "tmt" ? "TMT" : "₽"}</div>
                  {x.admin_note && <div className="text-muted-foreground">{x.admin_note}</div>}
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
