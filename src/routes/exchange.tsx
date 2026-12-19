import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { errKey, useT } from "@/lib/i18n";
import { useIsAdmin, useSession } from "@/lib/auth";
import { exchangeAmountError, exchangeReceive, pairLabel, pairSide, shopText } from "@/lib/shop";
import { notifyEvent } from "@/lib/notify.functions";

export const Route = createFileRoute("/exchange")({
  head: () => ({ meta: [{ title: "Currency exchange — ShopZara" }, { name: "description", content: "Exchange rubles, manats and USDT through ShopZara: leave a request and an administrator completes it." }, { property: "og:title", content: "Currency exchange — ShopZara" }, { property: "og:description", content: "Exchange rubles, manats and USDT through ShopZara." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ExchangePage,
});

export function useExchangeRates() {
  return useQuery({
    queryKey: ["exchangeRates"],
    refetchInterval: 60000,
    queryFn: async () => (await supabase.from("exchange_rates").select("*").eq("active", true).gt("rate", 0).order("sort").order("id")).data ?? [],
  });
}

function ExchangePage() {
  const { t, lang } = useT();
  const { session, ready } = useSession();
  const userId = session?.user.id;
  const { data: isAdmin } = useIsAdmin(userId);
  const { data: rates, isLoading } = useExchangeRates();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const notify = useServerFn(notifyEvent);
  const [picked, setPicked] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [details, setDetails] = useState("");
  const rate = rates?.find((r) => r.id === picked) ?? rates?.[0];
  const value = Number(amount);
  const receive = rate ? exchangeReceive(value, Number(rate.rate)) : 0;
  const problem = rate && amount ? exchangeAmountError(value, rate) : null;

  const { data: mine } = useQuery({
    queryKey: ["exchangeRequests", userId],
    enabled: !!userId && !isAdmin,
    refetchInterval: 20000,
    queryFn: async () => (await supabase.from("exchange_requests").select("*").eq("user_id", userId!).order("created_at", { ascending: false }).limit(20)).data ?? [],
  });

  const submit = useMutation({
    mutationFn: async () => {
      if (!rate || !userId) throw new Error("not_available");
      const { data: id, error } = await supabase.rpc("create_exchange_request", { p_rate: rate.id, p_amount: value, p_details: details });
      if (error) throw error;
      notify({ data: { kind: "exchange", id } }).catch(() => {});
      await supabase.from("messages").insert({ user_id: userId, sender_id: userId, channel: "support", body: `${t("exchangeMsg")}: ${value} ${pairSide(rate.from_code, rate.chain)} → ${receive} ${rate.to_code}` });
    },
    onSuccess: () => {
      setAmount(""); setDetails("");
      qc.invalidateQueries({ queryKey: ["exchangeRequests"] });
      navigate({ to: "/support" });
    },
    onError: (e) => { const k = errKey(e); toast.error(k ? t(k) : t("err_not_available")); },
  });

  const field = "w-full rounded-2xl border border-input bg-background/60 px-4 py-3 text-base outline-hidden focus:border-primary/60";
  const status = (s: string) => t(s === "done" ? "exchangeDone" : s === "rejected" ? "rejected" : "pending");
  return (
    <main className="hero-aurora">
      <div className="mx-auto max-w-3xl px-3 pb-24 pt-14 sm:px-4 sm:pb-12 sm:pt-20">
      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">ShopZara / FX</div>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">{t("exchange")}</h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{t("exchangeSub")}</p>

      {isLoading ? <div className="glass-card mt-6 h-64 animate-pulse rounded-[28px]" /> : !rates?.length || !rate ? (
        <p className="mt-6 rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">{t("exchangeNone")}</p>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); submit.mutate(); }} className="glass-card mt-6 rounded-[28px] p-4 sm:p-6">
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t("exchangeRate")}>
            {rates.map((r) => {
              const on = r.id === rate.id;
              return (
                <button key={r.id} type="button" role="radio" aria-checked={on} onClick={() => setPicked(r.id)} className={`rounded-2xl border px-4 py-3 text-left transition-colors ${on ? "border-primary bg-primary/10" : "border-border bg-secondary/30 hover:border-primary/40"}`}>
                  <span className="block text-sm font-semibold">{pairLabel(r)}</span>
                  <span className="mt-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{t("exchangeRate")}</span>
                  <span className="mt-0.5 block font-display text-lg font-bold tracking-tight">1 {r.from_code} = {Number(r.rate)} {r.to_code}</span>
                </button>
              );
            })}
          </div>
          <label className="mt-4 block text-sm font-medium">{t("exchangeGive")} · {pairSide(rate.from_code, rate.chain)}
            <input type="number" inputMode="decimal" min="0" step="any" required value={amount} onChange={(e) => setAmount(e.target.value)} className={`${field} mt-2`} />
          </label>
          <p className={`mt-2 text-xs ${problem === "min" || problem === "max" ? "text-destructive" : "text-muted-foreground"}`}>
            {Number(rate.min_amount) > 0 && <span>{t("exchangeMin")}: {Number(rate.min_amount)} {rate.from_code}</span>}
            {Number(rate.min_amount) > 0 && rate.max_amount !== null && " · "}
            {rate.max_amount !== null && <span>{t("exchangeMax")}: {Number(rate.max_amount)} {rate.from_code}</span>}
          </p>
          <div className="my-3 grid place-items-center text-primary" aria-hidden><ArrowDown className="h-5 w-5" /></div>
          <div className="rounded-2xl border border-border bg-background/40 px-4 py-3">
            <div className="text-xs text-muted-foreground">{t("exchangeGet")}</div>
            <output className="mt-1 block font-display text-3xl font-bold tracking-tight">{receive} <span className="text-lg text-muted-foreground">{rate.to_code}</span></output>
          </div>
          {shopText(rate.translations, lang, "note", rate.note) && <p className="mt-3 whitespace-pre-line text-xs leading-5 text-muted-foreground">{shopText(rate.translations, lang, "note", rate.note)}</p>}
          <label className="mt-4 block text-sm font-medium">{t("exchangeDetails")}
            <textarea required maxLength={500} rows={2} value={details} onChange={(e) => setDetails(e.target.value)} placeholder={t("exchangeDetailsHint")} className={`${field} mt-2`} />
          </label>
          {!ready ? null : isAdmin ? null : session ? (
            <button disabled={submit.isPending || problem !== null} className="primary-button mt-5 min-h-12 w-full rounded-2xl px-5 text-sm font-semibold disabled:opacity-50">{t("exchangeSubmit")}</button>
          ) : (
            <Link to="/auth" className="primary-button mt-5 grid min-h-12 w-full place-items-center rounded-2xl px-5 text-sm font-semibold">{t("exchangeLogin")}</Link>
          )}
        </form>
      )}

      {!!mine?.length && (
        <section className="mt-10">
          <h2 className="mb-4 font-display text-2xl font-bold tracking-tight">{t("exchangeMine")}</h2>
          <div className="glass-card divide-y divide-border overflow-hidden rounded-[24px]">
            {mine.map((x) => (
              <div key={x.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 px-4 py-4 text-sm sm:px-5">
                <div className="min-w-0">
                  <div className="font-semibold">{Number(x.amount)} {pairSide(x.from_code, x.chain)} → {Number(x.receive_amount)} {x.to_code}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{new Date(x.created_at).toLocaleDateString(lang)}{x.admin_note ? ` · ${x.admin_note}` : ""}</div>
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
