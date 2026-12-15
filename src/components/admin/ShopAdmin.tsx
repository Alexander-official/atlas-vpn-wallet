import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { ProductImage, signProductImages } from "@/components/Catalog";
import { LANGS, type Lang } from "@/lib/i18n";
import { CATEGORIES, discountPercent, shopTr } from "@/lib/shop";

type Product = Tables<"products">;
type Variant = Tables<"product_variants">;
type Stock = Tables<"product_stock">;
const input = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary";
const btn = "min-h-10 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50";
const ghost = "min-h-10 rounded-full border border-border px-4 text-sm";
const CATEGORY_TR: Record<(typeof CATEGORIES)[number], string> = { streaming: "Film ve dizi", music: "Müzik", ai: "Yapay zekâ", games: "Oyunlar", social: "Sosyal ve mesajlaşma", cards: "Hediye kartları", other: "Diğer" };
const LANG_TR: Record<Lang, string> = { ru: "🇷🇺 Rusça", tr: "🇹🇷 Türkçe", en: "🇬🇧 İngilizce", tk: "🇹🇲 Türkmence" };
const COLORS = ["", "#e50914", "#1db954", "#00a8e1", "#10a37f", "#d97757", "#f2a900", "#9333ea"];
const fail = (e: Error) => toast.error(e.message);
// Placeholder names of freshly created rows; they must not pre-fill the Russian text.
const NEW_PRODUCT = "Yeni ürün";
const NEW_VARIANT = "Yeni seçenek";
/** The admin panel is Turkish, so lists show the Turkish name when one exists. */
const adminName = (translations: unknown, field: string, base: string) => shopTr(translations).tr?.[field]?.trim() || base;

function useShopAdmin() {
  return useQuery({
    queryKey: ["adminShop"],
    queryFn: async () => {
      const [{ data: products, error }, { data: variants }, { data: stock }] = await Promise.all([
        supabase.from("products").select("*").order("sort").order("id"),
        supabase.from("product_variants").select("*").order("sort").order("id"),
        supabase.from("product_stock").select("*").is("order_id", null).order("created_at"),
      ]);
      if (error) throw error;
      const urls = await signProductImages((products ?? []).flatMap((p) => (p.image_path ? [p.image_path] : [])));
      return { products: products ?? [], variants: variants ?? [], stock: stock ?? [], urls };
    },
  });
}

function useRefresh() {
  const qc = useQueryClient();
  return () => { for (const key of ["adminShop", "products", "stockCounts"]) qc.invalidateQueries({ queryKey: [key] }); };
}

