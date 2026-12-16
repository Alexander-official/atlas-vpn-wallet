import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { signProductImages, USDT_RATE_KEY } from "@/components/Catalog";
import { LANGS, type Lang } from "@/lib/i18n";
import { safeBannerLink, shopTr, usdtPrice } from "@/lib/shop";
import { applyLook, BACKGROUNDS, BANNER_STYLES, pick, THEMES, type Background, type BannerStyle, type SiteLook, type Theme } from "@/lib/site-look";
import { SITE_LOOK_KEY, useSiteLook } from "@/components/SiteLook";
import { BANNER_ICONS, BannerIcon } from "@/components/BannerIcon";
import { reorderBanners, sortValues } from "@/lib/banner-order";

type Banner = Tables<"banners">;
const input = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary";
const btn = "min-h-10 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50";
const ghost = "min-h-10 rounded-full border border-border px-4 text-sm";
const LANG_TR: Record<Lang, string> = { ru: "🇷🇺 Rusça", tr: "🇹🇷 Türkçe", en: "🇬🇧 İngilizce", tk: "🇹🇲 Türkmence" };
const fail = (e: Error) => toast.error(e.message);

export function StorefrontAdmin() {
  return <div className="space-y-6"><SiteLookAdmin /><UsdtRate /><BannersAdmin /></div>;
}

const THEME_TR: Record<Theme, { name: string; swatch: string }> = {
  orange: { name: "Turuncu", swatch: "oklch(0.73 0.19 52)" },
  crimson: { name: "Kırmızı", swatch: "oklch(0.66 0.22 22)" },
  emerald: { name: "Yeşil", swatch: "oklch(0.68 0.16 160)" },
  blue: { name: "Mavi", swatch: "oklch(0.67 0.18 255)" },
  violet: { name: "Mor", swatch: "oklch(0.68 0.19 295)" },
  gold: { name: "Altın", swatch: "oklch(0.8 0.14 85)" },
};
const BG_TR: Record<Background, { name: string; hint: string }> = {
  aurora: { name: "Köşe ışığı", hint: "Sağ üstte yumuşak ışık" },
  spot: { name: "Üst ışık", hint: "Ortadan üstte tek ışık" },
  plain: { name: "Düz", hint: "Işıksız, en hafif" },
  grid: { name: "Kareli", hint: "İnce çizgili ızgara" },
  dots: { name: "Noktalı", hint: "Küçük noktalar" },
};
const STYLE_TR: Record<BannerStyle, string> = { "": "Renk geçişi", glow: "Koyu + ışık", mesh: "Renk bulutu", stripes: "Çizgili", dark: "Koyu sade" };

