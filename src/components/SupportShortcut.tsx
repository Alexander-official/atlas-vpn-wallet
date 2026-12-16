import { Link, useRouterState } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { useIsAdmin, useSession } from "@/lib/auth";
import { useT } from "@/lib/i18n";

export function SupportShortcut() {
  const { t } = useT();
  const { session, ready } = useSession();
  const { data: isAdmin } = useIsAdmin(session?.user.id);
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  if (!ready || !session || isAdmin !== false || pathname === "/support") return null;

  return (
    <Link
      to="/support"
      aria-label={t("writeAdmin")}
      title={t("writeAdmin")}
      className="glass-float fixed bottom-[max(0.875rem,env(safe-area-inset-bottom))] right-3.5 z-40 hidden md:inline-flex min-h-11 max-w-[calc(100vw-9rem)] items-center gap-2 rounded-full px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:text-primary xl:bottom-5 xl:right-5 xl:max-w-[calc(100vw-1.75rem)] xl:text-sm"
    >
      <MessageCircle className="h-4 w-4 shrink-0 text-primary" aria-hidden />
      <span className="truncate">{t("chatButton")}</span>
    </Link>
  );
}
