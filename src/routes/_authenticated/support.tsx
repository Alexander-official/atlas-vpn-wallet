import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";
import { Chat, PresenceLabel, PHONE_FULLSCREEN_CHAT, CHAT_CHANNELS, chatChannel } from "@/components/Chat";
import { useT } from "@/lib/i18n";
import { ContactLinks } from "@/components/ContactLinks";

export const Route = createFileRoute("/_authenticated/support")({
  validateSearch: z.object({ chat: z.string().optional() }),
  beforeLoad: ({ context }) => { if (context.isAdmin) throw redirect({ to: "/admin" }); },
  head: () => ({ meta: [{ title: "Support — ShopZara" }, { name: "description", content: "Chat with ShopZara support." }, { property: "og:title", content: "Support — ShopZara" }, { property: "og:description", content: "Chat with ShopZara support." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: SupportPage,
});

function SupportPage() {
  const { userId } = Route.useRouteContext();
  const { t } = useT();
  const channel = chatChannel(Route.useSearch().chat);
  const { data: lastSeen } = useQuery({
    queryKey: ["supportSeen"],
    refetchInterval: 20000,
    queryFn: async () => (await supabase.rpc("support_last_seen")).data ?? null,
  });
  return (
    <main className="mx-auto max-w-3xl px-3 py-4 sm:px-4 sm:py-10">
      <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">ShopZara / DM</div>
      <h1 className="mb-4 font-display text-3xl font-bold tracking-tight sm:mb-6 sm:text-4xl">{t("support")}</h1>
      <Chat key={channel} threadUserId={userId} channel={channel} meId={userId} className={PHONE_FULLSCREEN_CHAT} header={
        <div><div className="flex items-center gap-2.5">
          <Link
            to="/dashboard"
            aria-label={t("backToDashboard")}
            title={t("backToDashboard")}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border bg-secondary/60 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <PresenceLabel lastSeen={lastSeen} name={`ShopZara · ${t(channel === "topup" ? "topupChat" : "support")}`} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-full border border-border bg-secondary/50 p-1" role="group" aria-label={t("chatButton")}>
          {CHAT_CHANNELS.map((c) => (
            <Link key={c} to="/support" search={c === "topup" ? { chat: "topup" } : {}} replace aria-current={c === channel ? "page" : undefined} className={`min-h-10 truncate rounded-full px-3 text-center text-sm font-semibold leading-10 transition-colors ${c === channel ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{t(c === "topup" ? "topupChat" : "support")}</Link>
          ))}
        </div>
        {channel === "topup" && <p className="mt-2 text-xs leading-5 text-muted-foreground">{t("topupChatHint")}</p>}</div>
      } />
      <ContactLinks className="mt-5" />
    </main>
  );
}