function SiteLookAdmin() {
  const qc = useQueryClient();
  const { data } = useSiteLook();
  const save = useMutation({
    mutationFn: async (next: SiteLook) => {
      const now = new Date().toISOString();
      for (const [key, text_value] of [["site_theme", next.theme], ["site_background", next.background]] as const) {
        const { error } = await supabase.from("site_settings").update({ text_value, enabled: true, updated_at: now }).eq("key", key);
        if (error) throw error;
      }
      return next;
    },
    onSuccess: (next) => { qc.setQueryData(SITE_LOOK_KEY, next); applyLook(next); toast.success("Görünüm kaydedildi; herkes için değişti"); },
    onError: fail,
  });
  const look = data ?? { theme: THEMES[0], background: BACKGROUNDS[0] };
  const option = (on: boolean) => `min-h-11 rounded-2xl border px-3 py-2 text-left text-sm transition-colors disabled:opacity-60 ${on ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"}`;
  return (
    <section className="glass-card max-w-2xl rounded-[28px] p-5 sm:p-6">
      <h2 className="font-display text-xl font-bold">Site görünümü</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">Seçtiğin renk ve arka plan bütün ziyaretçiler için geçerli olur. Açık/koyu seçimi herkesin kendi düğmesinde kalır.</p>
      <h3 className="mt-5 text-sm font-semibold">Renk teması</h3>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Renk teması">
        {THEMES.map((x) => (
          <button key={x} type="button" role="radio" aria-checked={look.theme === x} disabled={!data || save.isPending} onClick={() => save.mutate({ ...look, theme: x })} className={`${option(look.theme === x)} flex items-center gap-2.5`}>
            <span className="h-6 w-6 shrink-0 rounded-full border border-border" style={{ background: THEME_TR[x].swatch }} aria-hidden />{THEME_TR[x].name}
          </button>
        ))}
      </div>
      <h3 className="mt-5 text-sm font-semibold">Arka plan</h3>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Arka plan">
        {BACKGROUNDS.map((x) => (
          <button key={x} type="button" role="radio" aria-checked={look.background === x} disabled={!data || save.isPending} onClick={() => save.mutate({ ...look, background: x })} className={option(look.background === x)}>
            <span className="block font-medium">{BG_TR[x].name}</span><span className="block text-xs text-muted-foreground">{BG_TR[x].hint}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function UsdtRate() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["adminUsdtRate"], queryFn: async () => Number((await supabase.from("site_settings").select("value").eq("key", "usdt_tmt_rate").maybeSingle()).data?.value ?? 0) });
  const [rate, setRate] = useState<string | null>(null);
  const shown = rate ?? (data === undefined ? "" : String(data));
  const save = useMutation({
    mutationFn: async () => {
      const value = Number(shown);
      if (!(value >= 0)) throw new Error("Kuru sayı olarak yaz.");
      const { error } = await supabase.from("site_settings").update({ value, enabled: value > 0, updated_at: new Date().toISOString() }).eq("key", "usdt_tmt_rate");
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["adminUsdtRate"] }); qc.invalidateQueries({ queryKey: USDT_RATE_KEY }); setRate(null); toast.success("USDT kuru kaydedildi"); },
    onError: fail,
  });
  const sample = usdtPrice(150, Number(shown));
  return (
    <section className="glass-card max-w-2xl rounded-[28px] p-5 sm:p-6">
      <h2 className="font-display text-xl font-bold">Ürünlerde USDT fiyatı</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">Ürünlerin TMT fiyatı bu kura bölünür ve “≈ USDT” olarak gösterilir. Yalnız bilgi amaçlıdır; ödeme yine ₽ veya TMT bakiyesinden alınır. 0 yazarsan USDT fiyatı gizlenir.</p>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="mt-4 flex flex-wrap items-end gap-3">
        <label className="text-sm">1 USDT = TMT<input aria-label="Ürünler için 1 USDT TMT kuru" type="number" min="0" step="0.01" className={`${input} mt-1 w-40`} value={shown} onChange={(e) => setRate(e.target.value)} /></label>
        <button className={btn} disabled={save.isPending}>Kaydet</button>
        {sample !== null && <span className="pb-2.5 text-xs text-muted-foreground">Örnek: 150 TMT ≈ {sample} USDT</span>}
      </form>
    </section>
  );
}

function BannersAdmin() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["adminBanners"],
    queryFn: async () => {
      const { data: banners, error } = await supabase.from("banners").select("*").order("sort").order("id");
      if (error) throw error;
      return { banners, urls: await signProductImages(banners.flatMap((b) => (b.image_path ? [b.image_path] : []))) };
    },
  });
  const add = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("banners").insert({ active: false, sort: ((data?.banners.at(-1)?.sort ?? 0) + 10) }); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["adminBanners"] }); toast.success("Reklam eklendi; doldurup yayına al."); },
    onError: fail,
  });
  const move = useMutation({
    mutationFn: async ({ id, dir }: { id: string; dir: -1 | 1 }) => {
      const sorts = sortValues(reorderBanners(data?.banners ?? [], id, dir));
      for (const [bid, sort] of Object.entries(sorts)) {
        const { error } = await supabase.from("banners").update({ sort }).eq("id", bid);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["adminBanners"] }); qc.invalidateQueries({ queryKey: ["banners"] }); },
    onError: fail,
  });
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0"><h2 className="font-display text-xl font-bold">Ana sayfa reklamları</h2><p className="mt-1 text-sm text-muted-foreground">Ana sayfanın en üstünde yan yana gösterilir; sırası küçük olan en solda durur.</p></div>
        <button type="button" className={`${btn} inline-flex items-center gap-2`} disabled={add.isPending} onClick={() => add.mutate()}><Plus className="h-4 w-4" />Reklam ekle</button>
      </div>
      {isLoading && <p className="mt-4 text-sm text-muted-foreground">Yükleniyor…</p>}
      {data && !data.banners.length && <p className="mt-4 rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">Henüz reklam yok.</p>}
      <div className="mt-4 space-y-4">
        {data?.banners.map((b, i) => <BannerForm key={b.id} banner={b} imageUrl={b.image_path ? (data.urls[b.image_path] ?? null) : null} index={i} total={data.banners.length} moving={move.isPending} onMove={(dir) => move.mutate({ id: b.id, dir })} />)}
      </div>
    </section>
  );
}

