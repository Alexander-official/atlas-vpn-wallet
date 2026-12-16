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
  const link = "rounded-xl px-2.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:px-3 sm:text-sm";
  const brand = (
    <Link to="/" className="flex shrink-0 items-center gap-2.5 font-display text-lg font-bold tracking-tight sm:text-xl">
      <BrandMark className="h-9 w-9 rounded-xl border border-border/60" />
      <span>shop<span className="text-primary">zara</span></span>
    </Link>
  );
  const mobileNavigation = (
    <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto" aria-label={t("exchange")}>
      {!isAdmin && <Link to="/exchange" className={link}>{t("exchangeShort")}</Link>}
      {session && !isAdmin && <Link to="/history" className={link}>{t("history")}</Link>}
      {isAdmin && (
        <Link to="/admin" aria-label="Panel" className="rounded-xl border border-border bg-secondary/50 p-2 text-muted-foreground transition-colors hover:text-foreground">
          <ShieldCheck className="h-4 w-4" />
        </Link>
      )}
    </nav>
  );
  const navigation = (
    <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto" aria-label={t("dashboard")}>
      {session && !isAdmin && <Link to="/dashboard" className={link}>{t("dashboard")}</Link>}
      {session && !isAdmin && <Link to="/profile" className={link}>{t("profile")}</Link>}
      {session && !isAdmin && <Link to="/support" className={link}>{t("support")}</Link>}
      {session && !isAdmin && <Link to="/history" className={link}>{t("history")}</Link>}
      {!isAdmin && <Link to="/" hash="shop" className={link}>{t("shop")}</Link>}
      {!isAdmin && <Link to="/exchange" className={link}>{t("exchange")}</Link>}
      {isAdmin && (
        <Link to="/admin" aria-label="Panel" className="rounded-xl border border-border bg-secondary/50 p-2 text-muted-foreground transition-colors hover:text-foreground sm:p-2.5">
          <ShieldCheck className="h-4 w-4" />
        </Link>
      )}
    </nav>
  );
  const languages = (
    <div className="flex shrink-0 items-center gap-0.5 rounded-xl border border-border bg-secondary/50 p-0.5 font-mono text-[10px] sm:p-1 sm:text-[11px]">
      {LANGS.map((l) => (
        <button key={l} type="button" aria-pressed={l === lang} onClick={() => setLang(l)} className={`min-h-9 rounded-lg px-1.5 uppercase transition-colors sm:min-h-8 sm:px-2 ${l === lang ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
          <span className="mr-1 hidden sm:inline" aria-hidden>{LANG_FLAGS[l]}</span>{l}
        </button>
      ))}
    </div>
  );
  const themeButton = (
    <button type="button" aria-label="Theme" onClick={() => {
      const dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("theme", dark ? "dark" : "light");
    }} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border bg-secondary/50 text-muted-foreground transition-colors hover:text-foreground">
      <Sun className="hidden h-4 w-4 dark:block" /><Moon className="h-4 w-4 dark:hidden" />
    </button>
  );
  const sessionButton = session ? (
    <button type="button" onClick={logout} aria-label={t("logout")} title={t("logout")} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:flex sm:w-auto sm:gap-2 sm:px-3">
      <LogOut className="h-4 w-4" /><span className="hidden text-sm font-medium sm:inline">{t("logout")}</span>
    </button>
  ) : (
    <Link to="/auth" aria-label={t("login")} className="primary-button grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-semibold sm:flex sm:w-auto sm:gap-2 sm:px-4">
      <UserRound className="h-4 w-4" /><span className="hidden sm:inline">{t("login")}</span>
    </Link>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur-xl">
      <div className="mx-auto hidden max-w-6xl items-center gap-3 px-4 py-3.5 sm:flex">
        {brand}
        {navigation}
        <CountrySwitcher />
        {languages}
        {themeButton}
        {sessionButton}
      </div>
      <div className="px-3 py-2.5 sm:hidden">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">{brand}</div>
          <CountrySwitcher />
          {themeButton}
          {sessionButton}
        </div>
        <div className="mt-2 flex items-center gap-2 border-t border-border/60 pt-2">
          {mobileNavigation}
          {languages}
        </div>
      </div>
    </header>
  );
}
