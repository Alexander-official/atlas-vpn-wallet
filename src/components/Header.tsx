import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Moon, ShieldCheck, Sun, UserRound } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LANG_FLAGS, LANGS, useT } from "@/lib/i18n";
import { useIsAdmin, useSession } from "@/lib/auth";
import { CountrySwitcher } from "@/lib/region";
import { BrandMark } from "@/components/BrandMark";

export function Header() {
  const { t, lang, setLang } = useT();
  const { session } = useSession();
  const { data: isAdmin } = useIsAdmin(session?.user.id);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const logout = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };
  const link = "rounded-xl px-2 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:px-3 sm:text-sm";
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-2 px-3 py-3 sm:gap-x-4 sm:px-4 sm:py-3.5">
        <Link to="/" className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight sm:text-xl">
          <BrandMark className="h-9 w-9 rounded-xl border border-border/60" />
          <span>shop<span className="text-primary">zara</span></span>
        </Link>
        <nav className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
          {session && !isAdmin && <Link to="/dashboard" className={link}>{t("dashboard")}</Link>}
          {session && !isAdmin && <Link to="/support" className={link}>{t("support")}</Link>}
          {isAdmin && (
            <Link to="/admin" aria-label="Panel" className="rounded-xl border border-border bg-secondary/50 p-2 text-muted-foreground transition-colors hover:text-foreground sm:p-2.5">
              <ShieldCheck className="h-4 w-4" />
            </Link>
          )}
        </nav>
        <CountrySwitcher />
        <div className="flex items-center gap-0.5 rounded-xl border border-border bg-secondary/50 p-0.5 font-mono text-[10px] sm:p-1 sm:text-[11px]">
          {LANGS.map((l) => (
            <button key={l} onClick={() => setLang(l)} className={`rounded-lg px-1.5 py-1.5 uppercase transition-colors sm:px-2 ${l === lang ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              <span className="mr-1" aria-hidden>{LANG_FLAGS[l]}</span>{l}
            </button>
          ))}
        </div>
        <button aria-label="Theme" onClick={() => {
          const dark = document.documentElement.classList.toggle("dark");
          localStorage.setItem("theme", dark ? "dark" : "light");
        }} className="rounded-xl border border-border bg-secondary/50 p-2 text-muted-foreground transition-colors hover:text-foreground sm:p-2.5">
          <Sun className="hidden h-4 w-4 dark:block" /><Moon className="h-4 w-4 dark:hidden" />
        </button>
        {session ? (
          <button onClick={logout} aria-label={t("logout")} className={link}><LogOut className="h-4 w-4 sm:hidden" /><span className="hidden sm:inline">{t("logout")}</span></button>
        ) : (
          <Link to="/auth" aria-label={t("login")} className="primary-button rounded-xl p-2.5 text-sm font-semibold sm:px-4 sm:py-2.5"><UserRound className="h-4 w-4 sm:hidden" /><span className="hidden sm:inline">{t("login")}</span></Link>
        )}
      </div>
    </header>
  );
}
