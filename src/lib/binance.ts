import { z } from "zod";
export const binanceTradeSchema = z.object({ orderType: z.string(), transactionId: z.string(), transactionTime: z.number().int(), amount: z.string(), currency: z.string(), receiverInfo: z.object({ binanceId: z.string() }) });
export function matchesBinanceTransfer(trade: z.infer<typeof binanceTradeSchema>, intent: { expected_usdt: number; receiver_id: string; created_at: string; expires_at: string }, transactionId: string): boolean {
  return trade.orderType === "C2C" && trade.transactionId === transactionId && trade.currency === "USDT" &&
    Number(trade.amount) > 0 && Math.round(Number(trade.amount) * 1000000) === Math.round(Number(intent.expected_usdt) * 1000000) &&
    trade.receiverInfo.binanceId === intent.receiver_id && trade.transactionTime >= Date.parse(intent.created_at) && trade.transactionTime <= Date.parse(intent.expires_at);
}