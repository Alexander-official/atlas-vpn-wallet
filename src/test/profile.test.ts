import { describe, expect, it } from "vitest";
import { cleanTelegram } from "@/lib/profile";

describe("profile telegram name", () => {
  it("stores the bare name, clears on empty and rejects invalid names", () => {
    expect(cleanTelegram(" @shopzara0 ")).toBe("shopzara0");
    expect(cleanTelegram("https://t.me/arslan_online")).toBe("arslan_online");
    expect(cleanTelegram("  ")).toBeNull();
    expect(cleanTelegram("abc")).toBeUndefined();
    expect(cleanTelegram("bad name!")).toBeUndefined();
  });
});
