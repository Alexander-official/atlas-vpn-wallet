import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Chat, PresenceLabel, PHONE_FULLSCREEN_CHAT } from "@/components/Chat";
import { useT } from "@/lib/i18n";
import { ContactLinks } from "@/components/ContactLinks";

export const Route = createFileRoute("/_authenticated/support")({
  beforeLoad: ({ context }) => { if (context.isAdmin) throw redirect({ to: "/admin" }); },
  head: () => ({ meta: [{ title: "Support — ShopZara" }, { name: "description", content: "Chat with ShopZara support." }, { property: "og:title", content: "Support — ShopZara" }, { property: "og:description", content: "Chat with ShopZara support." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: SupportPage,
});

function SupportPage() {
  const { userId } = Route.useRouteContext();
  const { t } = useT();
  const { data: lastSeen } = useQuery({
    queryKey: ["supportSeen"],
    refetchInterval: 20000,
    queryFn: async () => (await supabase.rpc("support_last_seen")).data ?? null,
  });
  return (
    <main className="mx-auto max-w-3xl px-3 py-4 sm:px-4 sm:py-10">
      <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">ShopZara / DM</div>
      <h1 className="mb-4 font-display text-3xl font-bold tracking-tight sm:mb-6 sm:text-4xl">{t("support")}</h1>
      <Chat threadUserId={userId} meId={userId} className={PHONE_FULLSCREEN_CHAT} header={
        <div className="flex items-center gap-2.5">
          <Link
            to="/dashboard"
            aria-label={t("backToDashboard")}
            title={t("backToDashboard")}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border bg-secondary/60 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <PresenceLabel lastSeen={lastSeen} name="ShopZara · Support" />
        </div>
      } />
      <ContactLinks className="mt-5" />
    </main>
  );
}
