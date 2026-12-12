import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useT } from "@/lib/i18n";
import { toEmail, USERNAME_RE } from "@/lib/auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Log in — ShopZara" },
      { name: "description", content: "Log in or create your ShopZara account." },
      { property: "og:title", content: "Log in — ShopZara" },
      { property: "og:description", content: "Log in or create your ShopZara account." },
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

  const input = "w-full rounded-2xl border border-input bg-background/60 px-4 py-3.5 outline-hidden transition-colors placeholder:text-muted-foreground/70 focus:border-primary/60 focus:bg-background";
  return (
    <main className="auth-backdrop relative mx-auto flex min-h-[82vh] items-center justify-center overflow-hidden px-4 py-12">
      <div className="glass-card rise relative w-full max-w-md rounded-[30px] p-6 sm:p-8">
        <span className="primary-button grid h-12 w-12 place-items-center rounded-2xl"><ShieldCheck className="h-6 w-6" /></span>
        <div className="mt-6 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">ShopZara / VPN</div>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">{mode === "login" ? t("login") : t("register")}</h1>
        <form onSubmit={submit} className="mt-7 space-y-3">
          <input aria-label={t("username")} placeholder={t("username")} className={input} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
          <input aria-label={t("password")} placeholder={t("password")} type="password" minLength={6} required className={input} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} />
          {mode === "register" && (
            <input aria-label={t("tgOptional")} placeholder={`@ ${t("tgOptional")}`} className={input} value={tg} onChange={(e) => setTg(e.target.value)} />
          )}
          <button disabled={busy} className="primary-button w-full rounded-2xl py-3.5 font-semibold disabled:opacity-50">
            {mode === "login" ? t("login") : t("register")}
          </button>
        </form>
        <button onClick={() => setMode(mode === "login" ? "register" : "login")} className="mt-6 text-sm text-muted-foreground">
          {mode === "login" ? t("noAccount") : t("haveAccount")} <span className="font-medium text-primary">{mode === "login" ? t("register") : t("login")}</span>
        </button>
      </div>
    </main>
  );
}
