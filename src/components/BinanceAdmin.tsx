import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { testBinanceConnection } from "@/lib/binance.functions";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";

export function BinanceAdmin() {
  const { data } = useQuery({ queryKey: ["binanceSettings"], queryFn: async () => { const { data, error } = await supabase.from("binance_settings").select("*").eq("key", "main").single(); if (error) throw error; return data; } });
  return data ? <BinanceSettingsForm key={`${data.rub_per_usdt}-${data.tmt_per_usdt}-${data.enabled}`} initial={data} /> : <p>Binance ayarları yükleniyor…</p>;
}
function BinanceSettingsForm({ initial }: { initial: Tables<"binance_settings"> }) {
  const qc = useQueryClient();
  const [rub, setRub] = useState(String(initial.rub_per_usdt ?? ""));
  const [tmt, setTmt] = useState(String(initial.tmt_per_usdt ?? ""));
  const [enabled, setEnabled] = useState(initial.enabled);
  const test = useServerFn(testBinanceConnection);
  const probe = useMutation({ mutationFn: async () => { const r = await test(); if (!r.ok) throw new Error(r.error); }, onSuccess: () => toast.success("Binance işlem geçmişi okunabiliyor"), onError: (e) => toast.error(e.message) });
  const save = useMutation({ mutationFn: async () => {
    if (rub && !(Number(rub) > 0) || tmt && !(Number(tmt) > 0) || enabled && !(Number(rub) > 0 || Number(tmt) > 0)) throw new Error("En az bir geçerli kur girin; boş bırakılan para birimi kapalı kalır.");
    if (enabled) { const r = await test(); if (!r.ok) throw new Error(r.error); }
    const { error } = await supabase.from("binance_settings").update({ rub_per_usdt: rub ? Number(rub) : null, tmt_per_usdt: tmt ? Number(tmt) : null, enabled }).eq("key", "main"); if (error) throw error;
  }, onSuccess: () => { toast.success("Binance ayarları kaydedildi"); qc.invalidateQueries({ queryKey: ["binanceSettings"] }); }, onError: (e) => toast.error(e.message) });
  return <div className="mt-6 space-y-4 border-t border-border pt-6">
    <h3 className="font-display text-xl font-bold">Binance ID ödemeleri</h3>
    <p className="text-sm text-muted-foreground">Alıcı ID: <b>{initial.receiver_id}</b>. Binance Pay daha sonra eklenecek. Otomatik onay yalnız USDT ve tam tutar eşleşmesiyle yapılır.</p>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm">1 USDT = ₽<input aria-label="1 USDT ruble kuru" type="number" min="0.01" step="0.01" className="mt-1 w-full rounded-xl border border-input bg-background p-3" value={rub} onChange={(e) => setRub(e.target.value)} /></label>
      <label className="text-sm">1 USDT = Zcoin<input aria-label="1 USDT Zcoin kuru" type="number" min="0.01" step="0.01" className="mt-1 w-full rounded-xl border border-input bg-background p-3" value={tmt} onChange={(e) => setTmt(e.target.value)} /></label>
    </div>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> Binance ID ödemelerini aç</label>
    <div className="flex flex-wrap gap-2">
      <button disabled={probe.isPending} onClick={() => probe.mutate()} className="rounded-xl border border-border px-4 py-2 text-sm disabled:opacity-50">Binance bağlantısını test et</button>
      <button disabled={save.isPending} onClick={() => save.mutate()} className="primary-button rounded-xl px-4 py-2 text-sm disabled:opacity-50">Binance ayarlarını kaydet</button>
    </div>
  </div>;
}