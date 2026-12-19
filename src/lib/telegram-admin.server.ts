import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { notifyAdmin, esc, type TelegramCredentials } from "./telegram.server";
import { botPlanSchema, isAdminTelegramSender, TELEGRAM_HELP } from "./telegram-admin";

export function webhookSecret(token: string): string {
  return createHash("sha256").update(`shopzara-telegram-webhook:${token}`).digest("base64url");
}
export function verifyWebhook(actual: string, token: string): boolean {
  const a = Buffer.from(actual), b = Buffer.from(webhookSecret(token));
  return a.length === b.length && timingSafeEqual(a, b);
}
const keyboard = { inline_keyboard: [[{ text: "Ödemeler", callback_data: "/payments" }, { text: "Kullanıcılar", callback_data: "/users" }], [{ text: "Tarifeler", callback_data: "/plans" }, { text: "Yardım", callback_data: "/help" }], [{ text: "Siteyi aç", url: "https://shopzara.shop/admin" }]] };
export const telegramUpdateSchema = z.object({
  update_id: z.number().int(),
  message: z.object({ chat: z.object({ id: z.number() }), from: z.object({ id: z.number() }).optional(), text: z.string().max(16000).optional() }).optional(),
  callback_query: z.object({ id: z.string(), from: z.object({ id: z.number() }), data: z.string().max(64).optional(), message: z.object({ chat: z.object({ id: z.number() }) }).optional() }).optional(),
});

