import { describe, expect, it } from "vitest";
import { filterUsers, userSummary, type UserProfile, type UserSubscription } from "@/lib/admin-users";
const now = Date.parse("2026-12-13T12:00:00Z");
const profile = (id: string, extra: Partial<UserProfile> = {}): UserProfile => ({ id, username: id, tg_username: null, last_seen: "2026-12-01T12:00:00Z", created_at: "2026-12-01T12:00:00Z", balance_rub: 0, balance_tmt: 0, trial_used: false, ...extra });
const sub = (user_id: string, expires_at: string): UserSubscription => ({ id: user_id, user_id, plan_title: "1", expires_at, is_gift: false, config: null });
const users = [profile("a", { tg_username: "telegram_a", balance_rub: 80 }), profile("b", { last_seen: "2026-12-13T11:59:00Z", balance_tmt: 150 }), profile("c")];
const subs = [sub("a", "2026-12-15T12:00:00Z"), sub("b", "2026-12-12T12:00:00Z")];
describe("user management", () => {
  it("separates active, expiring, expired and never purchased users", () => {
    for (const [filter, ids] of [["active", ["a"]], ["expiring", ["a"]], ["expired", ["b"]], ["none", ["c"]]] as const) expect(filterUsers(users, subs, "", filter, "name", now).map((p) => p.id)).toEqual(ids);
  });
  it("finds login, Telegram handle and account ID", () => {
    expect(filterUsers(users, subs, "@telegram_a", "all", "name", now).map((p) => p.id)).toEqual(["a"]);
    expect(filterUsers(users, subs, "c", "all", "name", now).map((p) => p.id)).toEqual(["c"]);
  });
  it("filters online users and sorts each currency separately", () => {
    expect(filterUsers(users, subs, "", "online", "name", now).map((p) => p.id)).toEqual(["b"]);
    expect(filterUsers(users, subs, "", "all", "rub", now)[0]?.id).toBe("a");
    expect(filterUsers(users, subs, "", "all", "tmt", now)[0]?.id).toBe("b");
  });
  it("does not count an expired key as pending or expiry at the current time as active", () => {
    expect(userSummary([sub("a", "2026-12-13T12:00:00Z")], now)).toEqual({ active: 0, total: 1, expiring: false, expired: true, pendingKeys: 0 });
  });
});
