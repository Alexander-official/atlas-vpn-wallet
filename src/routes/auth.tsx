import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useT } from "@/lib/i18n";
import { toEmail, USERNAME_RE } from "@/lib/auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Log in — ArslanVPN" },
      { name: "description", content: "Log in or create your ArslanVPN account." },
      { property: "og:title", content: "Log in — ArslanVPN" },
      { property: "og:description", content: "Log in or create your ArslanVPN account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { t } = useT();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [tg, setTg] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = username.trim().toLowerCase();
    if (!USERNAME_RE.test(u)) {
      toast.error(t("badUsername"));
      return;
    }
    setBusy(true);
    try {
      if (mode === "register") {
        const { error } = await supabase.auth.signUp({
          email: toEmail(u),
          password,
          options: { data: { username: u, tg_username: tg.trim().replace(/^@/, "") } },
        });
        if (error) throw new Error(error.message.toLowerCase().includes("already") ? t("taken") : error.message);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: toEmail(u), password });
        if (error) throw new Error(t("badLogin"));
      }
      navigate({ to: "/dashboard" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full rounded-xl border border-input bg-card px-4 py-3 outline-hidden focus:border-primary";
  return (
    <main className="mx-auto flex min-h-[80vh] max-w-sm flex-col justify-center px-4">
      <h1 className="font-display text-3xl font-bold">{mode === "login" ? t("login") : t("register")}</h1>
      <form onSubmit={submit} className="mt-8 space-y-3">
        <input aria-label={t("username")} placeholder={t("username")} className={input} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
        <input aria-label={t("password")} placeholder={t("password")} type="password" minLength={6} required className={input} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} />
        {mode === "register" && (
          <input aria-label={t("tgOptional")} placeholder={`@ ${t("tgOptional")}`} className={input} value={tg} onChange={(e) => setTg(e.target.value)} />
        )}
        <button disabled={busy} className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-50">
          {mode === "login" ? t("login") : t("register")}
        </button>
      </form>
      <button onClick={() => setMode(mode === "login" ? "register" : "login")} className="mt-6 text-sm text-muted-foreground">
        {mode === "login" ? t("noAccount") : t("haveAccount")} <span className="text-primary">{mode === "login" ? t("register") : t("login")}</span>
      </button>
    </main>
  );
}
