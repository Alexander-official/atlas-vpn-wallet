import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { filterUsers, USER_FILTERS, type UserProfile, type UserSubscription } from "@/lib/admin-users";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { giftPlan } from "@/lib/vpn.functions";
import { supabase } from "@/integrations/supabase/client";
import { isOnline, useIsAdmin } from "@/lib/auth";
import { ArrowLeft, ChevronDown, ChevronRight, Search, X } from "lucide-react";
import { Chat, PresenceLabel, PHONE_FULLSCREEN_CHAT, chatChannel, type ChatChannel } from "@/components/Chat";
import type { Tables } from "@/integrations/supabase/types";
import type { Lang } from "@/lib/i18n";
import type { PlanTr, TrField } from "@/components/Plans";
import { NEW_YEAR_QUERY_KEY, useNewYearSetting } from "@/components/NewYear";
import { parseCountries, serializeCountries, editorText, type CountryRow } from "@/lib/plan-editor";
import { AdminPassword } from "@/components/AdminPassword";
import { ShopAdmin } from "@/components/admin/ShopAdmin";
import { StorefrontAdmin } from "@/components/admin/StorefrontAdmin";
import { LookAdmin } from "@/components/admin/LookAdmin";
import { OrdersAdmin } from "@/components/admin/OrdersAdmin";
import { ExchangeAdmin } from "@/components/admin/ExchangeAdmin";
import { BinanceAdmin } from "@/components/BinanceAdmin";
import { activateTelegramBot, testTelegramNotification } from "@/lib/notify.functions";

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: z.object({ userQ: z.string().optional(), userFilter: z.string().optional(), userSort: z.string().optional(), userPage: z.number().optional(), userId: z.string().optional(), tab: z.string().optional(), chatUser: z.string().optional(), chatKind: z.string().optional(), historyPage: z.number().optional() }),
  beforeLoad: ({ context }) => { if (!context.isAdmin) throw redirect({ to: "/dashboard" }); },
  head: () => ({ meta: [{ title: "Panel — ShopZara" }, { name: "description", content: "ShopZara." }, { name: "robots", content: "noindex" }, { property: "og:title", content: "ShopZara" }, { property: "og:description", content: "ShopZara." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AdminPage,
});

const TABS = ["Mesajlar", "Siparişler", "Ödemeler", "Döviz", "Kullanıcılar", "Ürünler", "Vitrin", "Görünüm", "Abonelikler", "Tarifeler", "Ayarlar"] as const;
const input = "rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary";
const btn = "rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground disabled:opacity-50";

function useProfilesMap() {
  return useQuery({
    queryKey: ["allProfiles"],
    refetchInterval: 30000,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("id, username, tg_username, last_seen, balance_rub, balance_tmt, created_at, trial_used");
      return Object.fromEntries((data ?? []).map((p) => [p.id, p]));
    },
  });
}

function AdminPage() {
  const { userId } = Route.useRouteContext();
  const { data: isAdmin, isLoading } = useIsAdmin(userId);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab = TABS.find((t) => t === search.tab) ?? "Mesajlar";
  const setTab = (next: (typeof TABS)[number]) => navigate({ to: ".", search: (prev) => ({ ...prev, tab: next }) });
  if (isLoading) return null;
  if (!isAdmin) return <main className="mx-auto max-w-6xl px-4 py-20 text-muted-foreground">403</main>;
  return (
    <main className="mx-auto max-w-6xl px-3 py-6 sm:px-4 sm:py-10">
      <div className="mb-5 flex flex-nowrap gap-2 overflow-x-auto pb-2 sm:mb-6 sm:flex-wrap sm:overflow-visible sm:pb-0">
        {TABS.map((x) => (
          <button key={x} onClick={() => setTab(x)} className={`shrink-0 rounded-full border px-4 py-2 text-sm ${tab === x ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{x}</button>
        ))}
      </div>
      {tab === "Siparişler" && <OrdersAdmin />}
      {tab === "Ürünler" && <ShopAdmin />}
      {tab === "Vitrin" && <StorefrontAdmin />}
      {tab === "Görünüm" && <LookAdmin />}
      {tab === "Döviz" && <ExchangeAdmin />}
      {tab === "Ödemeler" && <Topups />}
      {tab === "Abonelikler" && <Subs />}
      {tab === "Kullanıcılar" && <Users />}
      {tab === "Tarifeler" && <PlansAdmin />}
      {tab === "Ayarlar" && <SiteSettings />}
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
    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
      <input className={`${input} min-w-0 flex-1 font-mono`} value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} />
      <button className="self-start rounded-full border border-border px-4 py-2 text-sm sm:self-auto" onClick={() => { onSave(v); toast.success("Kaydedildi"); }}>Kaydet</button>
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
            <b>{profiles?.[s.user_id]?.username}</b> · {s.plan_title} · {s.is_gift ? <span className="font-semibold text-primary">HEDİYE</span> : `${Number(s.price)} ${s.currency === "tmt" ? "TMT" : "₽"}`} · bitiş {new Date(s.expires_at).toLocaleDateString()}
          </div>
          <NoteRow initial={s.config ?? ""} onSave={(c) => save.mutate({ id: s.id, config: c })} placeholder="VPN anahtarı / config (vless://...)" />
        </div>
      ))}
    </div>
  );
}

type Plan = Tables<"plans">;
type Draft = Omit<Plan, "id" | "created_at"> & { id?: string };
const emptyPlan: Draft = { title: "", duration_days: 30, price_rub: 0, price_tmt: 0, traffic_gb_month: 80, is_trial: false, active: true, sort: 100, countries: "", features: "", color: "", badge: "", description: "", translations: {} };
const COLORS = ["", "#e8592a", "#16a34a", "#2563eb", "#9333ea", "#db2777", "#ca8a04", "#0f172a"];
const LANG_TABS: { id: Lang; label: string }[] = [{ id: "ru", label: "🇷🇺 Rusça" }, { id: "tr", label: "🇹🇷 Türkçe" }, { id: "en", label: "🇬🇧 İngilizce" }, { id: "tk", label: "🇹🇲 Türkmence" }];
const FLAG_OPTIONS = ["🌐", "🇷🇺", "🇹🇲", "🇹🇷", "🇬🇧", "🇺🇸", "🇩🇪", "🇳🇱", "🇫🇷", "🇮🇹", "🇪🇸", "🇰🇿", "🇺🇿", "🇺🇦", "🇦🇪", "🇨🇳"];
function PlansAdmin() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Draft | null>(null);
  const { data } = useQuery({
    queryKey: ["adminPlans"],
    queryFn: async () => { const { data, error } = await supabase.from("plans").select("*").order("sort"); if (error) throw error; return data ?? []; },
  });
  const list = data ?? [];
  const refresh = () => { qc.invalidateQueries({ queryKey: ["adminPlans"] }); qc.invalidateQueries({ queryKey: ["plans"] }); };
  const upsert = useMutation({
    mutationFn: async (d: Draft) => {
      const { id, ...rest } = d;
      const { error } = id ? await supabase.from("plans").update(rest).eq("id", id).select("id").single() : await supabase.from("plans").insert(rest).select("id").single();
      if (error) throw error;
    },
    onSuccess: () => { refresh(); toast.success("Kaydedildi"); setEditing(null); },
    onError: (e) => toast.error(e.message),
  });
  const patch = useMutation({
    mutationFn: async (v: { id: string; values: Partial<Plan> }) => { const { error } = await supabase.from("plans").update(v.values).eq("id", v.id); if (error) throw error; },
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("plans").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { refresh(); toast.success("Silindi"); },
    onError: () => toast.error("Silinemedi: bu tarifeyle satın alma yapılmış. Bunun yerine gizleyin (Aktif kapalı)."),
  });
  const move = (i: number, dir: -1 | 1) => {
    const a = list[i]; const b = list[i + dir];
    if (!a || !b) return;
    patch.mutate({ id: a.id, values: { sort: b.sort === a.sort ? a.sort + dir : b.sort } });
    patch.mutate({ id: b.id, values: { sort: a.sort } });
  };
  if (editing) return <PlanEditor initial={editing} saving={upsert.isPending} onCancel={() => setEditing(null)} onSave={(d) => upsert.mutate(d)} />;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{list.length} tarife · sıralamak için oklar, düzenlemek için satıra tıklayın</p>
        <button className={btn} onClick={() => setEditing({ ...emptyPlan, sort: (list.at(-1)?.sort ?? 0) + 10 })}>+ Yeni tarife</button>
      </div>
      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {list.map((p, i) => (
          <div key={p.id} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:flex ${p.active ? "" : "opacity-50"}`}>
            <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setEditing(p)}>
              <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: p.color || "var(--primary)" }} />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{editorText(p, "tr", "title") || `${p.duration_days} gün`} {p.is_trial && <span className="ml-1 rounded-full bg-secondary px-2 text-xs">deneme</span>} {editorText(p, "tr", "badge") && <span className="ml-1 rounded-full border border-border px-2 text-xs">{editorText(p, "tr", "badge")}</span>}</span>
                <span className="block font-mono text-xs text-muted-foreground">{p.duration_days} gün · {Number(p.price_rub)}₽ / {Number(p.price_tmt)} TMT · {p.traffic_gb_month} GB</span>
              </span>
            </button>
            <div className="col-span-2 flex flex-wrap shrink-0 items-center gap-2 sm:col-span-1">
              <label className="mr-2 flex items-center gap-1 text-xs"><input type="checkbox" checked={p.active} onChange={(e) => patch.mutate({ id: p.id, values: { active: e.target.checked } })} /> Aktif</label>
              <button aria-label="Yukarı" disabled={i === 0} className="rounded-full border border-border px-2 py-1 text-xs disabled:opacity-30" onClick={() => move(i, -1)}>↑</button>
              <button aria-label="Aşağı" disabled={i === list.length - 1} className="rounded-full border border-border px-2 py-1 text-xs disabled:opacity-30" onClick={() => move(i, 1)}>↓</button>
              <button className="rounded-full border border-border px-3 py-1 text-xs" onClick={() => setEditing(p)}>Düzenle</button>
              <button className="rounded-full border border-border px-3 py-1 text-xs" onClick={() => { const { id: _i, created_at: _c, ...rest } = p; setEditing({ ...rest, title: `${p.title} (kopya)`, sort: p.sort + 1 }); }}>Kopyala</button>
              <button className="rounded-full border border-destructive/40 px-3 py-1 text-xs text-destructive" onClick={() => confirm(`"${p.title}" silinsin mi?`) && del.mutate(p.id)}>Sil</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PlanEditor({ initial, saving, onSave, onCancel }: { initial: Draft; saving: boolean; onSave: (d: Draft) => void; onCancel: () => void }) {
  const [d, setD] = useState<Draft>(initial);
  const [lang, setLang] = useState<Lang>("tr");
  const tr = (d.translations && typeof d.translations === "object" && !Array.isArray(d.translations) ? d.translations : {}) as PlanTr;
  const cur = tr[lang] ?? {};
  const [countriesByLang, setCountriesByLang] = useState<Partial<Record<Lang, CountryRow[]>>>(() => Object.fromEntries(LANG_TABS.map(({ id }) => [id, parseCountries(editorText(initial, id, "countries"))])));
  const [featuresByLang, setFeaturesByLang] = useState<Partial<Record<Lang, string[]>>>(() => Object.fromEntries(LANG_TABS.map(({ id }) => [id, editorText(initial, id, "features").split("\n").filter(Boolean)])));
  const saveDraft = () => {
    const translations = Object.fromEntries(LANG_TABS.map(({ id }) => [id, { ...tr[id], countries: serializeCountries(countriesByLang[id] ?? []), features: (featuresByLang[id] ?? []).map((x) => x.trim()).filter(Boolean).join("\n") }]));
    onSave({ ...d, translations });
  };
  const setTr = (f: TrField, v: string) => setD({ ...d, translations: { ...tr, [lang]: { ...cur, [f]: v } } });
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD({ ...d, [k]: v });
  const field = "block text-xs font-medium text-muted-foreground";
  const numIn = (k: "duration_days" | "price_rub" | "price_tmt" | "traffic_gb_month", label: string) => (
    <label className={field}>{label}<input type="number" min={0} className={`${input} mt-1 w-full`} value={String(d[k])} onChange={(e) => set(k, Number(e.target.value))} /></label>
  );
  const accent = d.color || "var(--primary)";
  const featureRows = featuresByLang[lang] ?? [];
  const countryRows = countriesByLang[lang] ?? [];
  const pv = (f: TrField) => f === "countries" ? serializeCountries(countryRows) : f === "features" ? featureRows.join("\n") : editorText(d, lang, f);
  const setFeatures = (rows: string[]) => setFeaturesByLang((prev) => ({ ...prev, [lang]: rows }));
  const setCountries = (rows: CountryRow[]) => setCountriesByLang((prev) => ({ ...prev, [lang]: rows }));
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-3xl">{d.id ? "Tarifeyi düzenle" : "Yeni tarife"}</h2>
          <button className="text-sm text-muted-foreground underline" onClick={onCancel}>← Listeye dön</button>
        </div>
        <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <div className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Genel</div>
          <label className={field}>Varsayılan başlık (sadece sayı yazarsanız "1 ay" gibi gösterilir)<input className={`${input} mt-1 w-full`} value={d.title} onChange={(e) => set("title", e.target.value)} /></label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {numIn("duration_days", "Süre (gün)")}{numIn("price_rub", "Fiyat ₽")}{numIn("price_tmt", "Fiyat TMT")}{numIn("traffic_gb_month", "Toplam trafik (GB)")}
          </div>
          <div className="flex flex-wrap gap-5 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={d.active} onChange={(e) => set("active", e.target.checked)} /> Sitede göster</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={d.is_trial} onChange={(e) => set("is_trial", e.target.checked)} /> Deneme tarifesi (hesap başına 1 kez)</label>
          </div>
          <div>
            <div className={field}>Renk</div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {COLORS.map((c) => (
                <button key={c || "def"} aria-label={c || "varsayılan"} onClick={() => set("color", c)} className={`h-8 w-8 rounded-full border-2 ${d.color === c ? "border-foreground" : "border-transparent"}`} style={{ background: c || "var(--primary)" }} />
              ))}
              <input type="color" className="h-8 w-10 rounded border border-input" value={d.color || "#e8592a"} onChange={(e) => set("color", e.target.value)} />
            </div>
          </div>
        </section>
        <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <div className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Metinler — her dil için ayrı</div>
          <div className="flex flex-wrap gap-2">
            {LANG_TABS.map((l) => {
              const filled = Object.values(tr[l.id] ?? {}).some((v) => v?.trim());
              return <button key={l.id} aria-label={l.label} aria-pressed={lang === l.id} onClick={() => setLang(l.id)} className={`rounded-full border px-3 py-1 text-sm ${lang === l.id ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{l.label}<span aria-hidden>{filled ? " ●" : ""}</span></button>;
            })}
          </div>
          <p className="text-xs text-muted-foreground">Şu anda {LANG_TABS.find((l) => l.id === lang)?.label} metinlerini düzenliyorsunuz. Diğer diller ayrı saklanır; boş alanlar önizlemede başka dilden doldurulmaz.</p>
          <label className={field}>Başlık<input className={`${input} mt-1 w-full`} value={editorText(d, lang, "title")} onChange={(e) => setTr("title", e.target.value)} placeholder="Bu dilde tarife başlığı" /></label>
          <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
            <label className={field}>Kısa açıklama<input className={`${input} mt-1 w-full`} value={editorText(d, lang, "description")} onChange={(e) => setTr("description", e.target.value)} placeholder="Bu dilde kısa açıklama" /></label>
            <label className={field}>Rozet<input className={`${input} mt-1 w-full`} value={editorText(d, lang, "badge")} onChange={(e) => setTr("badge", e.target.value)} placeholder="Bu dilde rozet" /></label>
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className={field}>Ülkeler ve bayraklar</span>
              <button type="button" className="rounded-full border border-border px-3 py-1 text-xs" onClick={() => setCountries([...countryRows, { flag: "🌐", name: "" }])}>+ Ülke ekle</button>
            </div>
            <div className="space-y-2">
              {countryRows.map((row, i) => (
                <div key={i} className="grid grid-cols-[92px_minmax(0,1fr)_auto] gap-2">
                  <select aria-label={`Bayrak ${i + 1}`} className={input} value={row.flag} onChange={(e) => setCountries(countryRows.map((r, j) => j === i ? { ...r, flag: e.target.value } : r))}>
                    {!FLAG_OPTIONS.includes(row.flag) && <option value={row.flag}>{row.flag}</option>}
                    {FLAG_OPTIONS.map((flag) => <option key={flag} value={flag}>{flag}</option>)}
                  </select>
                  <input aria-label={`Ülke adı ${i + 1}`} className={input} value={row.name} placeholder="Ülke adı" onChange={(e) => setCountries(countryRows.map((r, j) => j === i ? { ...r, name: e.target.value } : r))} />
                  <button type="button" aria-label={`Ülkeyi sil ${i + 1}`} className="rounded-lg border border-destructive/40 px-3 text-xs text-destructive" onClick={() => setCountries(countryRows.filter((_, j) => j !== i))}>Sil</button>
                </div>
              ))}
              {!countryRows.length && <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">Ülke yok. Bayrak ve ülke adı eklemek için “Ülke ekle” düğmesini kullanın.</p>}
            </div>
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className={field}>Özellik satırları</span>
              <button type="button" className="rounded-full border border-border px-3 py-1 text-xs" onClick={() => setFeatures([...featureRows, ""])}>+ Satır ekle</button>
            </div>
            <div className="space-y-2">
              {featureRows.map((feature, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-5 shrink-0 text-center font-mono text-xs text-muted-foreground">{i + 1}</span>
                  <input aria-label={`Özellik ${i + 1}`} className={`${input} min-w-0 flex-1`} value={feature} placeholder={lang === "ru" ? "Работает на всех операторах" : lang === "tr" ? "Tüm operatörlerde çalışır" : lang === "en" ? "Works on all carriers" : "Ähli operatorlarda işleýär"} onChange={(e) => setFeatures(featureRows.map((r, j) => j === i ? e.target.value : r))} />
                  <button type="button" aria-label={`Özelliği sil ${i + 1}`} className="rounded-lg border border-destructive/40 px-3 py-2 text-xs text-destructive" onClick={() => setFeatures(featureRows.filter((_, j) => j !== i))}>Sil</button>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Her satır kartta ayrı bir ✓ maddesi olarak görünür. Çeviriyi bu dil için yazın; diğer dilin metnini buraya kopyalamayın.</p>
          </div>
        </section>
        <div className="flex gap-2">
          <button disabled={saving || !d.title.trim()} className={btn} onClick={saveDraft}>{d.id ? "Kaydet" : "Tarifeyi ekle"}</button>
          <button className="rounded-full border border-border px-4 py-1.5 text-sm" onClick={onCancel}>Vazgeç</button>
        </div>
      </div>
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <div className="mb-2 font-mono text-xs uppercase tracking-widest text-muted-foreground">Önizleme · {lang.toUpperCase()}</div>
        <div className="relative rounded-2xl border border-t-4 border-border bg-card p-6" style={{ borderTopColor: accent }}>
          {pv("badge") && <span className="absolute -top-3 right-5 rounded-full px-3 py-0.5 font-mono text-[11px] uppercase text-white" style={{ background: accent }}>{pv("badge")}</span>}
          <div className="font-mono text-xs text-muted-foreground">{d.duration_days} gün</div>
          <div className="mt-2 font-display text-4xl">{pv("title") || "—"}</div>
          {pv("description") && <p className="mt-2 text-sm text-muted-foreground">{pv("description")}</p>}
          <div className="mt-4 font-mono text-xl" style={{ color: d.color || undefined }}>{d.price_rub} ₽ <span className="text-sm text-muted-foreground">/ {d.price_tmt} TMT</span></div>
          <ul className="mt-4 space-y-1 text-sm">
            <li><span style={{ color: accent }}>✓</span> {d.traffic_gb_month} GB</li>
            {pv("features").split("\n").filter((f) => f.trim()).map((f) => <li key={f}><span style={{ color: accent }}>✓</span> {f}</li>)}
          </ul>
          <div className="mt-4 flex flex-wrap gap-1.5">{pv("countries").split(",").filter((c) => c.trim()).map((c) => <span key={c} className="rounded-full border border-border px-2.5 py-0.5 text-xs">{c.trim()}</span>)}</div>
        </div>
      </aside>
    </div>
  );
}

function SiteSettings() {
  const qc = useQueryClient();
  const { data: enabled = false, isLoading } = useNewYearSetting();
  const activateBot = useServerFn(activateTelegramBot);
  const botActivation = useMutation({ mutationFn: async () => { const r = await activateBot(); if (!r.ok) throw new Error(r.error); }, onSuccess: () => toast.success("Telegram yönetim botu etkinleştirildi. /start gönderin."), onError: (e) => toast.error(e.message) });
  const sendTestNotification = useServerFn(testTelegramNotification);
  const testNotification = useMutation({
    mutationFn: async () => {
      const result = await sendTestNotification();
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: () => toast.success("Test bildirimi Telegram'a gönderildi"),
    onError: (e) => toast.error(e.message),
  });
  const update = useMutation({
    mutationFn: async (next: boolean) => {
      const { error } = await supabase.from("site_settings").update({ enabled: next, updated_at: new Date().toISOString() }).eq("key", "new_year");
      if (error) throw error;
    },
    onMutate: async (next) => {
      await qc.cancelQueries({ queryKey: NEW_YEAR_QUERY_KEY });
      const previous = qc.getQueryData<boolean>(NEW_YEAR_QUERY_KEY);
      qc.setQueryData<boolean>(NEW_YEAR_QUERY_KEY, next);
      return { previous };
    },
    onSuccess: (_data, next) => toast.success(next ? "Yeni yıl süsleri açıldı" : "Yeni yıl süsleri kapatıldı"),
    onError: (e, _next, context) => {
      if (context?.previous !== undefined) qc.setQueryData<boolean>(NEW_YEAR_QUERY_KEY, context.previous);
      toast.error(e.message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: NEW_YEAR_QUERY_KEY }),
  });

  return (
    <section className="glass-card max-w-2xl rounded-[28px] p-6">
      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">Site görünümü</div>
      <h2 className="mt-2 font-display text-2xl font-bold">Yeni yıl eklentileri</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">Işık zinciri ve yumuşak kar yağışı bütün sayfalarda gösterilir. Hareket azaltma tercihi olan ziyaretçilerde kar animasyonu çalışmaz.</p>
      <label className="mt-6 flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-border bg-secondary/35 p-4">
        <span>
          <span className="block text-sm font-semibold">Yeni yıl süsleri</span>
          <span className="mt-1 block text-xs text-muted-foreground">{enabled ? "Şu anda herkes için açık" : "Şu anda herkes için kapalı"}</span>
        </span>
        <input
          type="checkbox"
          aria-label="Yeni yıl süsleri"
          checked={enabled}
          disabled={isLoading || update.isPending}
          onChange={(e) => update.mutate(e.target.checked)}
          className="h-5 w-5 accent-[var(--primary)]"
        />
      </label>
      <div className="mt-6 border-t border-border pt-6">
        <h3 className="font-display text-xl font-bold">Telegram bildirimleri</h3>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Satış, bakiye talebi ve destek mesajları @shopzara_bot üzerinden yöneticiye gönderilir.</p>
        <button disabled={testNotification.isPending} onClick={() => testNotification.mutate()} className="primary-button mt-4 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50">
          {testNotification.isPending ? "Gönderiliyor…" : "Test bildirimi gönder"}
        </button>
        <button disabled={botActivation.isPending} onClick={() => botActivation.mutate()} className="mt-3 rounded-xl border border-border px-4 py-2.5 text-sm disabled:opacity-50">Yönetim botunu etkinleştir</button>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">Botta /start: ödeme onayı, kullanıcı bakiyesi, destek yanıtı, VPN hediyesi ve tarife komutları. Yalnız kayıtlı yönetici Telegram hesabı işlem yapabilir.</p>
      </div>
      <AdminPassword />
      <BinanceAdmin />
    </section>
  );
}

function Chats({ meId }: { meId: string }) {
  const { data: profiles } = useProfilesMap();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const sel = search.chatUser ?? null;
  const kind = chatChannel(search.chatKind);
  const setSel = (id: string | null, k: ChatChannel = "support") => navigate({ to: ".", search: (prev) => { const { chatUser: _u, chatKind: _k, ...rest } = prev; return { ...rest, ...(id ? { chatUser: id } : {}), ...(id && k === "topup" ? { chatKind: k } : {}) }; } });
  const { data: threads } = useQuery({
    queryKey: ["threads"],
    refetchInterval: 5000,
    queryFn: async () => {
      const { data } = await supabase.from("messages").select("user_id, created_at, body, sender_id, channel").order("created_at", { ascending: false }).limit(1000);
      // One row per customer and chat: support and top-up conversations are answered separately.
      const seen = new Map<string, { uid: string; channel: ChatChannel; body: string | null; fromUser: boolean }>();
      for (const m of data ?? []) { const key = `${m.user_id}:${m.channel}`; if (!seen.has(key)) seen.set(key, { uid: m.user_id, channel: chatChannel(m.channel), body: m.body, fromUser: m.sender_id === m.user_id }); }
      return [...seen.values()];
    },
  });
  const selP = sel ? profiles?.[sel] : undefined;
  return (
    <div className="grid gap-4 md:grid-cols-[280px_1fr]">
      <div className={`${sel ? "hidden md:block" : "block"} max-h-[70vh] space-y-1 overflow-y-auto rounded-2xl border border-border bg-card p-2`}>
        {(threads ?? []).map((info) => {
          const uid = info.uid;
          const on = sel === uid && kind === info.channel;
          const p = profiles?.[uid];
          return (
            <button key={`${uid}:${info.channel}`} onClick={() => setSel(uid, info.channel)} className={`block w-full rounded-xl p-3 text-left ${on ? "bg-secondary" : "hover:bg-secondary/60"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2"><span className="truncate font-semibold">{p?.username ?? "…"}</span><span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${info.channel === "topup" ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground"}`}>{info.channel === "topup" ? "Para yükleme" : "Destek"}</span></span>
                {info.fromUser && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
              </div>
              <div className="truncate text-xs text-muted-foreground">{info.body ?? "📷"}</div>
            </button>
          );
        })}
      </div>
      {sel ? (
        <Chat key={`${sel}:${kind}`} threadUserId={sel} channel={kind} meId={meId} className={PHONE_FULLSCREEN_CHAT} header={
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <div className="flex min-w-0 items-center gap-2.5"><button type="button" aria-label="Sohbetlere dön" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border bg-secondary/60 text-muted-foreground md:hidden" onClick={() => setSel(null)}><ArrowLeft className="h-5 w-5" /></button><PresenceLabel lastSeen={selP?.last_seen} name={`${selP?.username ?? ""} · ${kind === "topup" ? "Para yükleme" : "Destek"}`} /></div>
            <div className="text-right font-mono text-xs leading-5 text-muted-foreground">
              {selP?.tg_username && <a className="text-primary" href={`https://t.me/${selP.tg_username}`} target="_blank" rel="noreferrer">@{selP.tg_username}</a>} · {Number(selP?.balance_rub ?? 0)}₽ / {Number(selP?.balance_tmt ?? 0)} TMT
            </div>
          </div>
        } footer={<UserTools userId={sel} collapsibleOnPhone />} />
      ) : <div className="hidden rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground md:block">Bir sohbet seçin</div>}
    </div>
  );
}

function useAdminRefresh() {
  const qc = useQueryClient();
  return () => ["adminTopups", "allProfiles", "userTopups", "adminSubs", "adminUserSubscriptions", "userPaymentHistory"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
}

function ManualBalance({ userId }: { userId: string }) {
  const refresh = useAdminRefresh();
  const [cur, setCur] = useState<"rub" | "tmt">("rub");
  const [amt, setAmt] = useState("");
  const m = useMutation({
    mutationFn: async () => {
      const a = Number(amt);
      if (!a) throw new Error("Tutar girin");
      const { error } = await supabase.rpc("admin_adjust_balance", { p_user: userId, p_currency: cur, p_amount: a });
      if (error) throw new Error(error.message.includes("insufficient") ? "Bakiye eksiye düşemez" : error.message);
    },
    onSuccess: () => { toast.success("Bakiye güncellendi"); setAmt(""); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <form className="grid grid-cols-[76px_minmax(0,1fr)] gap-2 sm:flex sm:flex-wrap sm:items-center" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <select aria-label="Para birimi" className={input} value={cur} onChange={(e) => setCur(e.target.value as "rub" | "tmt")}><option value="rub">₽</option><option value="tmt">TMT</option></select>
      <input aria-label="Manuel tutar" type="number" step="any" className={`${input} min-w-0 sm:w-32`} value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="+100 / -50" />
      <button disabled={m.isPending} className={`${btn} col-span-2 py-2.5 sm:col-span-1 sm:py-1.5`}>Bakiye yükle</button>
    </form>
  );
}

function GiftVpn({ userId }: { userId: string }) {
  const refresh = useAdminRefresh();
  const gift = useServerFn(giftPlan);
  const [planId, setPlanId] = useState("");
  const [currency, setCurrency] = useState<"rub" | "tmt">("rub");
  const { data: plans } = useQuery({
    queryKey: ["adminPlans"],
    queryFn: async () => { const { data, error } = await supabase.from("plans").select("*").order("sort"); if (error) throw error; return data ?? []; },
  });
  const selected = planId || plans?.[0]?.id || "";
  const m = useMutation({
    mutationFn: async () => {
      if (!selected) throw new Error("Önce tarife ekleyin");
      const result = await gift({ data: { userId, planId: selected, currency } });
      if (!result.ok) throw new Error(result.error);
      return result;
    },
    onSuccess: (result) => {
      toast.success(result.provisioned ? "Hediye açıldı, VPN anahtarı oluşturuldu" : "Hediye açıldı; panel hatası nedeniyle anahtarı Abonelikler sekmesinden girin");
      refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <form className="grid gap-2 sm:flex sm:flex-wrap sm:items-center" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <select aria-label="Hediye tarife" className={`${input} w-full min-w-0 sm:max-w-52`} value={selected} onChange={(e) => setPlanId(e.target.value)}>
        {(plans ?? []).map((p) => <option key={p.id} value={p.id}>{p.title} · {p.duration_days} gün{p.active ? "" : " (gizli)"}</option>)}
      </select>
      <select aria-label="VPN paneli" className={input} value={currency} onChange={(e) => setCurrency(e.target.value as "rub" | "tmt")}>
        <option value="rub">🇷🇺 RU panel</option><option value="tmt">🇹🇲 TM panel</option>
      </select>
      <button disabled={m.isPending || !selected} className={`${btn} py-2.5 sm:py-1.5`}>{m.isPending ? "Açılıyor…" : "VPN hediye et"}</button>
    </form>
  );
}

function UserTools({ userId, accountTools = true, collapsibleOnPhone = false }: { userId: string; accountTools?: boolean; collapsibleOnPhone?: boolean }) {
  const refresh = useAdminRefresh();
  const [open, setOpen] = useState(false);
  const { data: pending } = useQuery({
    queryKey: ["userTopups", userId],
    refetchInterval: 5000,
    queryFn: async () => (await supabase.from("topups").select("*").eq("user_id", userId).eq("status", "pending").order("created_at")).data ?? [],
  });
  const approve = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.rpc("approve_topup", { p_id: id }); if (error) throw error; },
    onSuccess: () => { toast.success("Onaylandı, bakiye yüklendi"); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const reject = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("topups").update({ status: "rejected" }).eq("id", id); if (error) throw error; },
    onSuccess: () => { toast.success("Reddedildi"); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  if (!accountTools && !(pending ?? []).length) return null;
  return (
    <div className={accountTools ? `shrink-0 space-y-2 border-b border-border bg-secondary/40 px-3 sm:px-4 ${collapsibleOnPhone ? "py-2 md:py-3" : "py-3"}` : "space-y-2"}>
      {(pending ?? []).map((x) => (
        <div key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/50 bg-card px-3 py-2 text-sm">
          <span>Ödeme talebi: <b>{Number(x.amount)} {x.method === "tmt" ? "TMT" : "₽"}</b></span>
          <span className="flex gap-2">
            <button className={btn} onClick={() => approve.mutate(x.id)}>Ödemeyi onayla</button>
            <button className="rounded-full border border-border px-3 py-1.5 text-sm" onClick={() => reject.mutate(x.id)}>Reddet</button>
          </span>
        </div>
      ))}
      {accountTools && collapsibleOnPhone && (
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-1 text-sm font-medium text-muted-foreground md:hidden">
          <span>Bakiye yükle · VPN hediye et</span>
          <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      )}
      {accountTools && <div className={`${collapsibleOnPhone && !open ? "hidden md:flex" : "flex"} flex-col gap-2`}>
        <ManualBalance userId={userId} />
        <GiftVpn userId={userId} />
      </div>}
    </div>
  );
}

function Users() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const updateSearch = (patch: Partial<typeof search>) => navigate({ to: ".", replace: true, search: (prev) => ({ ...prev, ...patch }) });
  const q = search.userQ ?? "";
  const filter = search.userFilter ?? "all";
  const sort = search.userSort ?? "newest";
  const selectedId = search.userId ?? null;
  const setSelectedId = (id: string | null) => updateSearch({ userId: id ?? undefined, historyPage: undefined });
  const profilesQuery = useQuery({
    queryKey: ["allProfiles", "userDirectory"], refetchInterval: 30000,
    queryFn: async () => {
      const rows: UserProfile[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await supabase.from("profiles").select("id, username, tg_username, last_seen, balance_rub, balance_tmt, created_at, trial_used").order("id").range(offset, offset + 499);
        if (error) throw error;
        rows.push(...data);
        if (data.length < 500) break;
      }
      return Object.fromEntries(rows.map((p) => [p.id, p]));
    },
  });
  const profiles = profilesQuery.data;
  const subscriptionsQuery = useQuery({
    queryKey: ["adminUserSubscriptions"], refetchInterval: 30000,
    queryFn: async () => {
      const rows: UserSubscription[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await supabase.from("subscriptions").select("id, user_id, plan_title, expires_at, is_gift, config").order("created_at", { ascending: false }).order("id").range(offset, offset + 499);
        if (error) throw error;
        rows.push(...data);
        if (data.length < 500) break;
      }
      return rows;
    },
  });
  const subscriptions = subscriptionsQuery.data ?? [];
  const now = Date.now();
  const all = filterUsers(Object.values(profiles ?? {}), subscriptions, "", "all", "name", now);
  const list = filterUsers(Object.values(profiles ?? {}), subscriptions, q, filter, sort, now);
  const pageCount = Math.max(1, Math.ceil(list.length / 20));
  const page = Math.min(pageCount, Math.max(1, Math.floor(search.userPage || 1)));
  const visible = list.slice((page - 1) * 20, page * 20);
  const selected = selectedId ? profiles?.[selectedId] : undefined;
  const selectedSubs = subscriptions.filter((s) => s.user_id === selectedId);
  const activeSubs = (userId: string) => all.find((p) => p.id === userId)?.active ?? 0;
  if (profilesQuery.isPending || subscriptionsQuery.isPending) return <p className="p-8 text-center text-muted-foreground">Kullanıcılar yükleniyor…</p>;
  if (profilesQuery.isError || subscriptionsQuery.isError) return <div role="alert" className="rounded-2xl border border-border p-6"><p>Kullanıcı bilgileri yüklenemedi. Tekrar deneyin.</p><button className={`${btn} mt-3`} onClick={() => { profilesQuery.refetch(); subscriptionsQuery.refetch(); }}>Tekrar dene</button></div>;

  if (selectedId) {
    if (!selected) return <button className="text-sm text-primary" onClick={() => setSelectedId(null)}>← Kullanıcı listesine dön</button>;
    return (
      <div className="space-y-4">
        <button className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" onClick={() => setSelectedId(null)}>← Tüm kullanıcılar</button>
        <section className="glass-card overflow-hidden rounded-[26px]">
          <div className="border-b border-border p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">Giriş adı</div>
                <h2 className="mt-1 break-words font-display text-3xl font-bold tracking-tight">{selected.username}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${isOnline(selected.last_seen) ? "bg-signal" : "bg-muted-foreground/40"}`} />{isOnline(selected.last_seen) ? "Çevrimiçi" : "Çevrimdışı"}</span>
                  {selected.tg_username && <a className="text-primary" href={`https://t.me/${selected.tg_username}`} target="_blank" rel="noreferrer">@{selected.tg_username}</a>}
                </div>
              </div>
              <button aria-label="Kullanıcı detayını kapat" className="rounded-xl border border-border p-2 text-muted-foreground hover:text-foreground" onClick={() => setSelectedId(null)}><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-2xl border border-border bg-secondary/30 p-3"><div className="text-xs text-muted-foreground">Ruble bakiyesi</div><div className="mt-1 font-display text-xl font-semibold">{Number(selected.balance_rub)} ₽</div></div>
              <div className="rounded-2xl border border-border bg-secondary/30 p-3"><div className="text-xs text-muted-foreground">TMT bakiyesi</div><div className="mt-1 font-display text-xl font-semibold">{Number(selected.balance_tmt)} TMT</div></div>
              <div className="rounded-2xl border border-border bg-secondary/30 p-3"><div className="text-xs text-muted-foreground">Kayıt tarihi</div><div className="mt-1 text-sm font-medium">{new Date(selected.created_at).toLocaleDateString("tr-TR")}</div></div>
              <div className="rounded-2xl border border-border bg-secondary/30 p-3"><div className="text-xs text-muted-foreground">Son görülme</div><div className="mt-1 text-sm font-medium">{new Date(selected.last_seen).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" })}</div></div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2"><button className={btn} onClick={() => navigate({ to: ".", search: (prev) => ({ ...prev, tab: "Mesajlar", chatUser: selected.id }) })}>Destek sohbetini aç</button><span className="w-full break-all font-mono text-[11px] text-muted-foreground">Hesap ID: {selected.id}</span></div>
            <div className="mt-3 text-xs text-muted-foreground">Deneme tarifesi: {selected.trial_used ? "kullanıldı" : "kullanılmadı"} · Aktif abonelik: {activeSubs(selected.id)}</div>
          </div>
          <div className="border-b border-border p-5 sm:p-6">
            <h3 className="font-display text-lg font-semibold">Abonelikler</h3>
            <div className="mt-3 space-y-2">
              {selectedSubs.length ? selectedSubs.map((s) => (
                <div key={s.id} className="flex flex-col gap-1 rounded-xl border border-border bg-secondary/25 px-3 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <span className="font-medium">{s.plan_title}{s.is_gift ? " · Hediye" : ""}</span>
                  <span className="text-xs text-muted-foreground">{Date.parse(s.expires_at) > now ? `${Math.ceil((Date.parse(s.expires_at) - now) / 86400000)} gün kaldı` : "Süresi dolmuş"} · Bitiş {new Date(s.expires_at).toLocaleDateString("tr-TR")} · {s.config ? "Anahtar hazır" : "Anahtar bekliyor"}</span>
                </div>
              )) : <p className="text-sm text-muted-foreground">Henüz abonelik yok.</p>}
            </div>
          </div>
          <UserPaymentHistory userId={selected.id} />
          <div className="p-5 sm:p-6">
            <h3 className="mb-4 font-display text-lg font-semibold">Kullanıcı işlemleri</h3>
            <div className="space-y-4">
              <div><div className="mb-2 text-xs font-medium text-muted-foreground">Manuel bakiye ekle / düş</div><ManualBalance userId={selected.id} /></div>
              <div><div className="mb-2 text-xs font-medium text-muted-foreground">VPN hediyesi</div><GiftVpn userId={selected.id} /></div>
              <UserTools userId={selected.id} accountTools={false} />
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div><h2 className="font-display text-2xl font-bold">Kullanıcılar</h2><p className="mt-1 text-sm text-muted-foreground">Hesapları, bakiyeleri ve VPN durumunu tek yerden takip edin.</p></div>
        <button className="shrink-0 rounded-xl border border-border px-3 py-2 text-sm disabled:opacity-50" disabled={profilesQuery.isFetching || subscriptionsQuery.isFetching} onClick={() => { profilesQuery.refetch(); subscriptionsQuery.refetch(); }}>{profilesQuery.isFetching || subscriptionsQuery.isFetching ? "Yenileniyor…" : "Yenile"}</button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[{ label: "Toplam kullanıcı", value: all.length, filter: "all" }, { label: "Çevrimiçi", value: all.filter((p) => p.online).length, filter: "online" }, { label: "Aktif VPN", value: all.filter((p) => p.active > 0).length, filter: "active" }, { label: "7 gün içinde bitiyor", value: all.filter((p) => p.expiring).length, filter: "expiring" }].map((stat) => <button key={stat.label} onClick={() => updateSearch({ userFilter: stat.filter, userPage: 1 })} className="glass-card rounded-2xl p-4 text-left"><span className="block text-xs text-muted-foreground">{stat.label}</span><span className="mt-2 block font-display text-3xl font-semibold">{stat.value}</span></button>)}
      </div>
      <div className="rounded-2xl border border-border bg-card p-3 sm:p-4">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
          <label className="relative block min-w-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input aria-label="Kullanıcı ara" className={`${input} w-full py-2.5 pl-10`} placeholder="Giriş adı, Telegram veya hesap ID…" value={q} onChange={(e) => updateSearch({ userQ: e.target.value || undefined, userPage: 1 })} />
          </label>
          <select aria-label="Kullanıcı sıralaması" value={sort} className={`${input} min-w-0`} onChange={(e) => updateSearch({ userSort: e.target.value, userPage: 1 })}><option value="newest">En yeni kayıt</option><option value="name">Giriş adı A–Z</option><option value="seen">Son görülme</option><option value="rub">Ruble bakiyesi ↓</option><option value="tmt">TMT bakiyesi ↓</option></select>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">{USER_FILTERS.map((item) => <button key={item.value} aria-pressed={filter === item.value} onClick={() => updateSearch({ userFilter: item.value, userPage: 1 })} className={`rounded-full border px-3 py-2 text-xs ${filter === item.value ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}>{item.label}</button>)}</div>
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground"><span>{list.length} sonuç · {list.length ? (page - 1) * 20 + 1 : 0}–{Math.min(page * 20, list.length)} gösteriliyor</span>{(q || filter !== "all") && <button className="text-primary" onClick={() => updateSearch({ userQ: undefined, userFilter: undefined, userPage: 1 })}>Filtreleri temizle</button>}</div>
      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {visible.map((p) => (
          <button key={p.id} className="flex w-full items-center gap-3 px-4 py-4 text-left transition-colors hover:bg-secondary/40" onClick={() => setSelectedId(p.id)}>
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${isOnline(p.last_seen) ? "bg-signal" : "bg-muted-foreground/30"}`} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{p.username}{p.tg_username ? <span className="ml-2 text-xs font-normal text-muted-foreground">@{p.tg_username}</span> : null}</span>
              <span className="mt-1 block font-mono text-xs text-muted-foreground">{Number(p.balance_rub)}₽ · {Number(p.balance_tmt)} TMT · {p.active} aktif</span>
              <span className="mt-2 flex flex-wrap gap-1.5 text-[11px]">{p.expiring && <span className="rounded-md bg-primary/10 px-2 py-1 text-primary">7 gün içinde bitiyor</span>}{p.expired && <span className="rounded-md bg-secondary px-2 py-1 text-muted-foreground">Süresi dolmuş</span>}{!p.total && <span className="rounded-md bg-secondary px-2 py-1 text-muted-foreground">VPN almamış</span>}{p.pendingKeys > 0 && <span className="rounded-md bg-primary/10 px-2 py-1 text-primary">{p.pendingKeys} anahtar bekliyor</span>}</span>
              <span className="mt-1 block text-[11px] text-muted-foreground">{isOnline(p.last_seen) ? "Çevrimiçi" : `Son görülme ${new Date(p.last_seen).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" })}`}</span>
            </span>
            <span className="hidden text-right sm:block"><span className="block rounded-full border border-border px-3 py-1 text-xs">Yönet</span><span className="mt-2 block text-[11px] text-muted-foreground">{new Date(p.created_at).toLocaleDateString("tr-TR")}</span></span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        ))}
        {!list.length && <p className="p-8 text-center text-sm text-muted-foreground">Bu filtrelerle eşleşen kullanıcı yok.</p>}
      </div>
      <nav aria-label="Kullanıcı sayfaları" className="flex items-center justify-between gap-3"><button className="rounded-xl border border-border px-4 py-2 text-sm disabled:opacity-40" disabled={page === 1} onClick={() => updateSearch({ userPage: page - 1 })}>Önceki</button><span className="text-xs text-muted-foreground">Sayfa {page} / {pageCount}</span><button className="rounded-xl border border-border px-4 py-2 text-sm disabled:opacity-40" disabled={page === pageCount} onClick={() => updateSearch({ userPage: page + 1 })}>Sonraki</button></nav>
    </div>
  );
}


function UserPaymentHistory({ userId }: { userId: string }) {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const page = Math.max(1, Math.floor(search.historyPage || 1));
  const history = useQuery({
    queryKey: ["userPaymentHistory", userId], refetchInterval: 10000,
    queryFn: async () => {
      const manual: Tables<"topups">[] = [];
      const binance: Tables<"binance_payments">[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await supabase.from("topups").select("*").eq("user_id", userId).order("created_at", { ascending: false }).order("id").range(offset, offset + 499);
        if (error) throw error;
        manual.push(...data); if (data.length < 500) break;
      }
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await supabase.from("binance_payments").select("*").eq("user_id", userId).order("created_at", { ascending: false }).order("id").range(offset, offset + 499);
        if (error) throw error;
        binance.push(...data); if (data.length < 500) break;
      }
      return [...manual.map((r) => ({ id: r.id, date: r.created_at, amount: r.amount, currency: r.method === "tmt" ? "TMT" : "₽", method: r.method === "tmt" ? "TMT" : "T-Bank", status: r.status, note: r.admin_note, transaction: null as string | null, expires: null as string | null })), ...binance.map((r) => ({ id: r.id, date: r.created_at, amount: r.local_amount, currency: r.currency === "tmt" ? "TMT" : "₽", method: "Binance ID", status: r.status, note: `${r.expected_usdt} USDT`, transaction: r.transaction_id, expires: r.expires_at }))].sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || a.id.localeCompare(b.id));
    },
  });
  const rows = history.data ?? [];
  const pageCount = Math.max(1, Math.ceil(rows.length / 10));
  const safePage = Math.min(page, pageCount);
  const statusText: Record<string, string> = { pending: "Bekliyor", approved: "Onaylandı", completed: "Tamamlandı", rejected: "Reddedildi", expired: "Süresi doldu", cancelled: "İptal edildi" };
  return <section className="border-b border-border p-5 sm:p-6">
    <h3 className="font-display text-lg font-semibold">Ödeme geçmişi</h3>
    <p className="mt-1 text-xs text-muted-foreground">Manuel yükleme talepleri ve Binance ID işlemleri. Manuel bakiye düzeltmeleri bu listeye dahil değildir.</p>
    {history.isPending ? <p className="mt-4 text-sm text-muted-foreground">Ödemeler yükleniyor…</p> : history.isError ? <div role="alert" className="mt-4 text-sm">Ödeme geçmişi yüklenemedi. <button className="text-primary" onClick={() => history.refetch()}>Yeniden dene</button></div> : <div className="mt-4 space-y-2">
      {rows.slice((safePage - 1) * 10, safePage * 10).map((row) => {
        const status = row.status === "pending" && row.expires && Date.parse(row.expires) <= Date.now() ? "expired" : row.status;
        return <div key={row.id} className="rounded-xl border border-border bg-secondary/25 p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{row.amount} {row.currency} <span className="font-normal text-muted-foreground">· {row.method}</span></span><span className={`rounded-full px-2 py-1 text-xs ${status === "pending" ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"}`}>{statusText[status] ?? status}</span></div>
          <div className="mt-2 text-xs text-muted-foreground">{new Date(row.date).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" })}</div>
          {row.note && <p className="mt-1 break-words text-xs text-muted-foreground">{row.note}</p>}
          {row.transaction && <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">İşlem ID: {row.transaction}</p>}
        </div>;
      })}
      {!rows.length && <p className="text-sm text-muted-foreground">Henüz ödeme kaydı yok.</p>}
      {pageCount > 1 && <nav aria-label="Ödeme geçmişi sayfaları" className="flex items-center justify-between gap-2 pt-2"><button disabled={safePage === 1} className="text-xs text-primary disabled:opacity-40" onClick={() => navigate({ to: ".", search: (prev) => ({ ...prev, historyPage: safePage - 1 }) })}>Önceki ödemeler</button><span className="text-xs text-muted-foreground">{safePage} / {pageCount}</span><button disabled={safePage === pageCount} className="text-xs text-primary disabled:opacity-40" onClick={() => navigate({ to: ".", search: (prev) => ({ ...prev, historyPage: safePage + 1 }) })}>Sonraki ödemeler</button></nav>}
    </div>}
  </section>;
}
