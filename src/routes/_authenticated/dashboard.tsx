import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, Check, Hourglass, Plus, UserRound, WalletCards, X } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BinanceTopup } from "@/components/BinanceTopup";
import { PlansGrid } from "@/components/Plans";
import { errKey, useT } from "@/lib/i18n";
import { useProfile } from "@/lib/auth";
import { useServerFn } from "@tanstack/react-start";
import { purchasePlan } from "@/lib/vpn.functions";
import { SubscriptionCard } from "@/components/SubscriptionCard";
import { MyOrders } from "@/components/MyOrders";
import { notifyEvent } from "@/lib/notify.functions";
import { currencyForRegion, priceForRegion, useRegion, type Currency } from "@/lib/region";
import { shortfall } from "@/lib/shop";

export const Route = createFileRoute("/_authenticated/dashboard")({
  // A page that sends the buyer here to top up names the currency and the missing amount.
  validateSearch: z.object({ cur: z.string().optional(), amount: z.number().optional() }),
  beforeLoad: ({ context }) => { if (context.isAdmin) throw redirect({ to: "/admin" }); },
  head: () => ({ meta: [{ title: "Dashboard — ShopZara" }, { name: "description", content: "Your balance and VPN subscriptions." }, { property: "og:title", content: "Dashboard — ShopZara" }, { property: "og:description", content: "Your balance and VPN subscriptions." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { userId } = Route.useRouteContext();
  const { t } = useT();
  const { region } = useRegion();
  const currency = currencyForRegion(region ?? "RU");
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: profile } = useProfile(userId);
  const search = Route.useSearch();
  const [asked, setAsked] = useState<Currency | null>(search.cur === "rub" || search.cur === "tmt" ? search.cur : null);
  const method = asked ?? currency;
  const [amount, setAmount] = useState(search.amount && search.amount > 0 ? String(Math.ceil(search.amount)) : "");
  const topupRef = useRef<HTMLDivElement>(null);
  const sendToTopup = (price: number) => {
    const balance = Number((currency === "rub" ? profile?.balance_rub : profile?.balance_tmt) ?? 0);
    setAsked(null);
    setAmount(String(Math.max(1, shortfall(price, balance))));
    toast.error(t("needTopup"));
    topupRef.current?.scrollIntoView({ block: "start" });
  };
  const [welcome, setWelcome] = useState<boolean | null>(null);
  const subscriptionsRef = useRef<HTMLElement>(null);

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
    mutationFn: async ({ plan, currency }: { plan: string; currency: "rub" | "tmt"; price: number }) => {
      const r = await purchase({ data: { planId: plan, currency } });
      if (!r.ok) throw new Error(r.error);
      return r.provisioned;
    },
    onSuccess: (provisioned) => {
      setWelcome(provisioned);
      subscriptionsRef.current?.scrollIntoView({ block: "start" });
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["subs"] });
    },
    onError: (e, vars) => {
      const k = errKey(e);
      if (k === "err_insufficient_balance") return sendToTopup(vars.price);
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
      await supabase.from("messages").insert({ user_id: userId, sender_id: userId, channel: "topup", body: `${t("topupMsg")}: ${a} ${method === "rub" ? `₽ (Т-Банк)\n+79600815131\n${t("tbankTopupHint")}` : "TMT"}` });
    },
    onSuccess: () => {
      setAmount("");
      qc.invalidateQueries({ queryKey: ["topups"] });
      navigate({ to: "/support", search: { chat: "topup" } });
    },
    onError: (e) => toast.error(e.message),
  });

  const status = (s: string) => (s === "approved" ? t("approved") : s === "rejected" ? t("rejected") : t("pending"));
  const card = "glass-card rounded-[24px] p-5 sm:rounded-[28px] sm:p-6";

  return (
    <main className="hero-aurora">
      <div className="mx-auto max-w-6xl space-y-8 px-3 pt-6 pb-24 sm:space-y-10 sm:px-4 sm:py-12">
      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/profile" className="glass-card grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl px-5 text-sm font-semibold text-primary"><UserRound className="h-4 w-4" /><span className="truncate">{t("profile")}</span><ArrowDown className="h-4 w-4 -rotate-90" /></Link>
        <Link to="/history" className="glass-card flex min-h-14 items-center justify-between gap-3 rounded-2xl px-5 text-sm font-semibold text-primary">{t("history")}<ArrowDown className="h-4 w-4 -rotate-90" /></Link>
      </div>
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
        <div id="topup" ref={topupRef} className={`${card} scroll-mt-24`}>
          <div className="flex items-center gap-2 font-display text-xl font-bold"><Plus className="h-5 w-5 text-primary" />{t("topup")}</div>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="rounded-xl border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
              {method === "rub" ? "🇷🇺 ₽ Т-Банк" : "🇹🇲 TMT"}
            </span>

          </div>
          <form onSubmit={(e) => { e.preventDefault(); topup.mutate(); }} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input type="number" min="1" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={t("amount")} aria-label={t("amount")} className="min-w-0 flex-1 rounded-2xl border border-input bg-background/60 px-4 py-3 outline-hidden focus:border-primary/60" />
            <button disabled={topup.isPending} className="primary-button shrink-0 rounded-2xl px-5 py-3 text-sm font-semibold disabled:opacity-50">{t("sendRequest")}</button>
          </form>
          {method === "rub" && <div className="mt-3 rounded-2xl border border-primary/25 bg-primary/5 px-4 py-3"><div className="text-xs font-medium text-muted-foreground">Т-Банк · ₽</div><div className="mt-1 select-all font-mono text-lg font-semibold tracking-wide">+79600815131</div></div>}
          <p className="mt-2 text-xs leading-5 text-muted-foreground">{t(method === "rub" ? "tbankTopupHint" : "topupHint")}</p>
          <BinanceTopup key={method} currency={method} userId={userId} />
        </div>
      </div>

      <section id="subscriptions" ref={subscriptionsRef} className="scroll-mt-24">
        {welcome !== null && (
          <div role="status" className="relative mb-6 overflow-hidden rounded-[28px] border border-primary/30 bg-primary/10 p-6 sm:p-8">
            <button type="button" aria-label={t("dismiss")} onClick={() => setWelcome(null)} className="absolute right-3 top-3 rounded-xl p-2 text-muted-foreground hover:bg-secondary"><X className="h-4 w-4" /></button>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-primary/25 bg-background/50 text-primary">{welcome ? <Check className="h-8 w-8" /> : <Hourglass className="h-8 w-8" />}</span>
              <div className="min-w-0 flex-1 pr-5"><p className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">ShopZara</p><h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">{t(welcome ? "vpnReady" : "vpnPreparing")}</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{t(welcome ? "vpnWelcome" : "vpnPreparingHint")}</p></div>
            </div>
            <a href="#subscription-cards" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-background/60 px-4 text-sm font-semibold text-primary hover:bg-background">{t(welcome ? "vpnSetup" : "mySubs")}<ArrowDown className="h-4 w-4" /></a>
          </div>
        )}
        <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">ShopZara / VPN</div>
        <h2 className="mb-6 font-display text-3xl font-bold tracking-tight">{t("mySubs")}</h2>
        {subs?.length ? (
          <div id="subscription-cards" className="scroll-mt-24 space-y-5">
            {subs.map((s, i) => <SubscriptionCard key={s.id} subscription={s} featured={i === 0} />)}
          </div>
        ) : <p className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">{t("noSubs")}</p>}
      </section>

      <MyOrders userId={userId} />

      <section>
        <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">ShopZara / VPN</div>
        <h2 className="mb-6 font-display text-3xl font-bold tracking-tight">{t("plans")}</h2>
        <PlansGrid trialUsed={profile?.trial_used ?? false} renderAction={(p) => (
          <button disabled={buy.isPending} onClick={() => {
            const price = Number(priceForRegion(p, region ?? "RU"));
            const balance = Number((currency === "rub" ? profile?.balance_rub : profile?.balance_tmt) ?? 0);
            if (profile && shortfall(price, balance) > 0) return sendToTopup(price);
            buy.mutate({ plan: p.id, currency, price });
          }} className="primary-button w-full rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50">
            {t("buy")} · {priceForRegion(p, region ?? "RU")} {currency === "rub" ? "₽" : "TMT"}
          </button>
        )} />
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
      </div>
    </main>
  );
}
