import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LANGS, useT } from "@/lib/i18n";
import { useIsAdmin, useSession } from "@/lib/auth";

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
  const link = "text-sm text-muted-foreground hover:text-foreground transition-colors";
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link to="/" className="font-display text-lg font-bold tracking-tight">
          arslan<span className="text-primary">/</span>vpn
        </Link>
        <nav className="flex flex-1 flex-wrap items-center gap-4">
          {session && <Link to="/dashboard" className={link}>{t("dashboard")}</Link>}
          {session && <Link to="/support" className={link}>{t("support")}</Link>}
          {isAdmin && <Link to="/admin" className={link}>{t("admin")}</Link>}
        </nav>
        <div className="flex items-center gap-1 rounded-full border border-border p-0.5 font-mono text-xs">
          {LANGS.map((l) => (
            <button key={l} onClick={() => setLang(l)} className={`rounded-full px-2 py-1 uppercase ${l === lang ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
              {l}
            </button>
          ))}
        </div>
        {session ? (
          <button onClick={logout} className={link}>{t("logout")}</button>
        ) : (
          <Link to="/auth" className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground">{t("login")}</Link>
        )}
      </div>
    </header>
  );
}
