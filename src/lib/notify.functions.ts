import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Builds the notification from database rows the caller can read, so clients cannot send arbitrary text.
export const notifyEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ kind: z.enum(["topup", "message"]), id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { notifyAdmin, esc } = await import("./telegram.server");
    const telegram = { token: process.env["TELEGRAM_BOT_TOKEN"], chatId: process.env["TELEGRAM_ADMIN_CHAT_ID"] };
    const { data: me } = await supabase.from("profiles").select("username, tg_username").eq("id", userId).single();
    const who = `${esc(me?.username ?? "?")}${me?.tg_username ? ` (@${esc(me.tg_username)})` : ""}`;
    if (data.kind === "topup") {
      const { data: t } = await supabase.from("topups").select("amount, method, user_id").eq("id", data.id).single();
      if (!t || t.user_id !== userId) return { ok: false };
      return await notifyAdmin(`💰 <b>Yeni bakiye talebi</b>\n${who}\n${Number(t.amount)} ${t.method === "tmt" ? "TMT" : "₽ (T-Bank)"}`, telegram, { inline_keyboard: [[{ text: "Onayla", callback_data: `/approve ${data.id}` }, { text: "Reddet", callback_data: `/reject ${data.id}` }]] });
    } else {
      const { data: m } = await supabase.from("messages").select("body, image_path, sender_id, user_id").eq("id", data.id).single();
      if (!m || m.sender_id !== userId || m.user_id !== userId) return { ok: false };
      return await notifyAdmin(`💬 <b>Destek mesajı</b> — ${who}\n${m.body ? esc(m.body.slice(0, 500)) : "📷 Fotoğraf"}\n\n<code>/reply ${esc(me?.username ?? "")} cevabınız</code>`, telegram);
    }
    return { ok: false as const, error: "Bildirim gönderilemedi." };
  });

export const testTelegramNotification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || !isAdmin) return { ok: false as const, error: "Bu işlem için yönetici yetkisi gerekli." };
    const { notifyAdmin } = await import("./telegram.server");
    return notifyAdmin("✅ <b>ShopZara test bildirimi</b>\nBot bağlantısı çalışıyor.", {
      token: process.env["TELEGRAM_BOT_TOKEN"],
      chatId: process.env["TELEGRAM_ADMIN_CHAT_ID"],
    });
  });

export const activateTelegramBot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || !isAdmin) return { ok: false as const, error: "Yönetici yetkisi gerekli." };
    const token = process.env["TELEGRAM_BOT_TOKEN"];
    if (!token) return { ok: false as const, error: "Bot ayarı eksik." };
    const { telegramApi, webhookSecret } = await import("./telegram-admin.server");
    const candidates = ["https://project--62df6eb4-3e66-44bd-bde6-0ba0983bb3be.lovable.app/api/public/telegram/webhook", "https://project--62df6eb4-3e66-44bd-bde6-0ba0983bb3be-dev.lovable.app/api/public/telegram/webhook"];
    try {
      let url: string | undefined;
      for (const candidate of candidates) {
        try {
          const response = await fetch(candidate, { signal: AbortSignal.timeout(5000) });
          const body: unknown = await response.json();
          if (response.ok && body && typeof body === "object" && "service" in body && body.service === "shopzara-telegram-v1") { url = candidate; break; }
        } catch { /* Only register a reachable, current endpoint. */ }
      }
      if (!url) return { ok: false as const, error: "Bot adresi henüz yeni sürüme ulaşmıyor. Güncel sürümü yayınlayıp yeniden deneyin." };
      const result = await telegramApi(token, "setWebhook", { url, secret_token: webhookSecret(token), allowed_updates: ["message", "callback_query"] });
      if (!result.ok) return { ok: false as const, error: "Telegram bot adresini kaydedemedi." };
      await telegramApi(token, "setMyCommands", { commands: [{ command: "start", description: "ShopZara yönetim menüsü" }, { command: "payments", description: "Bekleyen ödemeler" }, { command: "users", description: "Kullanıcılar ve bakiyeler" }, { command: "plans", description: "Tarife yönetimi" }, { command: "help", description: "Tüm yönetici komutları" }] });
      return { ok: true as const };
    } catch { return { ok: false as const, error: "Bot adresine ulaşılamadı. Önizleme hazır olunca tekrar deneyin." }; }
  });
