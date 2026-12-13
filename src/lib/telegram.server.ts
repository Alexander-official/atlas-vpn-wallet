export type TelegramCredentials = {
  token: string | undefined;
  chatId: string | undefined;
};

export type TelegramNotifyResult = { ok: true } | { ok: false; error: string };

// Sends admin notifications through the user's own Telegram bot.
export async function notifyAdmin(text: string, credentials: TelegramCredentials, replyMarkup?: unknown): Promise<TelegramNotifyResult> {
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
    return { ok: true };
  } catch (e) {
    console.error("Telegram notify connection failed");
    return { ok: false, error: "Telegram servisine ulaşılamadı." };
  }
}

export const esc = (s: string) => s.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c] ?? c);
