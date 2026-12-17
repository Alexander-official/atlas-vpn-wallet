import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { signProductImages } from "@/components/Catalog";
import { SITE_LOOK_KEY, useSiteLook } from "@/components/SiteLook";
import { shrinkImage } from "@/lib/image-resize";
import { accentVars, BACKGROUNDS, buildLook, DEFAULT_DIM, MAX_DIM, SITE_IMAGE_PREFIX, THEMES, validAccent, type Background, type SiteLook, type Theme } from "@/lib/site-look";

const btn = "min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50";
const ghost = "min-h-11 rounded-full border border-border px-4 text-sm disabled:opacity-50";
const input = "rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary";
const fail = (e: Error) => toast.error(e.message);

type ReadyTheme = Exclude<Theme, "custom">;
type ReadyBackground = Exclude<Background, "image">;
const READY_THEMES = THEMES.filter((x): x is ReadyTheme => x !== "custom");
const READY_BACKGROUNDS = BACKGROUNDS.filter((x): x is ReadyBackground => x !== "image");
const THEME_TR: Record<ReadyTheme, string> = { orange: "Turuncu", crimson: "Kırmızı", emerald: "Yeşil", blue: "Mavi", violet: "Mor", gold: "Altın" };
const BG_TR: Record<ReadyBackground, { name: string; hint: string }> = {
  aurora: { name: "Köşe ışığı", hint: "Sağ üstte yumuşak ışık" },
  spot: { name: "Üst ışık", hint: "Ortadan üstte tek ışık" },
  plain: { name: "Düz", hint: "Işıksız, en hafif" },
  grid: { name: "Kareli", hint: "İnce çizgili ızgara" },
  dots: { name: "Noktalı", hint: "Küçük noktalar" },
};
const EXAMPLES: { name: string; theme: ReadyTheme; background: ReadyBackground }[] = [
  { name: "ShopZara klasik", theme: "orange", background: "aurora" },
  { name: "Gece mavisi", theme: "blue", background: "spot" },
  { name: "Zümrüt ızgara", theme: "emerald", background: "grid" },
  { name: "Altın sade", theme: "gold", background: "plain" },
  { name: "Mor noktalı", theme: "violet", background: "dots" },
  { name: "Kırmızı ışık", theme: "crimson", background: "spot" },
];
const ACCENT_IDEAS = ["#ec4899", "#06b6d4", "#84cc16", "#14b8a6", "#f43f5e", "#a3e635", "#38bdf8", "#e879f9"];

type Shown = Pick<SiteLook, "theme" | "background" | "accent" | "dim">;