type Texts = Record<Lang, { title: string; text: string }>;

function BannerForm({ banner, imageUrl, index, total, moving, onMove }: { banner: Banner; imageUrl: string | null; index: number; total: number; moving: boolean; onMove: (dir: -1 | 1) => void }) {
  const qc = useQueryClient();
  const refresh = () => { qc.invalidateQueries({ queryKey: ["adminBanners"] }); qc.invalidateQueries({ queryKey: ["banners"] }); };
  const tr = shopTr(banner.translations);
  const [texts, setTexts] = useState<Texts>(() => Object.fromEntries(LANGS.map((l) => [l, { title: tr[l]?.["title"] ?? "", text: tr[l]?.["text"] ?? "" }])) as Texts);
  const [lang, setLang] = useState<Lang>("tr");
  const [d, setD] = useState({ link: banner.link, color: banner.color, sort: banner.sort, active: banner.active, icon: banner.icon, style: pick(BANNER_STYLES, banner.style) as string });
  const setText = (field: "title" | "text", value: string) => setTexts((prev) => ({ ...prev, [lang]: { ...prev[lang], [field]: value } }));

  const save = useMutation({
    mutationFn: async () => {
      const link = d.link.trim();
      if (link && !safeBannerLink(link)) throw new Error("Bağlantı / ile (site içi) veya https:// ile başlamalı.");
      const translations = Object.fromEntries(LANGS.map((l) => [l, { title: texts[l].title.trim(), text: texts[l].text.trim() }]));
      const { error } = await supabase.from("banners").update({ ...d, link, translations }).eq("id", banner.id);
      if (error) throw error;
    },
    onSuccess: () => { refresh(); toast.success("Reklam kaydedildi"); },
    onError: fail,
  });
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `banners/${banner.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type });
      if (error) throw error;
      const { error: saveError } = await supabase.from("banners").update({ image_path: path }).eq("id", banner.id);
      if (saveError) throw saveError;
      if (banner.image_path) await supabase.storage.from("product-images").remove([banner.image_path]);
    },
    onSuccess: () => { refresh(); toast.success("Görsel yüklendi"); },
    onError: () => toast.error("Görsel yüklenemedi. PNG, JPG veya WEBP, en çok 5 MB olmalı."),
  });
  const clearImage = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("banners").update({ image_path: null }).eq("id", banner.id);
      if (error) throw error;
      if (banner.image_path) await supabase.storage.from("product-images").remove([banner.image_path]);
    },
    onSuccess: () => { refresh(); toast.success("Görsel kaldırıldı"); },
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("banners").delete().eq("id", banner.id);
      if (error) throw error;
      if (banner.image_path) await supabase.storage.from("product-images").remove([banner.image_path]);
    },
    onSuccess: () => { refresh(); toast.success("Reklam silindi"); },
    onError: fail,
  });
  const t = texts[lang];
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="glass-card space-y-4 rounded-[24px] p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-[260px_minmax(0,1fr)]">
        <div>
          <div className="banner-slide relative aspect-[5/2] overflow-hidden rounded-2xl border border-border" data-style={d.style} style={d.color ? { ["--accent-c" as string]: d.color } : undefined}>
            {imageUrl && <img src={imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />}
            {imageUrl && (t.title || t.text) && <span className="banner-shade absolute inset-0" aria-hidden />}
            <BannerIcon name={d.icon} className="absolute left-3 top-3 h-8 w-8" />
            <span className="relative flex h-full flex-col justify-end p-3"><b className="block text-sm leading-tight">{t.title}</b><span className="mt-1 line-clamp-2 block text-[11px] opacity-90">{t.text}</span></span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <label className={`${ghost} flex cursor-pointer items-center justify-center gap-2`}>
              <ImagePlus className="h-4 w-4" />{upload.isPending ? "Yükleniyor…" : "Görsel yükle"}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={upload.isPending} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload.mutate(f); e.target.value = ""; }} />
            </label>
            {banner.image_path && <button type="button" className={ghost} disabled={clearImage.isPending} onClick={() => clearImage.mutate()}>Görseli kaldır</button>}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Yatay görsel önerilir (yaklaşık 1200×480).</p>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex gap-1.5 overflow-x-auto" role="tablist" aria-label="Dil">
            {LANGS.map((l) => <button key={l} type="button" role="tab" aria-selected={l === lang} onClick={() => setLang(l)} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs ${l === lang ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{LANG_TR[l]}</button>)}
          </div>
          <label className="block text-xs text-muted-foreground">Başlık<input className={`${input} mt-1`} maxLength={80} value={t.title} onChange={(e) => setText("title", e.target.value)} /></label>
          <label className="block text-xs text-muted-foreground">Kısa metin<input className={`${input} mt-1`} maxLength={160} value={t.text} onChange={(e) => setText("text", e.target.value)} /></label>
          <label className="block text-xs text-muted-foreground">Dokununca açılacak bağlantı<input className={`${input} mt-1`} placeholder="/#plans, /exchange veya https://…" value={d.link} onChange={(e) => setD({ ...d, link: e.target.value })} /></label>
          <div>
            <div className="text-xs text-muted-foreground">İkon</div>
            <div className="mt-1 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Reklam ikonu">
              <button type="button" role="radio" aria-checked={!d.icon} onClick={() => setD({ ...d, icon: "" })} className={`h-9 rounded-lg border px-2.5 text-xs ${!d.icon ? "border-primary bg-primary/10" : "border-border"}`}>Yok</button>
              {Object.entries(BANNER_ICONS).map(([key, { icon: Icon, label }]) => (
                <button key={key} type="button" role="radio" aria-checked={d.icon === key} aria-label={label} title={label} onClick={() => setD({ ...d, icon: key })} className={`grid h-9 w-9 place-items-center rounded-lg border ${d.icon === key ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}><Icon className="h-4 w-4" /></button>
              ))}
            </div>
          </div>
          <label className="block text-xs text-muted-foreground">Arka plan stili (görselsiz)
            <select className={`${input} mt-1`} value={d.style} onChange={(e) => setD({ ...d, style: e.target.value })}>
              {BANNER_STYLES.map((x) => <option key={x} value={x}>{STYLE_TR[x]}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="min-w-0">
              <label className="block text-xs text-muted-foreground">Sıra (1 en solda)<input type="number" className={`${input} mt-1`} value={d.sort} onChange={(e) => setD({ ...d, sort: Number(e.target.value) })} /></label>
              <p className="mt-1 text-[11px] leading-4 text-muted-foreground">Küçük numara ana sayfada önce görünür.</p>
              <div className="mt-1.5 flex gap-1.5">
                <button type="button" className={`${ghost} inline-flex items-center gap-1 px-3 py-1.5 text-xs`} disabled={index === 0 || moving} onClick={() => onMove(-1)}><ArrowUp className="h-3.5 w-3.5" />Yukarı</button>
                <button type="button" className={`${ghost} inline-flex items-center gap-1 px-3 py-1.5 text-xs`} disabled={index >= total - 1 || moving} onClick={() => onMove(1)}><ArrowDown className="h-3.5 w-3.5" />Aşağı</button>
              </div>
            </div>
            <label className="block text-xs text-muted-foreground">Renk<span className="mt-1 flex items-center gap-2"><input type="color" aria-label="Reklam rengi" className="h-9 w-12 rounded-lg border border-input bg-background" value={d.color || "#f97316"} onChange={(e) => setD({ ...d, color: e.target.value })} />{d.color && <button type="button" className="text-xs underline" onClick={() => setD({ ...d, color: "" })}>Varsayılan</button>}</span></label>
            <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} />Yayında</label>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-2">
        <button className={btn} disabled={save.isPending}>Kaydet</button>
        <button type="button" className={`${ghost} inline-flex items-center gap-2 text-destructive`} disabled={remove.isPending} onClick={() => { if (confirm("Bu reklam silinsin mi?")) remove.mutate(); }}><Trash2 className="h-4 w-4" />Sil</button>
      </div>
    </form>
  );
}
