import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeftRight, ArrowUpRight, ChevronLeft, ChevronRight, House, LayoutGrid, MessageCircle, ShieldCheck, UserRound, Wallet, X } from "lucide-react";
import { categoryKey, useProducts, type Product } from "@/components/Catalog";
import { CATEGORIES, categoryOf, sellable, shopText } from "@/lib/shop";
import { useT } from "@/lib/i18n";
import { useRegion } from "@/lib/region";
import { useIsAdmin, useSession } from "@/lib/auth";

function ProductThumb({ product }: { product: Product }) {
  return <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-border/70 bg-secondary text-sm font-bold text-primary" aria-hidden>
    {product.image_url ? <img src={product.image_url} alt="" width={40} height={40} loading="lazy" className="h-full w-full object-cover" /> : product.title.charAt(0)}
  </span>;
}

function VpnMenuLink({ expanded, onNavigate }: { expanded: boolean; onNavigate?: () => void }) {
  const { t } = useT();
  const label = `VPN · ${t("plans")}`;
  return <Link to="/" hash="plans" onClick={onNavigate} aria-label={label} title={label} className={`flex min-h-14 items-center gap-3 rounded-2xl p-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-ring ${expanded ? "" : "justify-center !p-0"}`}>
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-primary/25 bg-primary/10" aria-hidden><ShieldCheck className="h-5 w-5" /></span>
    <span className={expanded ? "min-w-0 flex-1 break-words" : "sr-only"}>{label}</span>
    {expanded && <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
  </Link>;
}

export function ProductNavigation() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { region } = useRegion();
  const { session, ready } = useSession();
  const { data: isAdmin } = useIsAdmin(session?.user.id);
  // The public home page keeps its island for admins too; admin screens stay separate.
  if (!region || !ready || (session && isAdmin === undefined) || (isAdmin && pathname !== "/")) return null;
  const rail = pathname === "/" || pathname === "/exchange" || pathname === "/dashboard" || pathname === "/history" || pathname.startsWith("/product/");
  return <ProductMenu key={pathname} pathname={pathname} rail={rail} signedIn={!!session && !isAdmin} admin={isAdmin === true} />;
}

const tab = "flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-full px-1 text-[10px] font-medium text-muted-foreground transition-colors aria-[current=page]:bg-primary/15 aria-[current=page]:text-primary focus-visible:outline-2 focus-visible:outline-ring";

