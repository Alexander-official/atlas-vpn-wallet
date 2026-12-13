import { z } from "zod";

export function telegramIds(value: string | undefined): string[] {
  return [...new Set((value ?? "").split(/[\s,;]+/).filter((id) => /^[1-9]\d*$/.test(id)))];
}
export function isAdminTelegramSender(chat: number | undefined, sender: number | undefined, adminId: string | undefined, additionalIds?: string): boolean {
  const allowed = telegramIds([adminId, additionalIds].filter(Boolean).join(","));
  return chat !== undefined && sender !== undefined && chat === sender && allowed.includes(String(sender));
}
const text = z.string().max(2000);
const translation = z.object({ title: text.optional(), description: text.optional(), badge: text.optional(), countries: text.optional(), features: text.optional() }).strict();
export const botPlanSchema = z.object({
  title: z.string().trim().min(1).max(100), duration_days: z.number().int().min(1).max(3660),
  price_rub: z.number().min(0).max(1000000), price_tmt: z.number().min(0).max(1000000),
  traffic_gb_month: z.number().int().min(1).max(100000).optional(), active: z.boolean().optional(), is_trial: z.boolean().optional(),
  sort: z.number().int().optional(), color: z.string().regex(/^(#[0-9a-fA-F]{6})?$/).optional(),
  description: text.optional(), badge: text.optional(), features: text.optional(), countries: text.optional(),
  translations: z.object({ ru: translation.optional(), tr: translation.optional(), en: translation.optional(), tk: translation.optional() }).strict().optional(),
}).strict();
export const TELEGRAM_HELP = `<b>ShopZara yönetimi</b>
/payments — bekleyen ödemeler
/users — kullanıcılar
/user girişadı — bakiye ve abonelikler
/messages girişadı — son destek mesajları
/reply girişadı mesaj — müşteriye cevap
/balance girişadı rub|tmt tutar — bakiye ekle/çıkar
/gift girişadı rub|tmt tarifeID — VPN hediye et
/plans — tarifeler ve ID’leri
/hide tarifeID · /show tarifeID
/planadd JSON — yeni tarife
/planedit tarifeID JSON — tarife düzenle

Örnek:
<code>/balance kullanici rub 50</code>
<code>/planadd {"title":"1","duration_days":30,"price_rub":199,"price_tmt":150,"translations":{"tr":{"title":"1 ay"},"ru":{"title":"1 мес."},"en":{"title":"1 mo"},"tk":{"title":"1 aý"}}}</code>

Ödeme düğmeleri doğrudan onaylar/reddeder. İşlemler yalnız sizin özel sohbetinizde kabul edilir.`;