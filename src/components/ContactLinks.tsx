import { MessageCircle, Send, Video } from "lucide-react";

const link = "inline-flex items-center gap-2 rounded-xl border border-border bg-secondary/35 px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary";

export function ContactLinks({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center justify-center gap-2 ${className}`}>
      <a className={link} href="https://t.me/shopzara0" target="_blank" rel="noreferrer" aria-label="Telegram @shopzara0">
        <Send className="h-4 w-4" /> Telegram <span className="font-mono">@shopzara0</span>
      </a>
      <a className={link} href="https://wa.me/79600815131" target="_blank" rel="noreferrer" aria-label="WhatsApp +79600815131">
        <MessageCircle className="h-4 w-4" /> WhatsApp <span className="font-mono">+79600815131</span>
      </a>
      <a className={link} href="tel:+79600815131" aria-label="IMO +79600815131">
        <Video className="h-4 w-4" /> IMO <span className="font-mono">+79600815131</span>
      </a>
    </div>
  );
}
