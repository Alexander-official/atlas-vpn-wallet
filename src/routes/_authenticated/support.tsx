import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Chat, PresenceLabel } from "@/components/Chat";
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
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">ShopZara / DM</div>
      <h1 className="mb-6 font-display text-4xl font-bold tracking-tight">{t("support")}</h1>
      <Chat threadUserId={userId} meId={userId} header={
        <div className="flex items-center justify-between gap-2">
          <PresenceLabel lastSeen={lastSeen} name="ShopZara · Support" />
          <a href="https://t.me/arslan_online" target="_blank" rel="noreferrer" className="font-mono text-xs text-primary">@arslan_online</a>
        </div>
      } />
      <ContactLinks className="mt-5" />
    </main>
  );
}
