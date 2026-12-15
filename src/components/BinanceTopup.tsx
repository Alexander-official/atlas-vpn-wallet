import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { checkBinanceTransfer } from "@/lib/binance.functions";
import { useT } from "@/lib/i18n";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";

export function BinanceTopup({ currency, userId }: { currency: "rub" | "tmt"; userId: string }) {
  const { t } = useT();
  const qc = useQueryClient();
  const [amount, setAmount] = useState("");
  const [transaction, setTransaction] = useState("");
  const [intent, setIntent] = useState<Tables<"binance_payments"> | null>(null);
  const { data: settings } = useQuery({ queryKey: ["binanceSettings"], queryFn: async () => {
    const { data, error } = await supabase.from("binance_settings").select("*").eq("key", "main").single(); if (error) throw error; return data;
  } });
  const { data: pending } = useQuery({ queryKey: ["binancePayments", userId], queryFn: async () => {
    const { data, error } = await supabase.from("binance_payments").select("*").eq("user_id", userId).eq("status", "pending").gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(3); if (error) throw error; return data;
  } });
  const active = intent ?? pending?.find((p) => p.currency === currency) ?? null;
  const create = useMutation({ mutationFn: async () => {
    const { data, error } = await supabase.rpc("create_binance_payment", { p_currency: currency, p_amount: Number(amount) }); if (error) throw error; return data;
  }, onSuccess: (data) => { setIntent(data); qc.invalidateQueries({ queryKey: ["binancePayments"] }); }, onError: () => toast.error(t("binanceUnavailable")) });
  const check = useServerFn(checkBinanceTransfer);
  const verify = useMutation({ mutationFn: async () => {
    if (!active) throw new Error(t("binanceUnavailable"));
    const result = await check({ data: { intentId: active.id, transactionId: transaction } });
    if (!result.ok) throw new Error(t(result.reason === "unavailable" ? "binanceUnavailable" : result.reason === "expired" ? "binanceExpired" : "binanceMismatch"));
  }, onSuccess: () => { toast.success(t("binancePaid")); setIntent(null); setTransaction(""); qc.invalidateQueries({ queryKey: ["binancePayments"] }); qc.invalidateQueries({ queryKey: ["profile"] }); qc.invalidateQueries({ queryKey: ["topups"] }); }, onError: (e) => toast.error(e.message) });
  const field = "w-full min-w-0 rounded-xl border border-input bg-background px-3 py-2.5 text-sm";
  return <div className="mt-5 space-y-3 border-t border-border pt-5">
    <h3 className="font-semibold">Binance ID · USDT</h3>
    <p className="text-sm text-muted-foreground">{t("binanceReceiver")}: <strong className="font-mono text-foreground">{settings?.receiver_id ?? "1147440391"}</strong></p>
    {!settings?.enabled || !(Number(currency === "rub" ? settings.rub_per_usdt : settings.tmt_per_usdt) > 0) ? <p className="text-xs text-muted-foreground">{t("binanceUnavailable")}</p> : active ? <>
      <p className="text-sm">{t("binanceExact")}: <strong className="font-mono text-primary">{Number(active.expected_usdt).toFixed(6)} USDT</strong></p>
      <p className="text-xs text-muted-foreground">{t("binanceInstructions")} · {active.local_amount} {active.currency === "rub" ? "₽" : "Zcoin"} · {new Date(active.expires_at).toLocaleTimeString()}</p>
      <input aria-label={t("binanceTransaction")} placeholder={t("binanceTransaction")} className={field} value={transaction} onChange={(e) => setTransaction(e.target.value)} />
      <button disabled={verify.isPending || !transaction.trim()} onClick={() => verify.mutate()} className="primary-button rounded-xl px-4 py-2.5 text-sm disabled:opacity-50">{t("binanceCheck")}</button>
    </> : <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="flex flex-col gap-2 sm:flex-row">
      <input aria-label={t("binanceAmount")} placeholder={`${t("binanceAmount")} · ${currency === "rub" ? "₽" : "Zcoin"}`} className={field} type="number" min="1" max="100000" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <button disabled={create.isPending || !(Number(amount) > 0)} className="primary-button shrink-0 rounded-xl px-4 py-2.5 text-sm disabled:opacity-50">{t("binanceCreate")}</button>
    </form>}
  </div>;
}