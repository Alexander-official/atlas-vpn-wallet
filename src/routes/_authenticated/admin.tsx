import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/lib/auth";
import { Chat, PresenceLabel } from "@/components/Chat";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin — ShopZara" }, { name: "description", content: "ShopZara admin panel." }, { name: "robots", content: "noindex" }, { property: "og:title", content: "Admin — ShopZara" }, { property: "og:description", content: "ShopZara admin panel." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AdminPage,
});

const TABS = ["Ödemeler", "Abonelikler", "Tarifeler", "Mesajlar"] as const;
const input = "rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary";
const btn = "rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground disabled:opacity-50";

function useProfilesMap() {
  return useQuery({
    queryKey: ["allProfiles"],
    refetchInterval: 30000,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("id, username, tg_username, last_seen, balance_rub, balance_tmt");
      return Object.fromEntries((data ?? []).map((p) => [p.id, p]));
    },
  });
}

function AdminPage() {
  const { userId } = Route.useRouteContext();
  const { data: isAdmin, isLoading } = useIsAdmin(userId);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Ödemeler");
  if (isLoading) return null;
  if (!isAdmin) return <main className="mx-auto max-w-6xl px-4 py-20 text-muted-foreground">403</main>;
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-5xl">Admin</h1>
      <div className="my-6 flex flex-wrap gap-2">
        {TABS.map((x) => (
          <button key={x} onClick={() => setTab(x)} className={`rounded-full border px-4 py-1.5 text-sm ${tab === x ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{x}</button>
        ))}
      </div>
      {tab === "Ödemeler" && <Topups />}
      {tab === "Abonelikler" && <Subs />}
      {tab === "Tarifeler" && <PlansAdmin />}
      {tab === "Mesajlar" && <Chats meId={userId} />}
    </main>
  );
}

function Topups() {
  const qc = useQueryClient();
  const { data: profiles } = useProfilesMap();
  const { data } = useQuery({
    queryKey: ["adminTopups"],
    refetchInterval: 10000,
    queryFn: async () => (await supabase.from("topups").select("*").order("created_at", { ascending: false }).limit(200)).data ?? [],
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["adminTopups"] }); qc.invalidateQueries({ queryKey: ["allProfiles"] }); };
  const approve = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.rpc("approve_topup", { p_id: id }); if (error) throw error; },
    onSuccess: () => { toast.success("Onaylandı, bakiye yüklendi"); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const update = useMutation({
    mutationFn: async (v: { id: string; status?: string; admin_note?: string }) => {
      const { id, ...rest } = v;
      const { error } = await supabase.from("topups").update(rest).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="space-y-3">
      {(data ?? []).map((x) => {
        const p = profiles?.[x.user_id];
        return (
          <div key={x.id} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-display text-xl ">{Number(x.amount)} {x.method === "tmt" ? "TMT" : "₽"}</span>
                <span className="ml-3 text-sm text-muted-foreground">{p?.username}{p?.tg_username ? ` · @${p.tg_username}` : ""} · {new Date(x.created_at).toLocaleString()}</span>
              </div>
              <span className="font-mono text-xs uppercase">{x.status}</span>
            </div>
            <NoteRow initial={x.admin_note ?? ""} onSave={(n) => update.mutate({ id: x.id, admin_note: n })} placeholder="Kullanıcıya not (ör. ödeme numarası)" />
            {x.status === "pending" && (
              <div className="mt-3 flex gap-2">
                <button className={btn} onClick={() => approve.mutate(x.id)}>Onayla</button>
                <button className="rounded-full border border-border px-4 py-1.5 text-sm" onClick={() => update.mutate({ id: x.id, status: "rejected" })}>Reddet</button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function NoteRow({ initial, onSave, placeholder }: { initial: string; onSave: (v: string) => void; placeholder: string }) {
  const [v, setV] = useState(initial);
  return (
    <div className="mt-3 flex gap-2">
      <input className={`${input} flex-1 font-mono`} value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} />
      <button className="rounded-full border border-border px-4 text-sm" onClick={() => { onSave(v); toast.success("Kaydedildi"); }}>Kaydet</button>
    </div>
  );
}

function Subs() {
  const qc = useQueryClient();
  const { data: profiles } = useProfilesMap();
  const { data } = useQuery({
    queryKey: ["adminSubs"],
    queryFn: async () => (await supabase.from("subscriptions").select("*").order("created_at", { ascending: false }).limit(300)).data ?? [],
  });
  const save = useMutation({
    mutationFn: async (v: { id: string; config: string }) => {
      const { error } = await supabase.from("subscriptions").update({ config: v.config || null }).eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["adminSubs"] }),
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="space-y-3">
      {(data ?? []).map((s) => (
        <div key={s.id} className={`rounded-2xl border bg-card p-4 ${s.config ? "border-border" : "border-primary"}`}>
          <div className="text-sm">
            <b>{profiles?.[s.user_id]?.username}</b> · {s.plan_title} · {Number(s.price)} {s.currency === "tmt" ? "TMT" : "₽"} · bitiş {new Date(s.expires_at).toLocaleDateString()}
          </div>
          <NoteRow initial={s.config ?? ""} onSave={(c) => save.mutate({ id: s.id, config: c })} placeholder="VPN anahtarı / config (vless://...)" />
        </div>
      ))}
    </div>
  );
}

type Plan = Tables<"plans">;
const emptyPlan = { title: "", duration_days: 30, price_rub: 0, price_tmt: 0, traffic_gb_month: 80, is_trial: false, active: true, sort: 10, countries: "", features: "", color: "", badge: "", description: "" };

function PlansAdmin() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["adminPlans"],
    queryFn: async () => (await supabase.from("plans").select("*").order("sort")).data ?? [],
  });
  const done = () => { qc.invalidateQueries({ queryKey: ["adminPlans"] }); qc.invalidateQueries({ queryKey: ["plans"] }); toast.success("Kaydedildi"); };
  const upsert = useMutation({
    mutationFn: async (p: Partial<Plan>) => {
      const { id, created_at: _c, ...rest } = p;
      const { error } = id ? await supabase.from("plans").update(rest).eq("id", id) : await supabase.from("plans").insert({ ...emptyPlan, ...rest });
      if (error) throw error;
    },
    onSuccess: done,
    onError: (e) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("plans").delete().eq("id", id); if (error) throw error; },
    onSuccess: done,
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Başlık sadece sayı ise (ör. "1") sitede "1 ay" olarak gösterilir.</p>
      {(data ?? []).map((p) => <PlanRow key={p.id} plan={p} onSave={(v) => upsert.mutate(v)} onDelete={() => del.mutate(p.id)} />)}
      <PlanRow plan={emptyPlan} onSave={(v) => upsert.mutate(v)} />
    </div>
  );
}

function PlanRow({ plan, onSave, onDelete }: { plan: Partial<Plan>; onSave: (p: Partial<Plan>) => void; onDelete?: () => void }) {
  const [p, setP] = useState(plan);
  const num = (k: keyof Plan, label: string) => (
    <label className="text-xs text-muted-foreground">{label}
      <input type="number" className={`${input} mt-1 block w-24`} value={String(p[k] ?? 0)} onChange={(e) => setP({ ...p, [k]: Number(e.target.value) })} />
    </label>
  );
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4">
      <label className="text-xs text-muted-foreground">Başlık
        <input className={`${input} mt-1 block w-32`} value={p.title ?? ""} onChange={(e) => setP({ ...p, title: e.target.value })} />
      </label>
      {num("duration_days", "Gün")}{num("price_rub", "₽")}{num("price_tmt", "TMT")}{num("traffic_gb_month", "GB/ay")}{num("sort", "Sıra")}
      <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={!!p.is_trial} onChange={(e) => setP({ ...p, is_trial: e.target.checked })} /> Deneme</label>
      <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={!!p.active} onChange={(e) => setP({ ...p, active: e.target.checked })} /> Aktif</label>
      <label className="text-xs text-muted-foreground">Rozet
        <input className={`${input} mt-1 block w-28`} value={p.badge ?? ""} onChange={(e) => setP({ ...p, badge: e.target.value })} placeholder="Popular" />
      </label>
      <label className="text-xs text-muted-foreground">Renk
        <span className="mt-1 flex items-center gap-1">
          <input type="color" className="h-9 w-10 rounded border border-input" value={p.color || "#e8592a"} onChange={(e) => setP({ ...p, color: e.target.value })} />
          {p.color && <button className="text-xs underline" onClick={() => setP({ ...p, color: "" })}>sıfırla</button>}
        </span>
      </label>
      <label className="w-full text-xs text-muted-foreground">Kısa açıklama
        <input className={`${input} mt-1 block w-full`} value={p.description ?? ""} onChange={(e) => setP({ ...p, description: e.target.value })} />
      </label>
      <label className="w-full text-xs text-muted-foreground">Ülkeler (virgülle: 🇷🇺 Russia, 🇩🇪 Germany)
        <input className={`${input} mt-1 block w-full`} value={p.countries ?? ""} onChange={(e) => setP({ ...p, countries: e.target.value })} />
      </label>
      <label className="w-full text-xs text-muted-foreground">Özellikler (her satıra bir tane)
        <textarea rows={3} className={`${input} mt-1 block w-full`} value={p.features ?? ""} onChange={(e) => setP({ ...p, features: e.target.value })} />
      </label>
      <button className={btn} onClick={() => { onSave(p); if (!plan.id) setP(emptyPlan); }}>{plan.id ? "Kaydet" : "Ekle"}</button>
      {onDelete && <button className="rounded-full border border-border px-4 py-1.5 text-sm" onClick={() => confirm("Silinsin mi?") && onDelete()}>Sil</button>}
    </div>
  );
}

function Chats({ meId }: { meId: string }) {
  const { data: profiles } = useProfilesMap();
  const [sel, setSel] = useState<string | null>(null);
  const { data: threads } = useQuery({
    queryKey: ["threads"],
    refetchInterval: 5000,
    queryFn: async () => {
      const { data } = await supabase.from("messages").select("user_id, created_at, body, sender_id").order("created_at", { ascending: false }).limit(1000);
      const seen = new Map<string, { last: string; body: string | null; fromUser: boolean }>();
      for (const m of data ?? []) if (!seen.has(m.user_id)) seen.set(m.user_id, { last: m.created_at, body: m.body, fromUser: m.sender_id === m.user_id });
      return [...seen.entries()];
    },
  });
  const selP = sel ? profiles?.[sel] : undefined;
  return (
    <div className="grid gap-4 md:grid-cols-[280px_1fr]">
      <div className="max-h-[70vh] space-y-1 overflow-y-auto rounded-2xl border border-border bg-card p-2">
        {(threads ?? []).map(([uid, info]) => {
          const p = profiles?.[uid];
          return (
            <button key={uid} onClick={() => setSel(uid)} className={`block w-full rounded-xl p-3 text-left ${sel === uid ? "bg-secondary" : "hover:bg-secondary/60"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold">{p?.username ?? "…"}</span>
                {info.fromUser && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
              </div>
              <div className="truncate text-xs text-muted-foreground">{info.body ?? "📷"}</div>
            </button>
          );
        })}
      </div>
      {sel ? (
        <Chat key={sel} threadUserId={sel} meId={meId} header={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <PresenceLabel lastSeen={selP?.last_seen} name={selP?.username ?? ""} />
            <div className="font-mono text-xs text-muted-foreground">
              {selP?.tg_username && <a className="text-primary" href={`https://t.me/${selP.tg_username}`} target="_blank" rel="noreferrer">@{selP.tg_username}</a>} · {Number(selP?.balance_rub ?? 0)}₽ / {Number(selP?.balance_tmt ?? 0)} TMT
            </div>
          </div>
        } />
      ) : <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">Bir sohbet seçin</div>}
    </div>
  );
}
