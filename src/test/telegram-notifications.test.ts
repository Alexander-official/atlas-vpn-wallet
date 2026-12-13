import { afterEach, describe, expect, it, vi } from "vitest";
import { notifyAdmin } from "@/lib/telegram.server";
afterEach(() => vi.unstubAllGlobals());
describe("Telegram notification recipients", () => {
 it("delivers once to each configured administrator", async () => {
  const fetch = vi.fn().mockImplementation(async () => new Response(JSON.stringify({ ok: true }), {status:200}));
  vi.stubGlobal("fetch", fetch);
  expect(await notifyAdmin("test", {token:"test", chatId:"7230388099", additionalAdminIds:"9274558294", notificationIds:"9274558294"})).toEqual({ok:true});
  expect(fetch.mock.calls.map((call) => JSON.parse(call[1].body).chat_id)).toEqual(["7230388099", "9274558294"]);
 });
 it("still delivers to the other admin when one recipient fails", async () => {
  const fetch=vi.fn().mockResolvedValueOnce(new Response("chat not found",{status:400})).mockResolvedValueOnce(new Response(JSON.stringify({ok:true}),{status:200}));
  vi.stubGlobal("fetch",fetch);
  expect((await notifyAdmin("test", {token:"test",chatId:"7230388099",additionalAdminIds:"9274558294"})).ok).toBe(false);
  expect(fetch).toHaveBeenCalledTimes(2);
 });
});
