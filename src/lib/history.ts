import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/lib/currency";

export const HISTORY_TYPES = ["orders", "vpn", "topups", "binance", "exchange"] as const;
export type HistoryType = typeof HISTORY_TYPES[number];
export const historyType = (value?: string): HistoryType => HISTORY_TYPES.find((x) => x === value) ?? "orders";
export const historyPage = (value?: number) => Number.isFinite(value) ? Math.max(1, Math.floor(value ?? 1)) : 1;
export type HistoryItem = { id: string; date: string; title: string; amount: string; status: string; note: string };
const PAGE_SIZE = 15;

export function historyOptions(userId: string, type: HistoryType, page: number) {
  return queryOptions({
    queryKey: ["history", userId, type, page],
    refetchInterval: 15000,
    queryFn: async () => {
      const start = (page - 1) * PAGE_SIZE;
      const items: HistoryItem[] = [];
      let count = 0;
      // Continue if the API returns fewer rows than the requested screenful.
      while (items.length < PAGE_SIZE) {
        const offset = start + items.length;
        const end = start + PAGE_SIZE - 1;
        let batch: HistoryItem[];
        if (type === "orders") {
          const r = await supabase.from("orders").select("id,created_at,product_title,variant_label,price,currency,status,admin_note", { count: "exact" }).eq("user_id", userId).order("created_at", { ascending: false }).order("id").range(offset, end);
          if (r.error) throw r.error;
          count = r.count ?? 0;
          batch = (r.data ?? []).map((x) => ({ id: x.id, date: x.created_at, title: `${x.product_title} · ${x.variant_label}`, amount: money(x.price, x.currency === "tmt" ? "tmt" : "rub"), status: x.status, note: x.admin_note }));
        } else if (type === "vpn") {
          const r = await supabase.from("subscriptions").select("id,created_at,plan_title,price,currency,is_gift", { count: "exact" }).eq("user_id", userId).order("created_at", { ascending: false }).order("id").range(offset, end);
          if (r.error) throw r.error;
          count = r.count ?? 0;
          batch = (r.data ?? []).map((x) => ({ id: x.id, date: x.created_at, title: x.plan_title, amount: money(x.price, x.currency === "tmt" ? "tmt" : "rub"), status: x.is_gift ? "gift" : "purchased", note: "" }));
        } else if (type === "topups") {
          const r = await supabase.from("topups").select("*", { count: "exact" }).eq("user_id", userId).order("created_at", { ascending: false }).order("id").range(offset, end);
          if (r.error) throw r.error;
          count = r.count ?? 0;
          batch = (r.data ?? []).map((x) => ({ id: x.id, date: x.created_at, title: x.method === "tmt" ? "TMT" : "T-Bank", amount: money(x.amount, x.method === "tmt" ? "tmt" : "rub"), status: x.status, note: x.admin_note ?? "" }));
        } else if (type === "binance") {
          const r = await supabase.from("binance_payments").select("id,created_at,local_amount,currency,expected_usdt,status,transaction_id", { count: "exact" }).eq("user_id", userId).order("created_at", { ascending: false }).order("id").range(offset, end);
          if (r.error) throw r.error;
          count = r.count ?? 0;
          batch = (r.data ?? []).map((x) => ({ id: x.id, date: x.created_at, title: `Binance · ${x.expected_usdt} USDT`, amount: money(x.local_amount, x.currency === "tmt" ? "tmt" : "rub"), status: x.status, note: x.transaction_id ?? "" }));
        } else {
          const r = await supabase.from("exchange_requests").select("id,created_at,from_code,to_code,chain,amount,receive_amount,status,admin_note", { count: "exact" }).eq("user_id", userId).order("created_at", { ascending: false }).order("id").range(offset, end);
          if (r.error) throw r.error;
          count = r.count ?? 0;
          batch = (r.data ?? []).map((x) => ({ id: x.id, date: x.created_at, title: `${x.from_code}${x.chain ? ` (${x.chain})` : ""} → ${x.to_code}`, amount: `${x.amount} ${x.from_code} → ${x.receive_amount} ${x.to_code}`, status: x.status, note: x.admin_note }));
        }
        items.push(...batch);
        if (!batch.length || start + items.length >= count) break;
      }
      return { items, count, hasNext: start + items.length < count };
    },
  });
}
