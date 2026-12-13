import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const purchasePlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ planId: z.string().uuid(), currency: z.enum(["rub", "tmt"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: subId, error } = await supabase.rpc("buy_plan", { p_plan: data.planId, p_currency: data.currency });
    if (error) return { ok: false as const, error: error.message };

    const [{ data: plan }, { data: profile }] = await Promise.all([
      supabase.from("plans").select("duration_days, traffic_gb_month").eq("id", data.planId).single(),
      supabase.from("profiles").select("username").eq("id", userId).single(),
    ]);
    if (!plan || !profile) return { ok: true as const, provisioned: false };
    const { notifyAdmin, esc } = await import("./telegram.server");
    const telegram = { token: process.env["TELEGRAM_BOT_TOKEN"], chatId: process.env["TELEGRAM_ADMIN_CHAT_ID"] };
    try {
      const { provisionVpn } = await import("./vpn.server");
      const config = await provisionVpn({
        panel: data.currency === "tmt" ? "TM" : "RU",
        panelUsername: `web_${profile.username}`,
        days: plan.duration_days,
        trafficGbMonth: plan.traffic_gb_month,
        note: `site user ${userId}`,
      });
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error: updateError } = await supabaseAdmin.from("subscriptions").update({ config }).eq("id", subId);
      if (updateError) throw updateError;
      await notifyAdmin(`🛒 <b>Satış</b> — ${esc(profile.username)}\n${plan.duration_days} gün · ${data.currency === "tmt" ? "TMT" : "₽"}\n✅ VPN otomatik açıldı`, telegram);
      return { ok: true as const, provisioned: true };
    } catch (e) {
      // Purchase stays valid; admin can paste the key manually from the admin panel.
      console.error("VPN provisioning failed:", e);
      await notifyAdmin(`⚠️ <b>Satış</b> — ${esc(profile.username)}\n${plan.duration_days} gün · ${data.currency === "tmt" ? "TMT" : "₽"}\nPanel hatası: anahtarı admin panelinden elle girin.`, telegram);
      return { ok: true as const, provisioned: false };
    }
  });

export const giftPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid(), planId: z.string().uuid(), currency: z.enum(["rub", "tmt"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    // The database function verifies the caller's admin role and creates a zero-price gift
    // without touching either balance. Never replace this with a direct client insert.
    const { data: subId, error } = await supabase.rpc("admin_gift_plan", {
      p_user: data.userId,
      p_plan: data.planId,
      p_currency: data.currency,
    });
    if (error) return { ok: false as const, error: error.message };

    const [{ data: plan }, { data: profile }] = await Promise.all([
      supabase.from("plans").select("duration_days, traffic_gb_month").eq("id", data.planId).single(),
      supabase.from("profiles").select("username").eq("id", data.userId).single(),
    ]);
    if (!plan || !profile) return { ok: true as const, provisioned: false };
    const { notifyAdmin, esc } = await import("./telegram.server");
    const telegram = { token: process.env["TELEGRAM_BOT_TOKEN"], chatId: process.env["TELEGRAM_ADMIN_CHAT_ID"] };
    const panel = data.currency === "tmt" ? "TM" : "RU";
    try {
      const { provisionVpn } = await import("./vpn.server");
      const config = await provisionVpn({
        panel,
        panelUsername: `web_${profile.username}`,
        days: plan.duration_days,
        trafficGbMonth: plan.traffic_gb_month,
        note: `site gift for ${data.userId}`,
      });
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error: updateError } = await supabaseAdmin.from("subscriptions").update({ config }).eq("id", subId);
      if (updateError) throw updateError;
      await notifyAdmin(`🎁 <b>Hediye VPN</b> — ${esc(profile.username)}\n${plan.duration_days} gün · ${panel}\n✅ VPN otomatik açıldı`, telegram);
      return { ok: true as const, provisioned: true };
    } catch (e) {
      console.error("Gift VPN provisioning failed:", e);
      await notifyAdmin(`⚠️ <b>Hediye VPN</b> — ${esc(profile.username)}\n${plan.duration_days} gün · ${panel}\nPanel hatası: anahtarı admin panelinden elle girin.`, telegram);
      return { ok: true as const, provisioned: false };
    }
  });
