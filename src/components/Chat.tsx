import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImagePlus, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useT } from "@/lib/i18n";
import { isOnline } from "@/lib/auth";
import { useServerFn } from "@tanstack/react-start";
import { notifyEvent } from "@/lib/notify.functions";
import { cn } from "@/lib/utils";

function ChatImage({ path }: { path: string }) {
  const { data } = useQuery({
    queryKey: ["img", path],
    staleTime: 50 * 60 * 1000,
    queryFn: async () => (await supabase.storage.from("chat-images").createSignedUrl(path, 3600)).data?.signedUrl ?? null,
  });
  if (!data) return <div className="h-40 w-56 animate-pulse rounded-lg bg-muted" />;
  return (
    <a href={data} target="_blank" rel="noreferrer">
      <img src={data} alt="" loading="lazy" className="max-h-64 max-w-full rounded-lg" />
    </a>
  );
}

export function PresenceLabel({ lastSeen, name }: { lastSeen: string | null | undefined; name: string }) {
  const { t } = useT();
  const on = isOnline(lastSeen);
  return (
    <div className="flex items-center gap-2">
      <span className={`h-2.5 w-2.5 rounded-full ${on ? "bg-primary" : "bg-muted-foreground/40"}`} />
      <div className="min-w-0">
        <div className="truncate font-semibold">{name}</div>
        <div className="truncate font-mono text-xs text-muted-foreground">
          {on ? t("online") : lastSeen ? `${t("lastSeen")} ${new Date(lastSeen).toLocaleString()}` : "—"}
        </div>
      </div>
    </div>
  );
}

/** Phones: the conversation covers the whole screen like a messenger; from md up it is a normal card. */
export const PHONE_FULLSCREEN_CHAT =
  "fixed inset-0 z-[60] h-dvh rounded-none border-0 max-md:[background:var(--background)]! md:static md:z-auto md:h-[70vh] md:rounded-[28px] md:border";

/** A customer has two separate conversations with the admin: general support and top-up payments (receipts). */
export const CHAT_CHANNELS = ["support", "topup"] as const;
export type ChatChannel = (typeof CHAT_CHANNELS)[number];
export const chatChannel = (value: unknown): ChatChannel => CHAT_CHANNELS.find((c) => c === value) ?? "support";

export function Chat({
  threadUserId,
  channel = "support",
  meId,
  header,
  footer,
  className,
}: {
  threadUserId: string;
  channel?: ChatChannel;
  meId: string;
  header: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  const { t } = useT();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const { data: msgs } = useQuery({
    queryKey: ["messages", threadUserId, channel],
    refetchInterval: 3000,
    queryFn: async () => {
      const { data, error } = await supabase.from("messages").select("*").eq("user_id", threadUserId).eq("channel", channel).order("created_at").limit(500);
      if (error) throw error;
      return data;
    },
  });
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [msgs?.length]);

  const notify = useServerFn(notifyEvent);
  const send = useMutation({
    mutationFn: async ({ body, file }: { body?: string; file?: File }) => {
      let image_path: string | null = null;
      if (file) {
        image_path = `${threadUserId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.]/g, "")}`;
        const { error } = await supabase.storage.from("chat-images").upload(image_path, file);
        if (error) throw error;
      }
      const { data: row, error } = await supabase.from("messages").insert({ user_id: threadUserId, sender_id: meId, channel, body: body || null, image_path }).select("id").single();
      if (error) throw error;
      if (threadUserId === meId) notify({ data: { kind: "message", id: row.id } }).catch(() => {});
    },
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["messages", threadUserId] });
      qc.invalidateQueries({ queryKey: ["threads"] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div
      className={cn(
        "glass-card flex flex-col overflow-hidden",
        className ?? "h-[68dvh] min-h-[400px] rounded-[24px] sm:h-[70vh] sm:rounded-[28px]",
      )}
    >
      <div className="shrink-0 border-b border-border px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-4">{header}</div>
      {footer}
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-3 sm:p-4">
        {(msgs ?? []).map((m) => {
          const mine = threadUserId === meId ? m.sender_id === meId : m.sender_id !== threadUserId;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[86%] space-y-1 rounded-2xl px-3.5 py-2.5 text-[15px] leading-6 sm:max-w-[80%] sm:text-base ${mine ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>
                {m.image_path && <ChatImage path={m.image_path} />}
                {m.body && <div className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{m.body}</div>}
                <div className="text-right font-mono text-[10px] opacity-60">{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) send.mutate({ body: text.trim() });
        }}
        className="flex shrink-0 items-center gap-2 border-t border-border bg-card/70 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl"
      >
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) send.mutate({ file: f });
          e.target.value = "";
        }} />
        <button type="button" aria-label="Photo" onClick={() => fileRef.current?.click()} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"><ImagePlus className="h-5 w-5" /></button>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t("typeMessage")} enterKeyHint="send" className="min-h-11 min-w-0 flex-1 rounded-full border border-input bg-background px-4 py-2 text-base outline-hidden focus:border-primary sm:text-sm" />
        <button type="submit" disabled={send.isPending} aria-label={t("send")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-50"><Send className="h-4 w-4" /></button>
      </form>
    </div>
  );
}
