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
      await supabaseAdmin.from("subscriptions").update({ config }).eq("id", subId);
      await notifyAdmin(`🛒 <b>Satış</b> — ${esc(profile.username)}\n${plan.duration_days} gün · ${data.currency === "tmt" ? "TMT" : "₽"}\n✅ VPN otomatik açıldı`);
      return { ok: true as const, provisioned: true };
    } catch (e) {
      // Purchase stays valid; admin can paste the key manually from the admin panel.
      console.error("VPN provisioning failed:", e);
      await notifyAdmin(`⚠️ <b>Satış</b> — ${esc(profile.username)}\n${plan.duration_days} gün · ${data.currency === "tmt" ? "TMT" : "₽"}\nPanel hatası: anahtarı admin panelinden elle girin.`);
      return { ok: true as const, provisioned: false };
    }
  });
