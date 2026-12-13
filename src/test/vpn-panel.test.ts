import { afterEach, describe, expect, it, vi } from "vitest";
import { provisionVpn } from "@/lib/vpn.server";
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
function setup() {
 vi.stubEnv("PANEL_RU_URL", "https://panel.test"); vi.stubEnv("PANEL_RU_USERNAME", "test"); vi.stubEnv("PANEL_RU_PASSWORD", "test");
 const mock = vi.fn(); vi.stubGlobal("fetch", mock); return mock;
}
const opts = { panel: "RU" as const, panelUsername: "web_test", days: 30, trafficGbMonth: 80, note: "test" };
describe("VPN panel safeguards", () => {
 it("never creates a user after an unsuccessful lookup other than not found", async () => {
  const fetch = setup().mockResolvedValueOnce(json({ access_token: "test" })).mockResolvedValueOnce(json({}, 500));
  await expect(provisionVpn(opts)).rejects.toThrow("lookup"); expect(fetch).toHaveBeenCalledTimes(2);
 });
 it("requires usable inbounds instead of creating an empty VPN", async () => {
  const fetch = setup().mockResolvedValueOnce(json({ access_token: "test" })).mockResolvedValueOnce(json({}, 404)).mockResolvedValueOnce(json({ vless: [] }));
  await expect(provisionVpn(opts)).rejects.toThrow("inbounds"); expect(fetch).toHaveBeenCalledTimes(3);
 });
 it("uses the configured traffic and returns an absolute subscription link", async () => {
  const fetch = setup().mockResolvedValueOnce(json({ access_token: "test" })).mockResolvedValueOnce(json({}, 404)).mockResolvedValueOnce(json({ vless: [{ tag: "vless" }] })).mockResolvedValueOnce(json({ subscription_url: "/sub/test" }));
  expect(await provisionVpn(opts)).toBe("https://panel.test/sub/test");
  const request = JSON.parse(fetch.mock.calls[3]?.[1].body);
  expect(request.data_limit).toBe(80 * 1024 ** 3); expect(request.data_limit_reset_strategy).toBe("month");
 });
 it("rejects missing subscription links", async () => {
  setup().mockResolvedValueOnce(json({ access_token: "test" })).mockResolvedValueOnce(json({}, 404)).mockResolvedValueOnce(json({ vless: [{}] })).mockResolvedValueOnce(json({}));
  await expect(provisionVpn(opts)).rejects.toThrow("subscription");
 });
 it("does not report success when traffic reset fails", async () => {
  setup().mockResolvedValueOnce(json({ access_token: "test" })).mockResolvedValueOnce(json({ expire: 0 })).mockResolvedValueOnce(json({ subscription_url: "/sub/test" })).mockResolvedValueOnce(json({}, 500));
  await expect(provisionVpn(opts)).rejects.toThrow("reset");
 });
});
