import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type Order = Tables<"orders">;
const input = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary";
const btn = "min-h-10 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50";
const ghost = "min-h-10 rounded-full border border-border px-4 text-sm";
const STATUS: Record<string, string> = { pending: "Teslim bekliyor", delivered: "Teslim edildi", cancelled: "İptal / iade" };

/** Usernames for the customers on screen, fetched by id so large user lists are never truncated. */
export function useUsernames(ids: string[]) {
  const unique = [...new Set(ids)].sort();
  return useQuery({
    queryKey: ["usernames", unique],
    enabled: unique.length > 0,
    queryFn: async () => Object.fromEntries(((await supabase.from("profiles").select("id, username, tg_username").in("id", unique)).data ?? []).map((p) => [p.id, p])),
  });
}

export function OrdersAdmin() {
  const [showAll, setShowAll] = useState(false);
  const { data: orders, isLoading } = useQuery({
    queryKey: ["adminOrders", showAll],
    refetchInterval: 15000,
    queryFn: async () => {
      let q = supabase.from("orders").select("*").order("created_at", { ascending: false }).order("id").limit(100);
      if (!showAll) q = q.eq("status", "pending");
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });
  const { data: users } = useUsernames((orders ?? []).map((o) => o.user_id));
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button className={`${ghost} ${!showAll ? "border-primary bg-primary text-primary-foreground" : ""}`} aria-pressed={!showAll} onClick={() => setShowAll(false)}>Teslim bekleyenler</button>
        <button className={`${ghost} ${showAll ? "border-primary bg-primary text-primary-foreground" : ""}`} aria-pressed={showAll} onClick={() => setShowAll(true)}>Son 100 sipariş</button>
      </div>
      {isLoading && <p className="text-sm text-muted-foreground">Yükleniyor…</p>}
      {orders?.map((o) => <OrderRow key={o.id} order={o} username={users?.[o.user_id]?.username ?? "…"} />)}
      {orders && !orders.length && <p className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">{showAll ? "Henüz sipariş yok." : "Teslim bekleyen sipariş yok."}</p>}
    </div>
  );
}

function OrderRow({ order: o, username }: { order: Order; username: string }) {
  const qc = useQueryClient();
  const [content, setContent] = useState("");
  const [reason, setReason] = useState("");
  const done = () => { for (const key of ["adminOrders", "allProfiles"]) qc.invalidateQueries({ queryKey: [key] }); };
  const deliver = useMutation({
    mutationFn: async () => { const { error } = await supabase.rpc("admin_deliver_order", { p_order: o.id, p_content: content }); if (error) throw error; },
    onSuccess: () => { done(); toast.success("Sipariş teslim edildi"); },
    onError: (e) => toast.error(e.message.includes("content_required") ? "Müşteriye gidecek bilgiyi yaz." : e.message.includes("order_not_pending") ? "Bu sipariş artık beklemiyor." : e.message),
  });
  const cancel = useMutation({
    mutationFn: async () => { const { error } = await supabase.rpc("admin_cancel_order", { p_order: o.id, p_note: reason }); if (error) throw error; },
    onSuccess: () => { done(); toast.success("Sipariş iptal edildi, para iade edildi"); },
    onError: (e) => toast.error(e.message.includes("order_not_pending") ? "Bu sipariş artık beklemiyor." : e.message),
  });
  return (
    <article className="rounded-2xl border border-border bg-card p-3 sm:p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <div className="truncate font-semibold">{o.product_title} · {o.variant_label}</div>
          <div className="mt-1 text-sm text-muted-foreground">{username} · {Number(o.price)} {o.currency === "tmt" ? "Zcoin" : "₽"} · {new Date(o.created_at).toLocaleString("tr")}</div>
          {o.customer_note && <div className="mt-2 break-all rounded-lg bg-secondary/50 px-3 py-2 font-mono text-sm">Müşteri bilgisi: {o.customer_note}</div>}
        </div>
        <span className={`shrink-0 rounded-full border px-3 py-1 text-xs ${o.status === "pending" ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>{STATUS[o.status] ?? o.status}</span>
      </div>
      <Link to="/admin" search={{ tab: "Mesajlar", chatUser: o.user_id }} className="mt-2 inline-block text-sm font-medium text-primary hover:underline">Müşteriyle sohbeti aç</Link>
      {o.status === "pending" ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <textarea rows={3} className={`${input} font-mono`} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Müşteriye gidecek bilgi: giriş, parola, kod…" aria-label="Teslim edilecek bilgi" />
            <button className={`${btn} mt-2`} disabled={deliver.isPending} onClick={() => deliver.mutate()}>Teslim et</button>
          </div>
          <div>
            <input className={input} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="İptal nedeni (müşteri görür)" aria-label="İptal nedeni" />
            <button className={`${ghost} mt-2 text-destructive`} disabled={cancel.isPending} onClick={() => { if (confirm(`Sipariş iptal edilip ${Number(o.price)} ${o.currency === "tmt" ? "Zcoin" : "₽"} iade edilsin mi?`)) cancel.mutate(); }}>İptal et ve parayı iade et</button>
          </div>
        </div>
      ) : (
        <>
          {o.delivery_content && <pre className="mt-3 whitespace-pre-wrap break-all rounded-lg bg-secondary/50 p-3 font-mono text-xs">{o.delivery_content}</pre>}
          {o.admin_note && <p className="mt-2 text-sm text-muted-foreground">Not: {o.admin_note}</p>}
        </>
      )}
    </article>
  );
}