export async function telegramApi(token: string, method: string, body: object): Promise<{ ok: boolean; description?: string }> {
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await r.json() as { ok: boolean; description?: string };
    if (!r.ok || !data.ok) console.error(`Telegram method ${method} failed [${r.status}]`);
    return data;
  } catch { return { ok: false, description: "Telegram bağlantısı kurulamadı." }; }
}
export async function handleTelegramUpdate(update: z.infer<typeof telegramUpdateSchema>, credentials: TelegramCredentials): Promise<void> {
  const callback = update.callback_query;
  const chat = callback?.message?.chat.id ?? update.message?.chat.id;
  const sender = callback?.from.id ?? update.message?.from?.id;
  if (!isAdminTelegramSender(chat, sender, credentials.chatId, credentials.additionalAdminIds)) return;
  if (callback && credentials.token) await telegramApi(credentials.token, "answerCallbackQuery", { callback_query_id: callback.id });
  const raw = callback?.data ?? update.message?.text ?? "/help";
  const [first = "", ...args] = raw.trim().split(/\s+/);
  const command = first.split("@")[0] ?? "";
  const send = (text: string, markup: unknown = keyboard) => notifyAdmin(text.slice(0, 3900), { token: credentials.token, chatId: String(chat) }, markup);
  const { data: roles, error: roleError } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin").order("id").limit(1);
  const adminId = roles?.[0]?.user_id;
  if (roleError || !adminId) { await send("Yönetici hesabı bulunamadı."); return; }
  const profile = async (name: string | undefined) => {
    const { data, error } = await supabaseAdmin.from("profiles").select("*").eq("username", name ?? "").single();
    if (error || !data) throw new Error("Kullanıcı bulunamadı. Sitedeki giriş adını yazın.");
    return data;
  };
  try {
    if (["/start", "/help", "/menu"].includes(command)) { await send(TELEGRAM_HELP); return; }
    if (command === "/payments") {
      const { data, error } = await supabaseAdmin.from("topups").select("id,user_id,amount,method").eq("status", "pending").order("created_at", { ascending: false }).limit(10);
      if (error) throw error;
      if (!data?.length) { await send("Bekleyen ödeme yok."); return; }
      for (const t of data) {
        const { data: p } = await supabaseAdmin.from("profiles").select("username").eq("id", t.user_id).single();
        await send(`<b>${esc(p?.username ?? "?")}</b> · ${t.amount} ${t.method === "tmt" ? "TMT" : "₽"}\n<code>${t.id}</code>`, { inline_keyboard: [[{ text: "Onayla", callback_data: `/approve ${t.id}` }, { text: "Reddet", callback_data: `/reject ${t.id}` }]] });
      }
      return;
    }
    if (command === "/users") {
      const { data, error } = await supabaseAdmin.from("profiles").select("username,balance_rub,balance_tmt").order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      await send(`<b>Son kullanıcılar</b>\n${(data ?? []).map((p) => `<code>/user ${esc(p.username)}</code> · ${p.balance_rub}₽ / ${p.balance_tmt} TMT`).join("\n")}`); return;
    }
    if (command === "/user" || command === "/messages") {
      const p = await profile(args[0]);
      if (command === "/messages") {
        const { data, error } = await supabaseAdmin.from("messages").select("body,image_path,sender_id,channel").eq("user_id", p.id).order("created_at", { ascending: false }).limit(10);
        if (error) throw error;
        await send(`<b>${esc(p.username)} — son mesajlar</b>\n${(data ?? []).reverse().map((m) => `${m.channel === "topup" ? "🧾 " : ""}${m.sender_id === p.id ? "Müşteri" : "Yönetici"}: ${esc(m.body ?? "📷 Fotoğraf (sitede açın)")}`).join("\n")}\n\n<code>/reply ${esc(p.username)} mesajınız</code>`);
      } else {
        const { data, error } = await supabaseAdmin.from("subscriptions").select("plan_title,expires_at,is_gift").eq("user_id", p.id).order("created_at", { ascending: false }).limit(5);
        if (error) throw error;
        await send(`<b>${esc(p.username)}</b>\n${p.balance_rub} ₽ · ${p.balance_tmt} TMT\nTelegram: ${esc(p.tg_username ?? "—")}\n${(data ?? []).map((s) => `${esc(s.plan_title)} · ${s.expires_at.slice(0, 10)}${s.is_gift ? " · Hediye" : ""}`).join("\n")}\n\n<code>/balance ${esc(p.username)} rub 50</code>\n<code>/gift ${esc(p.username)} tmt tarifeID</code>`);
      }
      return;
    }
    if (command === "/plans") {
      const { data, error } = await supabaseAdmin.from("plans").select("id,title,price_rub,price_tmt,active").order("sort").limit(20);
      if (error) throw error;
      for (const p of data ?? []) await send(`${esc(p.title)} · ${p.price_rub}₽ / ${p.price_tmt} TMT\n<code>${p.id}</code>`, { inline_keyboard: [[{ text: p.active ? "Gizle" : "Göster", callback_data: `${p.active ? "/hide" : "/show"} ${p.id}` }, { text: "Düzenle", url: "https://shopzara.shop/admin" }]] });
      await send("Tarife eklemek için /planadd JSON; düzenlemek için /planedit tarifeID JSON. Alanlar ve örnek için /help."); return;
    }
    if (command === "/planadd" || command === "/planedit") {
      const id = command === "/planedit" ? z.string().uuid().parse(args.shift()) : "00000000-0000-0000-0000-000000000000";
      const input = JSON.parse(args.join(" ")) as unknown;
      const data = command === "/planedit" ? botPlanSchema.partial().parse(input) : botPlanSchema.parse(input);
      if (command === "/planedit" && data.translations) {
        const { data: existing, error: readError } = await supabaseAdmin.from("plans").select("translations").eq("id", id).single();
        if (readError || !existing) throw new Error("Tarife bulunamadı.");
        const base = existing.translations && typeof existing.translations === "object" && !Array.isArray(existing.translations) ? existing.translations : {};
        const merged: Record<string, unknown> = { ...base };
        for (const [lang, fields] of Object.entries(data.translations)) {
          const previous = base[lang];
          merged[lang] = { ...(previous && typeof previous === "object" && !Array.isArray(previous) ? previous : {}), ...fields };
        }
        data.translations = botPlanSchema.shape.translations.parse(merged);
      }
      const { data: result, error } = await supabaseAdmin.rpc("telegram_plan_action", { p_update: update.update_id, p_admin: adminId, p_id: id, p_data: data });
      if (error) throw error;
      await send(`✅ Tarife kaydedildi.\n${esc(JSON.stringify(result))}`); return;
    }
    const action = command.slice(1);
    let payload: Record<string, string | number>;
    if (["approve", "reject", "hide", "show"].includes(action)) payload = { id: z.string().uuid().parse(args[0]) };
    else if (["reply", "balance", "gift"].includes(action)) {
      const p = await profile(args[0]);
      if (action === "reply") payload = { user: p.id, text: z.string().trim().min(1).max(4000).parse(args.slice(1).join(" ")) };
      else {
        const currency = z.enum(["rub", "tmt"]).parse(args[1]);
        payload = action === "gift" ? { user: p.id, currency, plan: z.string().uuid().parse(args[2]) } : { user: p.id, currency, amount: z.number().finite().min(-100000).max(100000).refine((n) => n !== 0).parse(Number(args[2])) };
      }
    } else { await send("Komut tanınmadı. /help ile örnekleri açın."); return; }
    const { data: result, error } = await supabaseAdmin.rpc("telegram_admin_action", { p_update: update.update_id, p_admin: adminId, p_action: action, p_data: payload });
    if (error) throw error;
    if (action === "gift" && result && typeof result === "object" && !Array.isArray(result) && typeof result["subscriptionId"] === "string") {
      const sid = result["subscriptionId"];
      const { data: sub } = await supabaseAdmin.from("subscriptions").select("config,user_id,plan_id,currency").eq("id", sid).single();
      if (sub && !sub.config && sub.plan_id) {
        const [{ data: p }, { data: plan }] = await Promise.all([supabaseAdmin.from("profiles").select("username").eq("id", sub.user_id).single(), supabaseAdmin.from("plans").select("duration_days,traffic_gb_month").eq("id", sub.plan_id).single()]);
        if (p && plan) {
          try {
            const { provisionVpn } = await import("./vpn.server");
            const config = await provisionVpn({ panel: sub.currency === "tmt" ? "TM" : "RU", panelUsername: `web_${p.username}`, days: plan.duration_days, trafficGbTotal: plan.traffic_gb_month, note: `Telegram gift ${sid}` });
            const { error: saveError } = await supabaseAdmin.from("subscriptions").update({ config }).eq("id", sid);
            if (saveError) throw saveError;
          } catch { await send("Hediye kaydedildi; panel anahtarı oluşturulamadı. Sitedeki aboneliğe anahtarı elle ekleyin."); return; }
        }
      }
    }
    await send("✅ İşlem tamamlandı. Aynı Telegram isteği tekrar işlense bile ikinci kez uygulanmaz.");
  } catch (error) {
    const message = error instanceof Error ? error.message : "İşlem başarısız.";
    await send(`❌ ${esc(message.includes("not_pending") ? "Ödeme zaten işlenmiş." : error instanceof z.ZodError || error instanceof SyntaxError ? "Komut formatı hatalı. /help örneklerini kullanın." : message)}`);
  }
}