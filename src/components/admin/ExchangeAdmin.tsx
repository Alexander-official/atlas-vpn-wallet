import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { LANGS, type Lang } from "@/lib/i18n";
import { pairLabel, pairSide, shopTr } from "@/lib/shop";
import { useUsernames } from "@/components/admin/OrdersAdmin";

type Rate = Tables<"exchange_rates">;
type Request = Tables<"exchange_requests">;
const input = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary";
const btn = "min-h-10 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50";
const ghost = "min-h-10 rounded-full border border-border px-4 text-sm";
const LANG_TR: Record<Lang, string> = { ru: "🇷🇺 Rusça", tr: "🇹🇷 Türkçe", en: "🇬🇧 İngilizce", tk: "🇹🇲 Türkmence" };
const fail = (e: Error) => toast.error(e.message);

export function ExchangeAdmin() {
  const qc = useQueryClient();
  const refresh = () => { for (const key of ["adminRates", "exchangeRates", "adminExchange"]) qc.invalidateQueries({ queryKey: [key] }); };
  const { data: rates } = useQuery({ queryKey: ["adminRates"], queryFn: async () => (await supabase.from("exchange_rates").select("*").order("sort").order("id")).data ?? [] });
  const { data: requests } = useQuery({
    queryKey: ["adminExchange"],
    refetchInterval: 15000,
    queryFn: async () => (await supabase.from("exchange_requests").select("*").order("created_at", { ascending: false }).order("id").limit(100)).data ?? [],
  });
  const { data: users } = useUsernames((requests ?? []).map((r) => r.user_id));
  const add = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("exchange_rates").insert({ from_code: "RUB", to_code: "TMT", sort: ((rates ?? []).at(-1)?.sort ?? 0) + 10 }); if (error) throw error; },
    onSuccess: refresh, onError: fail,
  });
  const pending = (requests ?? []).filter((r) => r.status === "pending");
  const closed = (requests ?? []).filter((r) => r.status !== "pending");
  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 text-lg font-semibold">Bekleyen döviz talepleri</h2>
        <div className="space-y-3">
          {pending.map((r) => <RequestRow key={r.id} request={r} username={users?.[r.user_id]?.username ?? "…"} onDone={refresh} />)}
          {!pending.length && <p className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">Bekleyen talep yok.</p>}
        </div>
      </section>
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Kurlar</h2>
          <button className={btn} disabled={add.isPending} onClick={() => add.mutate()}><Plus className="mr-1 inline h-4 w-4" />Yön ekle</button>
        </div>
        <p className="mb-3 max-w-xl text-sm text-muted-foreground">Kur, müşterinin verdiği 1 birim karşılığında alacağı tutardır. Yön yalnız “Yayında” ise ve kuru 0’dan büyükse görünür.</p>
        <div className="space-y-3">{(rates ?? []).map((r) => <RateRow key={r.id} rate={r} onDone={refresh} />)}</div>
      </section>
      {!!closed.length && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Kapanan talepler</h2>
          <div className="divide-y divide-border rounded-2xl border border-border bg-card">
            {closed.map((r) => (
              <div key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 px-4 py-3 text-sm">
                <div className="min-w-0"><div className="truncate font-medium">{users?.[r.user_id]?.username ?? "…"} · {Number(r.amount)} {pairSide(r.from_code, r.chain)} → {Number(r.receive_amount)} {r.to_code}</div>{r.admin_note && <div className="text-xs text-muted-foreground">{r.admin_note}</div>}</div>
                <span className="text-xs text-muted-foreground">{r.status === "done" ? "Tamamlandı" : "Reddedildi"}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function RequestRow({ request: r, username, onDone }: { request: Request; username: string; onDone: () => void }) {
  const [note, setNote] = useState("");
  const close = useMutation({
    mutationFn: async (status: "done" | "rejected") => {
      const { data, error } = await supabase.from("exchange_requests").update({ status, admin_note: note.trim() }).eq("id", r.id).eq("status", "pending").select("id");
      if (error) throw error;
      if (!data.length) throw new Error("Bu talep zaten kapatılmış.");
    },
    onSuccess: () => { onDone(); toast.success("Talep kapatıldı"); }, onError: fail,
  });
  return (
    <article className="rounded-2xl border border-border bg-card p-3 sm:p-4">
      <div className="font-semibold">{Number(r.amount)} {pairSide(r.from_code, r.chain)} → {Number(r.receive_amount)} {r.to_code}</div>
      <div className="mt-1 text-sm text-muted-foreground">{username} · kur {Number(r.rate)} · {new Date(r.created_at).toLocaleString("tr")}</div>
      <div className="mt-2 break-all rounded-lg bg-secondary/50 px-3 py-2 font-mono text-sm">Ödeme yeri: {r.details}</div>
      <Link to="/admin" search={{ tab: "Mesajlar", chatUser: r.user_id }} className="mt-2 inline-block text-sm font-medium text-primary hover:underline">Müşteriyle sohbeti aç</Link>
      <input className={`${input} mt-3`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Not (müşteri görür)" aria-label="Talep notu" />
      <div className="mt-2 flex flex-wrap gap-2">
        <button className={btn} disabled={close.isPending} onClick={() => close.mutate("done")}>Tamamlandı</button>
        <button className={`${ghost} text-destructive`} disabled={close.isPending} onClick={() => close.mutate("rejected")}>Reddet</button>
      </div>
    </article>
  );
}

function RateRow({ rate, onDone }: { rate: Rate; onDone: () => void }) {
  const tr = shopTr(rate.translations);
  const [d, setD] = useState({ from_code: rate.from_code, to_code: rate.to_code, chain: rate.chain, rate: String(Number(rate.rate)), min_amount: String(Number(rate.min_amount)), max_amount: rate.max_amount === null ? "" : String(Number(rate.max_amount)), active: rate.active, sort: rate.sort });
  const [notes, setNotes] = useState(Object.fromEntries(LANGS.map((l) => [l, tr[l]?.["note"] ?? (l === "ru" ? rate.note : "")])) as Record<Lang, string>);
  const save = useMutation({
    mutationFn: async () => {
      const from = d.from_code.trim().toUpperCase(), to = d.to_code.trim().toUpperCase();
      const value = Number(d.rate), min = Number(d.min_amount || 0), max = d.max_amount.trim() ? Number(d.max_amount) : null;
      if (!from || !to) throw new Error("İki para birimini de yaz.");
      if (!(value >= 0) || !(min >= 0) || (max !== null && !(max > 0))) throw new Error("Kur ve sınırlar geçerli sayılar olmalı.");
      if (d.active && !(value > 0)) throw new Error("Yayına almak için 0’dan büyük bir kur gir.");
      if (max !== null && max < min) throw new Error("En çok tutar, en az tutardan küçük olamaz.");
      const { error } = await supabase.from("exchange_rates").update({ from_code: from, to_code: to, chain: d.chain.trim().toUpperCase(), rate: value, min_amount: min, max_amount: max, active: d.active, sort: d.sort, note: notes.ru.trim(), translations: Object.fromEntries(LANGS.map((l) => [l, { note: notes[l].trim() }])) }).eq("id", rate.id);
      if (error) throw error;
    },
    onSuccess: () => { onDone(); toast.success("Kur kaydedildi"); }, onError: fail,
  });
  const remove = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("exchange_rates").delete().eq("id", rate.id); if (error) throw error; },
    onSuccess: onDone, onError: fail,
  });
  const set = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement>) => setD({ ...d, [k]: e.target.value });
  return (
    <div className="rounded-2xl border border-border bg-card p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2"><span className="font-semibold">{pairLabel(rate)}</span><span className={`rounded-full border px-3 py-1 text-xs ${rate.active ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>{rate.active ? "Yayında" : "Gizli"}</span></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label className="block text-xs text-muted-foreground">Müşteri verir<input className={`${input} mt-1`} value={d.from_code} onChange={set("from_code")} placeholder="USDT" /></label>
        <label className="block text-xs text-muted-foreground">Zincir (kripto ise)<input className={`${input} mt-1`} value={d.chain} onChange={set("chain")} placeholder="TRC20" /></label>
        <label className="block text-xs text-muted-foreground">Müşteri alır<input className={`${input} mt-1`} value={d.to_code} onChange={set("to_code")} placeholder="TMT" /></label>
        <label className="block text-xs text-muted-foreground">Kur (1 birim =)<input type="number" min="0" step="any" className={`${input} mt-1`} value={d.rate} onChange={set("rate")} /></label>
        <label className="block text-xs text-muted-foreground">En az tutar<input type="number" min="0" step="any" className={`${input} mt-1`} value={d.min_amount} onChange={set("min_amount")} /></label>
        <label className="block text-xs text-muted-foreground">En çok tutar (boş = sınırsız)<input type="number" min="0" step="any" className={`${input} mt-1`} value={d.max_amount} onChange={set("max_amount")} /></label>
        <label className="block text-xs text-muted-foreground">Sıra<input type="number" className={`${input} mt-1`} value={d.sort} onChange={(e) => setD({ ...d, sort: Number(e.target.value) })} /></label>
        <label className="flex min-h-10 items-center gap-2 self-end text-sm"><input type="checkbox" checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} />Yayında</label>
      </div>
      <details className="mt-3"><summary className="cursor-pointer text-sm">Müşteriye not (dört dil)</summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">{LANGS.map((l) => <label key={l} className="block text-xs text-muted-foreground">{LANG_TR[l]}<input className={`${input} mt-1`} value={notes[l]} onChange={(e) => setNotes({ ...notes, [l]: e.target.value })} /></label>)}</div>
      </details>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={btn} disabled={save.isPending} onClick={() => save.mutate()}>Kuru kaydet</button>
        <button className={`${ghost} text-destructive`} disabled={remove.isPending} onClick={() => { if (confirm(`${pairLabel(rate)} yönü silinsin mi?`)) remove.mutate(); }}>Sil</button>
      </div>
    </div>
  );
}
