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
    const { data: me } = await supabase.from("profiles").select("username, tg_username").eq("id", userId).single();
    const who = `${esc(me?.username ?? "?")}${me?.tg_username ? ` (@${esc(me.tg_username)})` : ""}`;
    if (data.kind === "topup") {
      const { data: t } = await supabase.from("topups").select("amount, method, user_id").eq("id", data.id).single();
      if (!t || t.user_id !== userId) return { ok: false };
      await notifyAdmin(`💰 <b>Yeni bakiye talebi</b>\n${who}\n${Number(t.amount)} ${t.method === "tmt" ? "TMT" : "₽ (T-Bank)"}`);
    } else {
      const { data: m } = await supabase.from("messages").select("body, image_path, sender_id, user_id").eq("id", data.id).single();
      if (!m || m.sender_id !== userId || m.user_id !== userId) return { ok: false };
      await notifyAdmin(`💬 <b>Destek mesajı</b> — ${who}\n${m.body ? esc(m.body.slice(0, 500)) : "📷 Fotoğraf"}`);
    }
    return { ok: true };
  });