export function ShopAdmin() {
  const { data, isLoading } = useShopAdmin();
  const refresh = useRefresh();
  const [openId, setOpenId] = useState<string | null>(null);
  const create = useMutation({
    mutationFn: async () => {
      const { data: row, error } = await supabase.from("products").insert({ title: NEW_PRODUCT, sort: 100 }).select("id").single();
      if (error) throw error;
      return row.id;
    },
    onSuccess: (id) => { refresh(); setOpenId(id); },
    onError: fail,
  });
  if (isLoading || !data) return <p className="text-sm text-muted-foreground">Yükleniyor…</p>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted-foreground">Ürün yalnız “Yayında” işaretliyse ve en az bir seçeneğin fiyatı varsa müşteriye görünür. Fiyatı 0 olan para biriminde seçenek satılmaz.</p>
        <button className={btn} disabled={create.isPending} onClick={() => create.mutate()}><Plus className="mr-1 inline h-4 w-4" />Yeni ürün</button>
      </div>
      {data.products.map((p) => {
        const variants = data.variants.filter((v) => v.product_id === p.id);
        const stockCount = data.stock.filter((s) => variants.some((v) => v.id === s.variant_id)).length;
        const open = openId === p.id;
        return (
          <div key={p.id} className="rounded-2xl border border-border bg-card">
            <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : p.id)} className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3 text-left sm:p-4">
              <ProductImage url={p.image_path ? (data.urls[p.image_path] ?? null) : null} title={adminName(p.translations, "title", p.title)} color={p.color} className="h-14 w-20 rounded-xl" />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{adminName(p.translations, "title", p.title)}</span>
                <span className="block truncate text-xs text-muted-foreground">{CATEGORY_TR[CATEGORIES.find((c) => c === p.category) ?? "other"]} · {variants.length} seçenek · stok {stockCount}</span>
              </span>
              <span className={`shrink-0 rounded-full border px-3 py-1 text-xs ${p.active ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>{p.active ? "Yayında" : "Gizli"}</span>
            </button>
            {open && (
              <div className="space-y-6 border-t border-border p-3 sm:p-4">
                <ProductForm key={p.id} product={p} imageUrl={p.image_path ? (data.urls[p.image_path] ?? null) : null} onDeleted={() => setOpenId(null)} />
                <Variants productId={p.id} variants={variants} stock={data.stock} />
              </div>
            )}
          </div>
        );
      })}
      {!data.products.length && <p className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">Henüz ürün yok.</p>}
    </div>
  );
}

type Texts = Record<Lang, { title: string; description: string; badge: string; note: string }>;
function ProductForm({ product, imageUrl, onDeleted }: { product: Product; imageUrl: string | null; onDeleted: () => void }) {
  const refresh = useRefresh();
  const tr = shopTr(product.translations);
  const initial = Object.fromEntries(LANGS.map((l) => [l, {
    title: tr[l]?.["title"] ?? (l === "ru" && product.title !== NEW_PRODUCT ? product.title : ""),
    description: tr[l]?.["description"] ?? (l === "ru" ? product.description : ""),
    badge: tr[l]?.["badge"] ?? (l === "ru" ? product.badge : ""),
    note: tr[l]?.["note"] ?? (l === "ru" ? product.note_label : ""),
  }])) as Texts;
  const [texts, setTexts] = useState<Texts>(initial);
  const [lang, setLang] = useState<Lang>("tr");
  const [d, setD] = useState({ category: product.category, color: product.color, sort: product.sort, active: product.active, needs_note: product.needs_note });
  const setText = (field: keyof Texts[Lang], value: string) => setTexts((prev) => ({ ...prev, [lang]: { ...prev[lang], [field]: value } }));

  const save = useMutation({
    mutationFn: async () => {
      // The Russian text doubles as the base copy; a product needs a name in at least one language.
      const name = texts.ru.title.trim() || LANGS.map((l) => texts[l].title.trim()).find(Boolean);
      if (!name) throw new Error("Ürün adını yaz.");
      if (d.needs_note && !LANGS.every((l) => texts[l].note.trim())) throw new Error("Müşteriden istenen bilginin adını dört dilde yaz.");
      const translations = Object.fromEntries(LANGS.map((l) => [l, Object.fromEntries(Object.entries(texts[l]).map(([k, v]) => [k, v.trim()]))]));
      const { error } = await supabase.from("products").update({ ...d, title: name, description: texts.ru.description.trim(), badge: texts.ru.badge.trim(), note_label: texts.ru.note.trim(), translations }).eq("id", product.id);
      if (error) throw error;
    },
    onSuccess: () => { refresh(); toast.success("Ürün kaydedildi"); },
    onError: fail,
  });
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${product.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type });
      if (error) throw error;
      const { error: saveError } = await supabase.from("products").update({ image_path: path }).eq("id", product.id);
      if (saveError) throw saveError;
      if (product.image_path) await supabase.storage.from("product-images").remove([product.image_path]);
    },
    onSuccess: () => { refresh(); toast.success("Fotoğraf yüklendi"); },
    onError: () => toast.error("Fotoğraf yüklenemedi. PNG, JPG veya WEBP, en çok 5 MB olmalı."),
  });
  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("products").delete().eq("id", product.id);
      if (error) throw error;
      if (product.image_path) await supabase.storage.from("product-images").remove([product.image_path]);
    },
    onSuccess: () => { refresh(); onDeleted(); toast.success("Ürün silindi"); },
    onError: fail,
  });
  const t = texts[lang];
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
        <div>
          <ProductImage url={imageUrl} title={adminName(product.translations, "title", product.title)} color={d.color} className="aspect-[4/3] rounded-xl border border-border" />
          <label className={`${ghost} mt-2 flex cursor-pointer items-center justify-center gap-2`}>
            <ImagePlus className="h-4 w-4" />{upload.isPending ? "Yükleniyor…" : "Fotoğraf yükle"}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={upload.isPending} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload.mutate(f); e.target.value = ""; }} />
          </label>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex gap-1.5 overflow-x-auto" role="tablist" aria-label="Dil">
            {LANGS.map((l) => <button key={l} type="button" role="tab" aria-selected={l === lang} onClick={() => setLang(l)} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs ${l === lang ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{LANG_TR[l]}</button>)}
          </div>
          <label className="block text-xs text-muted-foreground">Ürün adı ({LANG_TR[lang]})<input className={`${input} mt-1`} value={t.title} onChange={(e) => setText("title", e.target.value)} placeholder="Boşsa Rusça ad kullanılır" /></label>
          <label className="block text-xs text-muted-foreground">Açıklama ({LANG_TR[lang]})<textarea rows={4} className={`${input} mt-1`} value={t.description} onChange={(e) => setText("description", e.target.value)} /></label>
          <label className="block text-xs text-muted-foreground">Rozet ({LANG_TR[lang]})<input className={`${input} mt-1`} value={t.badge} onChange={(e) => setText("badge", e.target.value)} placeholder="ör. Popüler" /></label>
          {d.needs_note && <label className="block text-xs text-muted-foreground">Müşteriden istenen bilgi ({LANG_TR[lang]})<input className={`${input} mt-1`} value={t.note} onChange={(e) => setText("note", e.target.value)} placeholder="ör. PUBG oyuncu ID" /></label>}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-xs text-muted-foreground">Kategori<select className={`${input} mt-1`} value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_TR[c]}</option>)}</select></label>
        <label className="block text-xs text-muted-foreground">Sıra<input type="number" className={`${input} mt-1`} value={d.sort} onChange={(e) => setD({ ...d, sort: Number(e.target.value) })} /></label>
        <div className="text-xs text-muted-foreground">Renk
          <div className="mt-1 flex flex-wrap gap-1.5">{COLORS.map((c) => <button key={c || "default"} type="button" aria-label={c || "Varsayılan renk"} aria-pressed={d.color === c} onClick={() => setD({ ...d, color: c })} className={`h-8 w-8 rounded-full border-2 ${d.color === c ? "border-foreground" : "border-transparent"}`} style={{ background: c || "var(--primary)" }} />)}</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="flex min-h-10 items-center gap-2"><input type="checkbox" checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} />Yayında</label>
        <label className="flex min-h-10 items-center gap-2"><input type="checkbox" checked={d.needs_note} onChange={(e) => setD({ ...d, needs_note: e.target.checked })} />Satın alırken müşteriden bilgi iste</label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={btn} disabled={save.isPending}>Ürünü kaydet</button>
        <button type="button" className={`${ghost} text-destructive`} disabled={remove.isPending} onClick={() => { if (confirm(`“${product.title}” ve tüm seçenekleri silinsin mi?`)) remove.mutate(); }}><Trash2 className="mr-1 inline h-4 w-4" />Ürünü sil</button>
      </div>
    </form>
  );
}

function Variants({ productId, variants, stock }: { productId: string; variants: Variant[]; stock: Stock[] }) {
  const refresh = useRefresh();
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("product_variants").insert({ product_id: productId, label: NEW_VARIANT, sort: (variants.at(-1)?.sort ?? 0) + 10 });
      if (error) throw error;
    },
    onSuccess: refresh, onError: fail,
  });
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Seçenekler ve fiyatlar</h3>
        <button type="button" className={ghost} disabled={add.isPending} onClick={() => add.mutate()}><Plus className="mr-1 inline h-4 w-4" />Seçenek ekle</button>
      </div>
      <div className="space-y-3">
        {variants.map((v) => <VariantRow key={v.id} variant={v} stock={stock.filter((s) => s.variant_id === v.id)} />)}
        {!variants.length && <p className="text-sm text-muted-foreground">Seçenek yok; ürün satılamaz.</p>}
      </div>
    </div>
  );
}

function VariantRow({ variant, stock }: { variant: Variant; stock: Stock[] }) {
  const refresh = useRefresh();
  const tr = shopTr(variant.translations);
  const [labels, setLabels] = useState(Object.fromEntries(LANGS.map((l) => [l, tr[l]?.["label"] ?? (l === "ru" && variant.label !== NEW_VARIANT ? variant.label : "")])) as Record<Lang, string>);
  const [d, setD] = useState({ price_rub: String(Number(variant.price_rub)), price_tmt: String(Number(variant.price_tmt)), sale_rub: Number(variant.sale_price_rub) > 0 ? String(Number(variant.sale_price_rub)) : "", sale_tmt: Number(variant.sale_price_tmt) > 0 ? String(Number(variant.sale_price_tmt)) : "", active: variant.active, sort: variant.sort });
  const [accounts, setAccounts] = useState("");
  const save = useMutation({
    mutationFn: async () => {
      const label = labels.ru.trim() || LANGS.map((l) => labels[l].trim()).find(Boolean);
      const rub = Number(d.price_rub), tmt = Number(d.price_tmt);
      if (!label) throw new Error("Seçenek adını yaz.");
      const saleRub = Number(d.sale_rub || 0), saleTmt = Number(d.sale_tmt || 0);
      if (!(rub >= 0) || !(tmt >= 0)) throw new Error("Fiyat 0 veya daha büyük olmalı.");
      if (!(saleRub >= 0) || !(saleTmt >= 0) || (saleRub > 0 && saleRub >= rub) || (saleTmt > 0 && saleTmt >= tmt)) throw new Error("İndirimli fiyat normal fiyattan düşük olmalı; indirim yoksa boş bırak.");
      const { error } = await supabase.from("product_variants").update({ label, translations: Object.fromEntries(LANGS.map((l) => [l, { label: labels[l].trim() }])), price_rub: rub, price_tmt: tmt, sale_price_rub: saleRub, sale_price_tmt: saleTmt, active: d.active, sort: d.sort }).eq("id", variant.id);
      if (error) throw error;
    },
    onSuccess: () => { refresh(); toast.success("Seçenek kaydedildi"); }, onError: fail,
  });
  const remove = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("product_variants").delete().eq("id", variant.id); if (error) throw error; },
    onSuccess: refresh, onError: fail,
  });
  const addStock = useMutation({
    mutationFn: async () => {
      // A blank line separates accounts, so one account may span several lines (login + password).
      const items = accounts.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
      if (!items.length) throw new Error("Eklenecek hesap bilgisini yaz.");
      const { error } = await supabase.from("product_stock").insert(items.map((content) => ({ variant_id: variant.id, content })));
      if (error) throw error;
      return items.length;
    },
    onSuccess: (n) => { setAccounts(""); refresh(); toast.success(`${n} hesap stoğa eklendi`); }, onError: fail,
  });
  const dropStock = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("product_stock").delete().eq("id", id).is("order_id", null); if (error) throw error; },
    onSuccess: refresh, onError: fail,
  });
  return (
    <div className="rounded-xl border border-border p-3">
      <div className="grid gap-2 sm:grid-cols-4">
        {LANGS.map((l) => <label key={l} className="block text-xs text-muted-foreground">Ad · {LANG_TR[l]}<input className={`${input} mt-1`} value={labels[l]} onChange={(e) => setLabels({ ...labels, [l]: e.target.value })} /></label>)}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label className="block text-xs text-muted-foreground">Fiyat ₽<input type="number" min="0" step="any" className={`${input} mt-1`} value={d.price_rub} onChange={(e) => setD({ ...d, price_rub: e.target.value })} /></label>
        <label className="block text-xs text-muted-foreground">Fiyat Zcoin<input type="number" min="0" step="any" className={`${input} mt-1`} value={d.price_tmt} onChange={(e) => setD({ ...d, price_tmt: e.target.value })} /></label>
        {([["sale_rub", "price_rub", "₽"], ["sale_tmt", "price_tmt", "Zcoin"]] as const).map(([sale, price, unit]) => {
          const off = discountPercent(Number(d[price]), Number(d[sale] || 0));
          return (
            <label key={sale} className="block text-xs text-muted-foreground">İndirimli fiyat {unit}
              <input type="number" min="0" step="any" placeholder="indirim yok" className={`${input} mt-1`} value={d[sale]} onChange={(e) => setD({ ...d, [sale]: e.target.value })} />
              <span className={`mt-1 block ${off > 0 ? "font-semibold text-destructive" : ""}`}>{off > 0 ? `%${off} indirim` : d[sale] ? "Normal fiyattan düşük olmalı" : "Boş = indirim yok"}</span>
            </label>
          );
        })}
        <label className="block text-xs text-muted-foreground">Sıra<input type="number" className={`${input} mt-1`} value={d.sort} onChange={(e) => setD({ ...d, sort: Number(e.target.value) })} /></label>
        <label className="flex min-h-10 items-center gap-2 self-end text-sm"><input type="checkbox" checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} />Satışta</label>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btn} disabled={save.isPending} onClick={() => save.mutate()}>Seçeneği kaydet</button>
        <button type="button" className={`${ghost} text-destructive`} disabled={remove.isPending} onClick={() => { if (confirm(`“${variant.label}” seçeneği ve stoğu silinsin mi?`)) remove.mutate(); }}>Sil</button>
      </div>
      <details className="mt-3 rounded-lg bg-secondary/40 p-3">
        <summary className="cursor-pointer text-sm font-medium">Hazır stok: {stock.length} hesap</summary>
        <p className="mt-2 text-xs text-muted-foreground">Stok varsa müşteri ödeyince hesabı anında alır; stok bitince sipariş sana düşer. Hesapları boş satırla ayır.</p>
        <textarea rows={4} className={`${input} mt-2 font-mono`} value={accounts} onChange={(e) => setAccounts(e.target.value)} placeholder={"login1@mail.com\nparola1\n\nlogin2@mail.com\nparola2"} aria-label="Stoğa eklenecek hesaplar" />
        <button type="button" className={`${btn} mt-2`} disabled={addStock.isPending} onClick={() => addStock.mutate()}>Stoğa ekle</button>
        {!!stock.length && (
          <ul className="mt-3 space-y-1.5">
            {stock.map((s) => (
              <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 rounded-lg border border-border bg-background p-2">
                <pre className="min-w-0 whitespace-pre-wrap break-all font-mono text-xs">{s.content}</pre>
                <button type="button" aria-label="Stoktan sil" className="grid h-9 w-9 place-items-center rounded-lg text-destructive hover:bg-secondary" onClick={() => dropStock.mutate(s.id)}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </details>
    </div>
  );
}
