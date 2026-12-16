import type { SupabaseClient } from "@supabase/supabase-js";

export const WRONG_CURRENT_PASSWORD = "Mevcut parola yanlış veya doğrulama başarısız. Tekrar deneyin.";

export function validatePasswordChange(current: string, password: string, repeat: string): string | null {
  if (!current) return "Mevcut parolanızı girin.";
  if (password.length < 8) return "Yeni parola en az 8 karakter olmalı.";
  if (password !== repeat) return "Yeni parolalar eşleşmiyor.";
  if (password === current) return "Yeni parola mevcut paroladan farklı olmalı.";
  return null;
}

export async function changeOwnPassword(auth: SupabaseClient["auth"], current: string, password: string, repeat: string) {
  const invalid = validatePasswordChange(current, password, repeat);
  if (invalid) throw new Error(invalid);
  const { data: identity, error: identityError } = await auth.getUser();
  if (identityError || !identity.user?.email) throw new Error("Oturumunuz doğrulanamadı. Yeniden giriş yapın.");
  const { data, error } = await auth.signInWithPassword({ email: identity.user.email, password: current });
  if (error || data.user?.id !== identity.user.id) throw new Error(WRONG_CURRENT_PASSWORD);
  const { error: updateError } = await auth.updateUser({ password });
  if (updateError) throw new Error("Parola değiştirilemedi. En az 8 karakterli, güçlü ve daha önce kullanmadığınız bir parola deneyin.");
}
