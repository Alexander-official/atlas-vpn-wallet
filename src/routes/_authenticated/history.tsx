import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronLeft, ChevronRight, History } from "lucide-react";
import { z } from "zod";
import { HISTORY_TYPES, historyOptions, historyPage, historyType } from "@/lib/history";
import { useT, type Key } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/history")({
  validateSearch: z.object({ type: z.string().optional(), page: z.number().optional() }),
  loaderDeps: ({ search }) => ({ type: historyType(search.type), page: historyPage(search.page) }),
  beforeLoad: ({ context }) => { if (context.isAdmin) throw redirect({ to: "/admin" }); },
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(historyOptions(context.userId, deps.type, deps.page)),
  head: () => ({ meta: [{ title: "Transaction history — ShopZara" }, { name: "description", content: "Your orders, VPN purchases, top-ups and exchange requests." }, { property: "og:title", content: "Transaction history — ShopZara" }, { property: "og:description", content: "Your orders, VPN purchases, top-ups and exchange requests." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: HistoryPage,
  errorComponent: () => { const { t } = useT(); const router = useRouter(); return <div role="alert" className="mx-auto max-w-3xl px-4 py-12"><p>{t("historyError")}</p><button type="button" className="mt-4 min-h-11 text-primary" onClick={() => router.invalidate()}>{t("productMenuRetry")}</button></div>; },
  notFoundComponent: () => <Link to="/dashboard">ShopZara</Link>,
});

function HistoryPage() {
  const { t, lang } = useT();
  const { userId } = Route.useRouteContext();
  const search = Route.useSearch();
  const type = historyType(search.type);
  const page = historyPage(search.page);
  const { data } = useSuspenseQuery(historyOptions(userId, type, page));
  const labels = { orders: "myOrders", vpn: "historyVpn", topups: "myTopups", binance: "historyBinance", exchange: "exchange" } as const;
  const statuses: Record<string, Key> = { pending: "pending", approved: "approved", rejected: "rejected", delivered: "orderDelivered", cancelled: "orderCancelled", done: "exchangeDone", completed: "exchangeDone", paid: "approved", expired: "historyExpired", purchased: "bought", gift: "historyGift" };
  return <main className="hero-aurora"><div className="mx-auto max-w-3xl px-3 pt-6 pb-24 sm:px-4 sm:py-10">
    <Link to="/dashboard" className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" />{t("backToDashboard")}</Link>
    <div className="flex items-center gap-3"><History className="h-6 w-6 shrink-0 text-primary" /><h1 className="font-display text-2xl font-bold sm:text-4xl">{t("history")}</h1></div>
    <p className="mt-3 text-sm leading-6 text-muted-foreground">{t("historyHint")}</p>
    <nav aria-label={t("history")} className="my-6 flex flex-wrap gap-2">{HISTORY_TYPES.map((x) => <Link key={x} to="/history" search={{ type: x, page: 1 }} aria-current={type === x ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-xl border px-3 text-xs font-semibold ${type === x ? "border-primary/40 bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}>{t(labels[x])}</Link>)}</nav>
    <p className="mb-3 font-mono text-xs text-muted-foreground">{t(labels[type])} · {data.count}</p>
    <div className="space-y-3">{data.items.length ? data.items.map((x) => <article key={x.id} className="glass-card rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2"><h2 className="min-w-0 break-words font-semibold">{x.title}</h2><span className="rounded-full border border-border px-2.5 py-1 text-xs text-primary">{t(statuses[x.status] ?? "pending")}</span></div>
      <p className="mt-3 break-words text-lg font-semibold">{x.amount}</p><time dateTime={x.date} className="mt-1 block text-xs text-muted-foreground">{new Date(x.date).toLocaleString(lang === "tk" ? "tr" : lang)}</time>
      {x.note && <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{x.note}</p>}
      <p className="mt-3 break-all font-mono text-[10px] text-muted-foreground">ID: {x.id}</p>
      {type === "orders" && <Link to="/dashboard" hash="orders" className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-primary">{t("historyOrderDetails")}</Link>}
    </article>) : <p className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">{t("historyEmpty")}</p>}</div>
    <nav aria-label={t("historyPages")} className="mt-6 flex items-center justify-between gap-2">
      {page > 1 ? <Link to="/history" search={{ type, page: page - 1 }} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-border px-3 text-sm"><ChevronLeft className="h-4 w-4" />{t("historyPrevious")}</Link> : <span />}
      <span className="text-sm text-muted-foreground">{page}</span>
      {data.hasNext ? <Link to="/history" search={{ type, page: page + 1 }} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-border px-3 text-sm">{t("historyNext")}<ChevronRight className="h-4 w-4" /></Link> : <span />}
    </nav>
  </div></main>;
}
