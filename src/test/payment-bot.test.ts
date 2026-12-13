import { describe, it, expect } from "vitest";
import { matchesBinanceTransfer } from "@/lib/binance";
import { botPlanSchema, isAdminTelegramSender, telegramIds } from "@/lib/telegram-admin";
describe("Telegram admin access", () => {
  it("accepts only the configured admin in their private chat", () => {
    expect(isAdminTelegramSender(123, 123, "123")).toBe(true);
    expect(isAdminTelegramSender(123, 456, "123")).toBe(false);
    expect(isAdminTelegramSender(-123, 123, "123")).toBe(false);
    expect(isAdminTelegramSender(123, 123, undefined)).toBe(false);
  });
  it("allows the additional admin only in their own private chat", () => {
    expect(isAdminTelegramSender(9274558294, 9274558294, "7230388099", "9274558294")).toBe(true);
    expect(isAdminTelegramSender(7230388099, 7230388099, "7230388099", "9274558294")).toBe(true);
    expect(isAdminTelegramSender(9274558294, 7230388099, "7230388099", "9274558294")).toBe(false);
    expect(isAdminTelegramSender(-9274558294, 9274558294, "7230388099", "9274558294")).toBe(false);
    expect(telegramIds("7230388099,9274558294,9274558294,bad")).toEqual(["7230388099", "9274558294"]);
  });
  it("rejects fields outside editable plan content", () => {
    expect(botPlanSchema.partial().safeParse({ id: "fake", price_rub: 10 }).success).toBe(false);
    expect(botPlanSchema.partial().safeParse({ price_rub: -10 }).success).toBe(false);
  });
});
describe("Binance ID verification", () => {
  const intent = { expected_usdt: 1.234567, receiver_id: "1147440391", created_at: "2026-12-13T13:00:00Z", expires_at: "2026-12-13T13:30:00Z" };
  const trade = { orderType: "C2C", transactionId: "tx-123", transactionTime: Date.parse("2026-12-13T13:05:00Z"), currency: "USDT", amount: "1.234567", receiverInfo: { binanceId: "1147440391" } };
  it("requires the receiving ID supplied by the owner", () => {
    expect(matchesBinanceTransfer(trade, intent, "tx-123")).toBe(true);
    expect(matchesBinanceTransfer({ ...trade, receiverInfo: { binanceId: "other" } }, intent, "tx-123")).toBe(false);
  });
  it("requires an incoming transfer with the exact amount and transaction ID", () => {
    expect(matchesBinanceTransfer({ ...trade, amount: "-1.234567" }, intent, "tx-123")).toBe(false);
    expect(matchesBinanceTransfer({ ...trade, amount: "1.23" }, intent, "tx-123")).toBe(false);
    expect(matchesBinanceTransfer(trade, intent, "different")).toBe(false);
    expect(matchesBinanceTransfer({ ...trade, currency: "BTC" }, intent, "tx-123")).toBe(false);
  });
  it("rejects transfers outside the payment window", () => {
    expect(matchesBinanceTransfer({ ...trade, transactionTime: Date.parse("2026-12-13T12:59:00Z") }, intent, "tx-123")).toBe(false);
    expect(matchesBinanceTransfer({ ...trade, transactionTime: Date.parse("2026-12-13T13:31:00Z") }, intent, "tx-123")).toBe(false);
  });
});