import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const checkBinanceTransfer = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ intentId: z.string().uuid(), transactionId: z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9_-]+$/) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: intent, error } = await context.supabase.from("binance_payments").select("*").eq("id", data.intentId).eq("user_id", context.userId).single();
    if (error || !intent) return { ok: false as const, reason: "not_found" };
    if (intent.status === "approved") return { ok: true as const };
    if (Date.parse(intent.expires_at) < Date.now()) return { ok: false as const, reason: "expired" };
    const key = process.env["BINANCE_API_KEY"], secret = process.env["BINANCE_API_SECRET"];
    if (!key || !secret) return { ok: false as const, reason: "unavailable" };
    try {
      const { getBinanceHistory } = await import("./binance.server");
      const { binanceTradeSchema, matchesBinanceTransfer } = await import("./binance");
      const trades = await getBinanceHistory(key, secret, Date.parse(intent.created_at), Math.min(Date.now(), Date.parse(intent.expires_at)));
      const trade = trades.map((v) => binanceTradeSchema.safeParse(v)).find((v) => v.success && matchesBinanceTransfer(v.data, intent, data.transactionId));
      if (!trade?.success) return { ok: false as const, reason: "mismatch" };
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error: creditError } = await supabaseAdmin.rpc("complete_binance_payment", { p_id: intent.id, p_transaction: trade.data.transactionId, p_usdt: Number(trade.data.amount), p_receiver: trade.data.receiverInfo.binanceId, p_time: new Date(trade.data.transactionTime).toISOString() });
      if (creditError) return { ok: false as const, reason: "used_or_invalid" };
      const { notifyAdmin, esc } = await import("./telegram.server");
      const { data: p } = await context.supabase.from("profiles").select("username").eq("id", context.userId).single();
      await notifyAdmin(`✅ <b>Binance ID ödemesi</b>\n${esc(p?.username ?? "?")} · ${intent.local_amount} ${intent.currency === "rub" ? "₽" : "TMT"}\n${intent.expected_usdt} USDT · ${esc(trade.data.transactionId)}`, { token: process.env["TELEGRAM_BOT_TOKEN"], chatId: process.env["TELEGRAM_ADMIN_CHAT_ID"] });
      return { ok: true as const };
    } catch { return { ok: false as const, reason: "unavailable" }; }
  });

export const testBinanceConnection = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: isAdmin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || !isAdmin) return { ok: false as const, error: "Yönetici yetkisi gerekli." };
  const key = process.env["BINANCE_API_KEY"], secret = process.env["BINANCE_API_SECRET"];
  if (!key || !secret) return { ok: false as const, error: "Binance anahtarları eksik." };
  try {
    const { getBinanceHistory } = await import("./binance.server");
    await getBinanceHistory(key, secret, Date.now() - 3600000, Date.now());
    return { ok: true as const };
  } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : "Binance bağlantısı başarısız." }; }
});