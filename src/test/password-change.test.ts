import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { changeOwnPassword, validatePasswordChange } from "@/lib/password-change";
function mockAuth(wrong = false) {
  return { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "admin", email: "admin@users.arslanvpn.app" } }, error: null }), signInWithPassword: vi.fn().mockResolvedValue({ data: { user: wrong ? null : { id: "admin" } }, error: wrong ? new Error("Invalid") : null }), updateUser: vi.fn().mockResolvedValue({ error: null }) };
}
describe("own password change", () => {
  it("requires current password, eight characters, matching and different new passwords", () => {
    expect(validatePasswordChange("", "newpass123", "newpass123")).not.toBeNull();
    expect(validatePasswordChange("current123", "short", "short")).not.toBeNull();
    expect(validatePasswordChange("current123", "newpass123", "different")).not.toBeNull();
    expect(validatePasswordChange("current123", "current123", "current123")).not.toBeNull();
    expect(validatePasswordChange("current123", "newpass123", "newpass123")).toBeNull();
  });
  it("never updates when current password verification fails", async () => {
    const auth = mockAuth(true);
    await expect(changeOwnPassword(auth as unknown as SupabaseClient["auth"], "current123", "newpass123", "newpass123")).rejects.toThrow("Mevcut parola");
    expect(auth.updateUser).not.toHaveBeenCalled();
  });
  it("updates only the signed-in account after verifying its current password", async () => {
    const auth = mockAuth();
    await changeOwnPassword(auth as unknown as SupabaseClient["auth"], "current123", "newpass123", "newpass123");
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "admin@users.arslanvpn.app", password: "current123" });
    expect(auth.updateUser).toHaveBeenCalledWith({ password: "newpass123" });
  });
});
