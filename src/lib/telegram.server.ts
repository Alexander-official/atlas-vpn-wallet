import { telegramIds } from "./telegram-admin";
export type TelegramCredentials = {
  token: string | undefined;
  chatId: string | undefined;
  additionalAdminIds?: string;
  notificationIds?: string;
};

export type TelegramNotifyResult = { ok: true } | { ok: false; error: string };

export function telegramCredentials(): TelegramCredentials {
  return {
    token: process.env["TELEGRAM_BOT_TOKEN"], chatId: process.env["TELEGRAM_ADMIN_CHAT_ID"],
    ...(process.env["TELEGRAM_ADDITIONAL_ADMIN_IDS"] ? { additionalAdminIds: process.env["TELEGRAM_ADDITIONAL_ADMIN_IDS"] } : {}),
    ...(process.env["TELEGRAM_NOTIFICATION_CHAT_IDS"] ? { notificationIds: process.env["TELEGRAM_NOTIFICATION_CHAT_IDS"] } : {}),
  };
}

export async function notifyAdmin(text: string, credentials: TelegramCredentials, replyMarkup?: unknown): Promise<TelegramNotifyResult> {
  const ids = telegramIds([credentials.chatId, credentials.additionalAdminIds, credentials.notificationIds].filter(Boolean).join(","));
  if (!credentials.token || !ids.length) return { ok: false, error: "Telegram bot ayarları eksik." };
  const failures: string[] = [];
  for (const id of ids) {
    const result = await sendTelegram(text, { token: credentials.token, chatId: id }, replyMarkup);
    if (!result.ok) failures.push(`${id}: ${result.error}`);
  }
  return failures.length ? { ok: false, error: failures.join(" · ") } : { ok: true };
}

// Sends admin notifications through the user's own Telegram bot.
async function sendTelegram(text: string, credentials: TelegramCredentials, replyMarkup?: unknown): Promise<TelegramNotifyResult> {
  const { token, chatId } = credentials;
  if (!token || !chatId) return { ok: false, error: "Telegram bot ayarları eksik." };
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true, ...(replyMarkup ? { reply_markup: replyMarkup } : {}) }),
    });
    if (!res.ok) {
      const detail = await res.text();
      console.error(`Telegram notify failed [${res.status}]: ${detail}`);
      const needsStart = res.status === 403 || /chat not found|bot can't initiate/i.test(detail);
      return {
        ok: false,
        error: needsStart
          ? "Bot bu sohbete yazamıyor. Yönetici Telegram hesabından @shopzara_bot sohbetini açıp /start gönderin."
          : `Telegram bildirimi gönderilemedi (HTTP ${res.status}).`,
      };
    }
    const body = await res.json() as { ok?: boolean };
    if (!body.ok) return { ok: false, error: "Telegram bildirimi kabul etmedi." };
    return { ok: true };
  } catch (e) {
    console.error("Telegram notify connection failed");
    return { ok: false, error: "Telegram servisine ulaşılamadı." };
  }
}

export const esc = (s: string) => s.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c] ?? c);
