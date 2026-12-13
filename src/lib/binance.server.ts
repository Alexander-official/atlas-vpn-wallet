import { createHmac } from "node:crypto";
import { z } from "zod";
export async function getBinanceHistory(key: string, secret: string, start: number, end: number): Promise<unknown[]> {
  const params = new URLSearchParams({ startTime: String(start), endTime: String(end), limit: "100", recvWindow: "5000", timestamp: String(Date.now()) });
  const signature = createHmac("sha256", secret).update(params.toString()).digest("hex");
  const response = await fetch(`https://api.binance.com/sapi/v1/pay/transactions?${params}&signature=${signature}`, { headers: { "X-MBX-APIKEY": key }, signal: AbortSignal.timeout(15000) });
  const body: unknown = await response.json();
  if (!response.ok) {
    const parsed = z.object({ code: z.number().optional() }).safeParse(body);
    console.error(`Binance history failed [${response.status}], code ${parsed.success ? parsed.data.code ?? "unknown" : "unknown"}`);
    throw new Error(`Binance işlem geçmişi okunamadı (HTTP ${response.status}). API okuma yetkisi ve izin verilen IP’leri kontrol edin.`);
  }
  const parsed = z.object({ data: z.array(z.unknown()), success: z.boolean().optional() }).safeParse(body);
  if (!parsed.success || parsed.data.success === false) throw new Error("Binance işlem geçmişini doğrulayamadı.");
  return parsed.data.data;
}