/** A tiny copy of the shop painted with the given look. `full` adds the product row and the phone menu. */
function Mock({ look, imageUrl, full = false }: { look: Shown; imageUrl: string | null; full?: boolean }) {
  const vars = look.theme === "custom" ? accentVars(look.accent) : null;
  return (
    <div data-theme={look.theme} data-bg={look.background} style={vars ?? undefined} className={`look-preview rounded-2xl border border-border ${full ? "min-h-64" : "h-24"}`} aria-hidden>
      {look.background === "image" && imageUrl && <><img src={imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" /><span className="absolute inset-0" style={{ background: `color-mix(in oklab, var(--background) ${look.dim}%, transparent)` }} /></>}
      <span className="look-pattern" {...(full ? {} : { "data-scale": "small" })} />
      <div className={`relative ${full ? "p-4" : "p-2.5"}`}>
        <div className="flex items-center gap-1.5">
          <span className={`rounded-full bg-primary ${full ? "h-3 w-3" : "h-2 w-2"}`} />
          <span className={`font-display font-bold ${full ? "text-sm" : "text-[9px]"}`}>ShopZara</span>
          <span className={`ml-auto rounded-full border border-primary/50 text-primary ${full ? "px-2.5 py-0.5 text-[10px]" : "px-1.5 text-[7px]"}`}>120 TMT</span>
        </div>
        {full && <><p className="mt-5 font-display text-xl font-bold leading-tight">Dijital ürünler <span className="text-primary">tek yerde</span></p><p className="mt-1.5 text-xs text-muted-foreground">VPN, hesaplar, oyun parası ve döviz.</p></>}
        <span className={`primary-button inline-block rounded-full font-semibold ${full ? "mt-4 px-4 py-2 text-xs" : "mt-2.5 px-2.5 py-1 text-[8px]"}`}>Satın al</span>
        {full ? (
          <div className="mt-5 grid grid-cols-3 gap-2">
            {["Netflix", "Spotify", "PUBG UC"].map((name, i) => (
              <div key={name} className="glass-card rounded-xl p-2">
                <div className="h-9 rounded-lg bg-primary/15" />
                <div className="mt-1.5 truncate text-[10px] font-medium">{name}</div>
                <div className="text-[10px] font-semibold text-primary">{[150, 60, 95][i]} TMT</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-2 flex gap-1"><span className="h-1.5 w-10 rounded-full bg-foreground/20" /><span className="h-1.5 w-6 rounded-full bg-foreground/10" /></div>
        )}
        {full && (
          <div className="glass-float mx-auto mt-5 flex w-fit items-center gap-1 rounded-full p-1">
            <span className="rounded-full bg-primary px-3 py-1 text-[9px] font-semibold text-primary-foreground">Ana sayfa</span>
            {["Mağaza", "Sohbet", "Profil"].map((x) => <span key={x} className="px-2 text-[9px] text-muted-foreground">{x}</span>)}
          </div>
        )}
      </div>
    </div>
  );
}

function Choice({ on, label, hint, disabled, onClick, children }: { on: boolean; label: string; hint?: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={on} aria-label={label} disabled={disabled} onClick={onClick} className={`relative min-w-0 rounded-[20px] border p-1.5 text-left transition-colors disabled:opacity-60 ${on ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"}`}>
      {children}
      <span className="mt-1.5 block truncate px-1 text-sm font-medium">{label}</span>
      {hint && <span className="block truncate px-1 pb-0.5 text-[11px] text-muted-foreground">{hint}</span>}
      {on && <span className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="h-3 w-3" /></span>}
    </button>
  );
}

export function LookAdmin() {
  const qc = useQueryClient();
  const { data: saved } = useSiteLook();
  const [draft, setDraft] = useState<Shown | null>(null);
  const [hex, setHex] = useState<string | null>(null);
  const path = saved?.imagePath ?? "";
  const { data: imageUrl = null } = useQuery({ queryKey: ["adminBgImage", path], enabled: !!path, staleTime: 30 * 60 * 1000, queryFn: async () => (await signProductImages([path]))[path] ?? null });

  const look: Shown = draft ?? saved ?? buildLook({});
  const dirty = !!saved && !!draft && (draft.theme !== saved.theme || draft.background !== saved.background || draft.dim !== saved.dim || (draft.theme === "custom" && draft.accent !== saved.accent));
  const set = (patch: Partial<Shown>) => setDraft({ ...look, ...patch });
  const shownHex = hex ?? look.accent;

  const save = useMutation({
    mutationFn: async () => {
      if (look.theme === "custom" && !validAccent(look.accent)) throw new Error("Kendi rengini seç ya da hazır bir tema seç.");
      if (look.background === "image" && !path) throw new Error("Önce bir arka plan görseli yükle.");
      const now = new Date().toISOString();
      const rows = [
        ["site_theme", { text_value: look.theme }],
        ["site_background", { text_value: look.background }],
        ["site_accent", { text_value: validAccent(look.accent) }],
        ["site_background_image", { value: look.dim }],
      ] as const;
      for (const [key, patch] of rows) {
        const { error } = await supabase.from("site_settings").update({ ...patch, enabled: true, updated_at: now }).eq("key", key);
        if (error) throw error;
      }
      return buildLook({ ...look, imagePath: path });
    },
    onSuccess: (next) => { qc.setQueryData(SITE_LOOK_KEY, next); setDraft(null); setHex(null); toast.success("Görünüm kaydedildi; herkes için değişti"); },
    onError: fail,
  });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const blob = await shrinkImage(file);
      const next = `${SITE_IMAGE_PREFIX}bg-${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage.from("product-images").upload(next, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      const { error: saveError } = await supabase.from("site_settings").update({ text_value: next, updated_at: new Date().toISOString() }).eq("key", "site_background_image");
      if (saveError) throw saveError;
      if (path) await supabase.storage.from("product-images").remove([path]);
      return next;
    },
    onSuccess: (next) => {
      qc.setQueryData(SITE_LOOK_KEY, (prev: SiteLook | undefined) => (prev ? { ...prev, imagePath: next } : prev));
      set({ background: "image" });
      toast.success(saved?.background === "image" ? "Görsel değişti" : "Görsel yüklendi. Kaydet'e basınca herkese uygulanır.");
    },
    onError: () => toast.error("Görsel yüklenemedi. Başka bir fotoğraf dene."),
  });

  const removeImage = useMutation({
    mutationFn: async () => {
      const now = new Date().toISOString();
      if (saved?.background === "image") {
        const { error } = await supabase.from("site_settings").update({ text_value: BACKGROUNDS[0], updated_at: now }).eq("key", "site_background");
        if (error) throw error;
      }
      const { error } = await supabase.from("site_settings").update({ text_value: "", value: DEFAULT_DIM, updated_at: now }).eq("key", "site_background_image");
      if (error) throw error;
      if (path) await supabase.storage.from("product-images").remove([path]);
    },
    onSuccess: () => {
      qc.setQueryData(SITE_LOOK_KEY, (prev: SiteLook | undefined) => (prev ? buildLook({ ...prev, imagePath: "", dim: DEFAULT_DIM }) : prev));
      set({ dim: DEFAULT_DIM, ...(look.background === "image" ? { background: BACKGROUNDS[0] } : {}) });
      toast.success("Görsel kaldırıldı");
    },
    onError: fail,
  });

  const busy = !saved || save.isPending;
  const card = "glass-card rounded-[28px] p-4 sm:p-6";
  return (
    <div className="grid gap-5 pb-24 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:pb-0">
      <aside className="lg:sticky lg:top-24 lg:order-2">
        <section className={card}>
          <h2 className="font-display text-xl font-bold">Önizleme</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{dirty ? "Henüz kaydedilmedi. Beğendiysen kaydet; herkes böyle görür." : "Site şu an herkese böyle görünüyor."}</p>
          <div className="mt-4" data-testid="look-preview"><Mock look={look} imageUrl={imageUrl} full /></div>
          <div className="mt-4 hidden gap-2 lg:flex">
            <button type="button" className={btn} disabled={busy || !dirty} onClick={() => save.mutate()}>Kaydet ve uygula</button>
            <button type="button" className={ghost} disabled={busy || !dirty} onClick={() => { setDraft(null); setHex(null); }}>Vazgeç</button>
          </div>
        </section>
      </aside>

      <div className="min-w-0 space-y-5">
        <section className={card}>
          <h2 className="font-display text-xl font-bold">Hazır örnekler</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">Tek dokunuşla renk ve arka planı birlikte seçer.</p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Hazır örnekler">
            {EXAMPLES.map((x) => (
              <Choice key={x.name} label={x.name} on={look.theme === x.theme && look.background === x.background} disabled={busy} onClick={() => set({ theme: x.theme, background: x.background })}>
                <Mock look={{ ...look, theme: x.theme, background: x.background }} imageUrl={null} />
              </Choice>
            ))}
          </div>
        </section>

        <section className={card}>
          <h2 className="font-display text-xl font-bold">Renk teması</h2>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Renk teması">
            {READY_THEMES.map((x) => (
              <Choice key={x} label={THEME_TR[x]} on={look.theme === x} disabled={busy} onClick={() => set({ theme: x })}>
                <Mock look={{ ...look, theme: x }} imageUrl={imageUrl} />
              </Choice>
            ))}
          </div>
        </section>

        <section className={card}>
          <h2 className="font-display text-xl font-bold">Arka plan</h2>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Arka plan">
            {READY_BACKGROUNDS.map((x) => (
              <Choice key={x} label={BG_TR[x].name} hint={BG_TR[x].hint} on={look.background === x} disabled={busy} onClick={() => set({ background: x })}>
                <Mock look={{ ...look, background: x }} imageUrl={null} />
              </Choice>
            ))}
            {path && (
              <Choice label="Kendi görselim" hint="Galeriden yüklediğin" on={look.background === "image"} disabled={busy} onClick={() => set({ background: "image" })}>
                <Mock look={{ ...look, background: "image" }} imageUrl={imageUrl} />
              </Choice>
            )}
          </div>
        </section>

        <section className={card}>
          <h2 className="font-display text-xl font-bold">Gelişmiş</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">Hazır seçenekler yetmezse kendi rengini ve kendi arka plan görselini kullan.</p>

          <h3 className="mt-5 text-sm font-semibold">Kendi rengin</h3>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input type="color" aria-label="Kendi rengini seç" className="h-11 w-14 rounded-lg border border-input bg-background" disabled={busy} value={validAccent(shownHex) || "#f97316"} onChange={(e) => { setHex(null); set({ theme: "custom", accent: e.target.value.toLowerCase() }); }} />
            <input aria-label="Renk kodu" placeholder="#ec4899" maxLength={7} className={`${input} w-28 font-mono`} disabled={busy} value={shownHex} onChange={(e) => { const v = e.target.value.trim(); setHex(v); const ok = validAccent(v); if (ok) set({ theme: "custom", accent: ok }); }} />
            {look.theme === "custom" && <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-medium text-primary">Seçili</span>}
          </div>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Renk fikirleri">
            {ACCENT_IDEAS.map((c) => (
              <button key={c} type="button" aria-label={`Renk ${c}`} title={c} disabled={busy} onClick={() => { setHex(null); set({ theme: "custom", accent: c }); }} className={`h-9 w-9 rounded-full border-2 ${look.theme === "custom" && look.accent === c ? "border-foreground" : "border-transparent"}`} style={{ background: c }} />
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Düğmelerdeki yazı rengi, seçtiğin renge göre okunaklı kalacak şekilde kendiliğinden ayarlanır.</p>

          <h3 className="mt-6 text-sm font-semibold">Kendi arka plan görselin</h3>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">Telefon galerinden bir fotoğraf seç. Site yavaşlamasın diye görsel yüklenirken küçültülür.</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className={`${ghost} flex cursor-pointer items-center gap-2 ${upload.isPending ? "opacity-50" : ""}`}>
              <ImagePlus className="h-4 w-4" />{upload.isPending ? "Yükleniyor…" : path ? "Görseli değiştir" : "Galeriden görsel seç"}
              <input type="file" accept="image/*" aria-label="Arka plan görseli seç" className="sr-only" disabled={upload.isPending || !saved} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload.mutate(f); e.target.value = ""; }} />
            </label>
            {path && <button type="button" className={`${ghost} inline-flex items-center gap-2 text-destructive`} disabled={removeImage.isPending} onClick={() => { if (confirm("Arka plan görseli silinsin mi?")) removeImage.mutate(); }}><Trash2 className="h-4 w-4" />Kaldır</button>}
          </div>
          {path && (
            <label className="mt-4 block text-sm">
              <span className="flex items-center justify-between"><span>Karartma</span><span className="font-mono text-xs text-muted-foreground">%{look.dim}</span></span>
              <input type="range" min={0} max={MAX_DIM} step={5} aria-label="Görsel karartma" className="mt-2 w-full accent-primary" disabled={busy} value={look.dim} onChange={(e) => set({ dim: Number(e.target.value) })} />
              <span className="mt-1 block text-xs text-muted-foreground">Yazılar zor okunuyorsa artır; görsel daha çok görünsün istersen azalt.</span>
            </label>
          )}
        </section>
      </div>

      {dirty && (
        <div className="glass-float fixed inset-x-3 bottom-3 z-40 flex items-center gap-2 rounded-full p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden">
          <button type="button" className={`${btn} flex-1`} disabled={busy} onClick={() => save.mutate()}>Kaydet ve uygula</button>
          <button type="button" className={ghost} disabled={busy} onClick={() => { setDraft(null); setHex(null); }}>Vazgeç</button>
        </div>
      )}
    </div>
  );
}
