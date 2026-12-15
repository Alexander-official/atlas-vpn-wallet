import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ rows: [] as Array<Record<string, unknown>>, user: "", offset: 0 }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => {
  const builder = { select: () => builder, eq: (_key: string, user: string) => { state.user = user; return builder; }, order: () => builder, range: async (start: number, end: number) => { state.offset = start; return { data: state.rows.slice(start, Math.min(end + 1, start + 3)), count: state.rows.length, error: null }; } };
  return builder;
} } }));
import { historyOptions, historyPage, historyType } from "@/lib/history";
describe("customer history", () => {
  it("defaults unknown categories and invalid pages safely", () => {
    expect(historyType("unknown")).toBe("orders");
    expect(historyPage(-2)).toBe(1);
    expect(historyPage(Infinity)).toBe(1);
  });
  it("fills a screen despite API caps and reads the next page for the same customer", async () => {
    state.rows = Array.from({ length: 16 }, (_, i) => ({ id: String(i), created_at: "2026-12-15T12:00:00Z", product_title: "Spotify", variant_label: "1 ay", price: 75, currency: "tmt", status: "delivered", admin_note: "" }));
    const qc = new QueryClient();
    const first = await qc.fetchQuery(historyOptions("customer-id", "orders", 1));
    expect(first.items).toHaveLength(15);
    expect(first.items[0]?.amount).toBe("75 TMT");
    expect(first.hasNext).toBe(true);
    const second = await qc.fetchQuery(historyOptions("customer-id", "orders", 2));
    expect(second.items.map((x) => x.id)).toEqual(["15"]);
    expect(second.hasNext).toBe(false);
    expect(state.user).toBe("customer-id");
  });
});
