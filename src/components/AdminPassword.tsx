import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { changeOwnPassword } from "@/lib/password-change";

export function AdminPassword() {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const mutation = useMutation({
    mutationFn: () => changeOwnPassword(supabase.auth, current, password, repeat),
    onSuccess: () => { setCurrent(""); setPassword(""); setRepeat(""); },
  });
  const input = "mt-2 w-full min-w-0 rounded-xl border border-input bg-background px-3 py-2.5 text-sm focus:border-primary outline-hidden";
  return <section className="mt-6 border-t border-border pt-6">
    <h3 className="font-display text-xl font-bold">Yönetici parolası</h3>
    <p className="mt-2 text-sm leading-6 text-muted-foreground">Yalnız kendi giriş parolanızı değiştirir. Önce mevcut parolanız doğrulanır; yeni parola en az 8 karakter olmalı.</p>
    <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }}>
      <fieldset disabled={mutation.isPending} className="space-y-4">
        <label className="block text-sm">Mevcut parola<input className={input} type="password" autoComplete="current-password" required value={current} onChange={(e) => { setCurrent(e.target.value); mutation.reset(); }} /></label>
        <label className="block text-sm">Yeni parola<input className={input} type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => { setPassword(e.target.value); mutation.reset(); }} /></label>
        <label className="block text-sm">Yeni parola tekrar<input className={input} type="password" autoComplete="new-password" required minLength={8} value={repeat} onChange={(e) => { setRepeat(e.target.value); mutation.reset(); }} /></label>
        <button className="primary-button rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50" disabled={mutation.isPending}>{mutation.isPending ? "Değiştiriliyor…" : "Parolayı değiştir"}</button>
      </fieldset>
      {mutation.isError && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
      {mutation.isSuccess && <p role="status" className="text-sm text-primary">Parolanız değiştirildi. Bir sonraki girişte yeni parolanızı kullanın.</p>}
    </form>
  </section>;
}
