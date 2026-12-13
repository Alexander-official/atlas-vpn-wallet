import type { Tables } from "@/integrations/supabase/types";

export type UserProfile = Pick<Tables<"profiles">, "id" | "username" | "tg_username" | "last_seen" | "balance_rub" | "balance_tmt" | "created_at" | "trial_used">;
export type UserSubscription = Pick<Tables<"subscriptions">, "id" | "user_id" | "plan_title" | "expires_at" | "is_gift" | "config">;
export const USER_FILTERS = [{ value: "all", label: "Tümü" }, { value: "online", label: "Çevrimiçi" }, { value: "active", label: "Aktif VPN" }, { value: "expiring", label: "Yakında bitiyor" }, { value: "expired", label: "Süresi dolmuş" }, { value: "none", label: "VPN almamış" }] as const;
export function userSummary(subs: UserSubscription[], now: number) {
  const active = subs.filter((s) => Date.parse(s.expires_at) > now);
  return { active: active.length, total: subs.length, expiring: active.some((s) => Date.parse(s.expires_at) <= now + 7 * 86400000), expired: subs.length > 0 && !active.length, pendingKeys: active.filter((s) => !s.config).length };
}
export function filterUsers(profiles: UserProfile[], subscriptions: UserSubscription[], query: string, filter: string, sort: string, now: number) {
  const byUser = new Map<string, UserSubscription[]>();
  for (const sub of subscriptions) { const rows = byUser.get(sub.user_id) ?? []; rows.push(sub); byUser.set(sub.user_id, rows); }
  const q = query.trim().toLocaleLowerCase("tr-TR").replace(/^@/, "");
  return profiles.map((p) => ({ ...p, ...userSummary(byUser.get(p.id) ?? [], now), online: now - Date.parse(p.last_seen) < 120000 }))
    .filter((p) => !q || [p.username, p.tg_username ?? "", p.id].some((text) => text.toLocaleLowerCase("tr-TR").includes(q)))
    .filter((p) => filter === "online" ? p.online : filter === "active" ? p.active > 0 : filter === "expiring" ? p.expiring : filter === "expired" ? p.expired : filter === "none" ? p.total === 0 : true)
    .sort((a, b) => (sort === "newest" ? Date.parse(b.created_at) - Date.parse(a.created_at) : sort === "seen" ? Date.parse(b.last_seen) - Date.parse(a.last_seen) : sort === "rub" ? b.balance_rub - a.balance_rub : sort === "tmt" ? b.balance_tmt - a.balance_tmt : a.username.localeCompare(b.username, "tr")) || a.id.localeCompare(b.id));
}
