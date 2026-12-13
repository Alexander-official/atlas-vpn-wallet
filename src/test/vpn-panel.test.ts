import { afterEach, describe, expect, it, vi } from "vitest";
import { provisionVpn } from "@/lib/vpn.server";
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
function setup() {
 vi.stubEnv("PANEL_RU_URL", "https://panel.test"); vi.stubEnv("PANEL_RU_USERNAME", "test"); vi.stubEnv("PANEL_RU_PASSWORD", "test");
 const mock = vi.fn(); vi.stubGlobal("fetch", mock); return mock;
}
const opts = { panel: "RU" as const, panelUsername: "web_test", days: 30, trafficGbTotal: 80, note: "test" };
describe("VPN panel safeguards", () => {
 it("never creates a user after an unsuccessful lookup other than not found", async () => {
  const fetch = setup().mockResolvedValueOnce(json({ access_token: "test" })).mockResolvedValueOnce(json({}, 500));
  await expect(provisionVpn(opts)).rejects.toThrow("lookup"); expect(fetch).toHaveBeenCalledTimes(2);
 });
 it("requires usable inbounds instead of creating an empty VPN", async () => {
  const fetch = setup().mockResolvedValueOnce(json({ access_token: "test" })).mockResolvedValueOnce(json({}, 404)).mockResolvedValueOnce(json({ vless: [] }));
  await expect(provisionVpn(opts)).rejects.toThrow("inbounds"); expect(fetch).toHaveBeenCalledTimes(3);
 });
 it.each([{ days: 30, gb: 80 }, { days: 90, gb: 240 }, { days: 180, gb: 480 }])("creates a $days-day subscription with $gb GB total and no monthly reset", async ({ days, gb }) => {
  const fetch = setup().mockResolvedValueOnce(json({ access_token: "test" })).mockResolvedValueOnce(json({}, 404)).mockResolvedValueOnce(json({ vless: [{ tag: "vless" }] })).mockResolvedValueOnce(json({ subscription_url: "/sub/test" }));
  expect(await provisionVpn({ ...opts, days, trafficGbTotal: gb })).toBe("https://panel.test/sub/test");
  const request = JSON.parse(fetch.mock.calls[3]?.[1].body);
  expect(request.data_limit).toBe(gb * 1024 ** 3); expect(request.data_limit_reset_strategy).toBe("no_reset"); expect(request.inbounds).toEqual({ vless: ["vless"] });
 });
 it.each([80, 240, 480])("applies %i GB total without a monthly reset when extending an existing user", async (gb) => {
  const fetch = setup().mockResolvedValueOnce(json({ access_token: "test" })).mockResolvedValueOnce(json({ expire: 0 })).mockResolvedValueOnce(json({ vless: [{ tag: "a" }, { tag: "b" }] })).mockResolvedValueOnce(json({ subscription_url: "/sub/test" })).mockResolvedValueOnce(json({}));
  await provisionVpn({ ...opts, trafficGbTotal: gb });
  const request = JSON.parse(fetch.mock.calls[3]?.[1].body);
  expect(request.data_limit).toBe(gb * 1024 ** 3);
  expect(request.data_limit_reset_strategy).toBe("no_reset");
  expect(request.inbounds).toEqual({ vless: ["a", "b"] });
 });
 it("rejects missing subscription links", async () => {
  setup().mockResolvedValueOnce(json({ access_token: "test" })).mockResolvedValueOnce(json({}, 404)).mockResolvedValueOnce(json({ vless: [{ tag: "v" }] })).mockResolvedValueOnce(json({}));
  await expect(provisionVpn(opts)).rejects.toThrow("subscription");
 });
 it("does not report success when traffic reset fails", async () => {
  setup().mockResolvedValueOnce(json({ access_token: "test" })).mockResolvedValueOnce(json({ expire: 0 })).mockResolvedValueOnce(json({ vless: [{ tag: "a" }, { tag: "b" }] })).mockResolvedValueOnce(json({ subscription_url: "/sub/test" })).mockResolvedValueOnce(json({}, 500));
  await expect(provisionVpn(opts)).rejects.toThrow("reset");
 });
});
