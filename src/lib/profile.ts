import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Telegram name as stored: no @ or link prefix. null clears it, undefined means it is not a valid name. */
export function cleanTelegram(value: string): string | null | undefined {
  const name = value.trim().replace(/^(https?:\/\/)?t\.me\//i, "").replace(/^@/, "");
  if (!name) return null;
  return /^[A-Za-z0-9_]{5,32}$/.test(name) ? name : undefined;
}

export function profileStatsOptions(userId: string) {
  return queryOptions({
    queryKey: ["profileStats", userId],
    queryFn: async () => {
      const [subs, orders] = await Promise.all([
        supabase.from("subscriptions").select("id", { count: "exact", head: true }).eq("user_id", userId).gt("expires_at", new Date().toISOString()),
        supabase.from("orders").select("id", { count: "exact", head: true }).eq("user_id", userId),
      ]);
      if (subs.error) throw subs.error;
      if (orders.error) throw orders.error;
      return { activeSubs: subs.count ?? 0, orders: orders.count ?? 0 };
    },
  });
}