function ProductMenu({ pathname, rail, signedIn, admin }: { pathname: string; rail: boolean; signedIn: boolean; admin: boolean }) {
  const { t, lang } = useT();
  const { data, isLoading, isError, refetch } = useProducts();
  const products = sellable(data ?? []);
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState(false);
  const title = (p: Product) => shopText(p.translations, lang, "title", p.title, true);
  const selected = (p: Product) => pathname === `/product/${p.id}`;
  const linkStyle = (p: Product) => `flex min-h-14 items-center gap-3 rounded-2xl p-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring ${selected(p) ? "bg-primary/15 text-primary ring-1 ring-primary/30" : "text-foreground hover:bg-secondary"}`;
  const status = isLoading ? <p className="px-3 py-6 text-sm text-muted-foreground" role="status">{t("productMenuLoading")}</p> : isError ? <button type="button" onClick={() => refetch()} className="min-h-11 px-3 text-sm text-primary">{t("productMenuRetry")}</button> : !products.length ? <p className="px-3 py-6 text-sm text-muted-foreground">{t("shopEmpty")}</p> : null;

  return <>
    {rail && <aside className={`product-rail glass-card fixed right-0 top-1/2 z-30 hidden -translate-y-1/2 flex-col overflow-hidden rounded-l-2xl border-r-0 xl:flex ${expanded ? "w-64" : "w-[60px]"}`} aria-label={t("productMenu")}>
      <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-controls="desktop-product-links" aria-label={expanded ? t("productMenuCollapse") : t("productMenuExpand")} className="flex min-h-12 shrink-0 items-center justify-center gap-2 border-b border-border text-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring">
        {expanded ? <><span className="flex-1 pl-4 text-left text-sm font-semibold">{t("shop")}</span><ChevronRight className="mr-3 h-4 w-4" /></> : <ChevronLeft className="h-5 w-5" />}
      </button>
      <nav id="desktop-product-links" aria-label={t("productMenu")} className="min-h-0 overflow-y-auto overscroll-contain p-1.5">
        <div className="mb-1 border-b border-border pb-1"><VpnMenuLink expanded={expanded} /></div>
        {expanded && status}
        {products.map((p) => <Link key={p.id} to="/product/$id" params={{ id: p.id }} aria-label={title(p)} aria-current={selected(p) ? "page" : undefined} title={title(p)} className={`${linkStyle(p)} ${expanded ? "" : "justify-center !p-0"}`}>
          <ProductThumb product={p} /><span className={expanded ? "min-w-0 flex-1 truncate" : "sr-only"}>{title(p)}</span>
        </Link>)}
      </nav>
    </aside>}

    {rail && <button type="button" onClick={() => setOpen(true)} className="glass-card fixed bottom-5 left-3.5 z-40 hidden min-h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold text-foreground hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-ring md:inline-flex xl:hidden">
      <LayoutGrid className="h-4 w-4 text-primary" aria-hidden /><span>{t("shop")}</span>
    </button>}

    {/* Phone tab bar: every customer destination lives here, icon + name. The chat page keeps its message box at the bottom, so the bar steps aside there. */}
    {pathname !== "/support" && <nav aria-label={t("bottomNav")} className="phone-nav-island fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)_+_12px)] z-40 mx-auto max-w-md rounded-full border border-border/70 bg-background/90 p-1.5 backdrop-blur-xl md:hidden">
      <div className={`grid ${signedIn ? "grid-cols-6" : "grid-cols-4"}`}>
        <Link to="/" aria-current={pathname === "/" ? "page" : undefined} className={tab}><House className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">{t("home")}</span></Link>
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-current={pathname.startsWith("/product/") ? "page" : undefined} className={tab}><LayoutGrid className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">{t("shop")}</span></button>
        {signedIn ? <>
          <Link to="/dashboard" aria-current={pathname === "/dashboard" ? "page" : undefined} className={tab}><Wallet className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">{t("dashboard")}</span></Link>
          <Link to="/exchange" aria-current={pathname === "/exchange" ? "page" : undefined} className={tab}><ArrowLeftRight className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">{t("exchangeShort")}</span></Link>
          <Link to="/support" className={tab}><MessageCircle className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">{t("chatButton")}</span></Link>
          <Link to="/profile" aria-current={pathname === "/profile" ? "page" : undefined} className={tab}><UserRound className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">{t("profile")}</span></Link>
        </> : <>
          <Link to="/exchange" aria-current={pathname === "/exchange" ? "page" : undefined} className={tab}><ArrowLeftRight className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">{t("exchangeShort")}</span></Link>
          {admin ? <Link to="/admin" className={tab}><ShieldCheck className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">{t("dashboard")}</span></Link> : <Link to="/auth" aria-current={pathname === "/auth" ? "page" : undefined} className={tab}><UserRound className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">{t("login")}</span></Link>}
        </>}
      </div>
    </nav>}

    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-background/75 backdrop-blur-sm" />
        <Dialog.Content className="product-drawer fixed inset-y-0 left-0 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col border-r border-primary/20 bg-background shadow-2xl focus:outline-hidden">
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-5 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
            <div className="min-w-0"><Dialog.Title className="font-display text-xl font-bold">{t("shop")}</Dialog.Title><Dialog.Description className="mt-1 text-xs leading-5 text-muted-foreground">{t("productMenuHint")}</Dialog.Description></div>
            <Dialog.Close className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring" aria-label={t("productMenuClose")}><X className="h-5 w-5" /></Dialog.Close>
          </div>
          <nav aria-label={t("productMenu")} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
            <div className="mb-3 border-b border-border pb-3"><VpnMenuLink expanded onNavigate={() => setOpen(false)} /></div>
            {status}
            {CATEGORIES.map((category) => {
              const items = products.filter((p) => categoryOf(p.category) === category);
              if (!items.length) return null;
              return <section key={category} className="mb-5"><h2 className="px-2 pb-2 pt-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{t(categoryKey(category))}</h2>
                <div className="space-y-1">{items.map((p) => <Link key={p.id} to="/product/$id" params={{ id: p.id }} onClick={() => setOpen(false)} aria-current={selected(p) ? "page" : undefined} className={linkStyle(p)}>
                  <ProductThumb product={p} /><span className="min-w-0 flex-1 break-words">{title(p)}</span><ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                </Link>)}</div>
              </section>;
            })}
          </nav>
          <div className="shrink-0 border-t border-border px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"><Link to="/" hash="shop" onClick={() => setOpen(false)} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary/10 text-sm font-semibold text-primary">{t("productMenuAll")}<ArrowUpRight className="h-4 w-4" /></Link></div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </>;
}
