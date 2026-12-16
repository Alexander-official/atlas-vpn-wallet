import { createFileRoute, Link, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronRight, History, KeyRound, LogOut, MessageCircle, Plus, Send, ShoppingBag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { isOnline, useProfile } from "@/lib/auth";
import { money } from "@/lib/currency";
import { useT, type Key } from "@/lib/i18n";
import { changeOwnPassword, WRONG_CURRENT_PASSWORD } from "@/lib/password-change";
import { cleanTelegram, profileStatsOptions } from "@/lib/profile";

export const Route = createFileRoute("/_authenticated/profile")({
  beforeLoad: ({ context }) => { if (context.isAdmin) throw redirect({ to: "/admin" }); },
  loader: ({ context }) => context.queryClient.ensureQueryData(profileStatsOptions(context.userId)),
  head: () => ({ meta: [{ title: "Profile — ShopZara" }, { name: "description", content: "Your ShopZara account: balance, contact details and password." }, { property: "og:title", content: "Profile — ShopZara" }, { property: "og:description", content: "Your ShopZara account: balance, contact details and password." }, { property: "og:type", content: "profile" }, { name: "twitter:card", content: "summary" }] }),
  component: ProfilePage,
  errorComponent: () => { const { t } = useT(); const router = useRouter(); return <div role="alert" className="mx-auto max-w-3xl px-4 py-12"><p>{t("profileError")}</p><button type="button" className="mt-4 min-h-11 text-primary" onClick={() => router.invalidate()}>{t("productMenuRetry")}</button></div>; },
  notFoundComponent: () => <Link to="/dashboard">ShopZara</Link>,
});

const card = "glass-card rounded-[24px] p-5 sm:rounded-[28px] sm:p-6";
const input = "mt-2 w-full min-w-0 rounded-2xl border border-input bg-background/60 px-4 py-3 text-base outline-hidden focus:border-primary/60";
const eyebrow = "font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground";

function ProfilePage() {
  const { t, lang } = useT();
  const { userId } = Route.useRouteContext();
  const { data: profile } = useProfile(userId);
  const { data: stats } = useSuspenseQuery(profileStatsOptions(userId));
  const qc = useQueryClient();
  const navigate = useNavigate();
  const logout = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };
  const name = profile?.username ?? "";
  const joined = profile ? new Date(profile.created_at).toLocaleDateString(lang === "tk" ? "tr" : lang, { day: "numeric", month: "long", year: "numeric" }) : "";
  const shortcut = "glass-card grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl px-4 text-sm font-semibold";

  return (
    <main className="hero-aurora">
      <div className="mx-auto max-w-3xl space-y-4 px-3 pt-6 pb-24 sm:space-y-5 sm:px-4 sm:py-10">
        <Link to="/dashboard" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" />{t("backToDashboard")}</Link>

        <section className={`${card} relative overflow-hidden`}>
          <div className="card-sheen" aria-hidden />
          <div className="relative grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
            <span aria-hidden className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-primary/30 bg-primary/10 font-display text-3xl font-bold uppercase text-primary sm:h-20 sm:w-20 sm:text-4xl">{name.slice(0, 1) || "·"}</span>
            <div className="min-w-0">
              <p className={eyebrow}>{t("profile")}</p>
              <h1 className="mt-1 truncate font-display text-2xl font-bold tracking-tight sm:text-4xl">{name}</h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                {isOnline(profile?.last_seen) && <span className="h-2 w-2 rounded-full bg-signal" aria-hidden />}
                <span>{t("profileMember")}: {joined}</span>
              </p>
            </div>
          </div>
          <p className="relative mt-4 text-sm leading-6 text-muted-foreground">{t("profileHint")}</p>
        </section>

        <section aria-label={t("balance")} className="grid gap-3 sm:grid-cols-2">
          {(["tmt", "rub"] as const).map((cur) => (
            <div key={cur} className={card}>
              <p className={eyebrow}>{t("balance")} · {cur === "rub" ? "₽" : "TMT"}</p>
              <p className="mt-3 break-words font-display text-3xl font-bold tracking-tight">{money(profile?.[cur === "rub" ? "balance_rub" : "balance_tmt"] ?? 0, cur)}</p>
              <Link to="/dashboard" search={{ cur }} hash="topup" className="primary-button mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold"><Plus className="h-4 w-4" />{t("shopTopup")}</Link>
            </div>
          ))}
        </section>

        <section className="grid grid-cols-2 gap-3">
          <div className={card}><p className={eyebrow}>{t("profileActiveSubs")}</p><p className="mt-2 font-display text-3xl font-bold">{stats.activeSubs}</p></div>
          <div className={card}><p className={eyebrow}>{t("profileOrders")}</p><p className="mt-2 font-display text-3xl font-bold">{stats.orders}</p></div>
        </section>

        <nav aria-label={t("profile")} className="grid gap-3 sm:grid-cols-3">
          <Link to="/history" className={shortcut}><History className="h-4 w-4 text-primary" /><span className="truncate">{t("history")}</span><ChevronRight className="h-4 w-4 text-muted-foreground" /></Link>
          <Link to="/dashboard" hash="orders" className={shortcut}><ShoppingBag className="h-4 w-4 text-primary" /><span className="truncate">{t("myOrders")}</span><ChevronRight className="h-4 w-4 text-muted-foreground" /></Link>
          <Link to="/support" className={shortcut}><MessageCircle className="h-4 w-4 text-primary" /><span className="truncate">{t("support")}</span><ChevronRight className="h-4 w-4 text-muted-foreground" /></Link>
        </nav>

        {profile && <TelegramForm userId={userId} current={profile.tg_username ?? ""} />}
        <PasswordForm />

        <section className={card}>
          <p className={eyebrow}>{t("profileAccountId")}</p>
          <p className="mt-2 break-all font-mono text-xs text-muted-foreground">{userId}</p>
          <button type="button" onClick={logout} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-muted-foreground hover:text-foreground"><LogOut className="h-4 w-4" />{t("logout")}</button>
        </section>
      </div>
    </main>
  );
}

function TelegramForm({ userId, current }: { userId: string; current: string }) {
  const { t } = useT();
  const qc = useQueryClient();
  const [value, setValue] = useState(current ? `@${current}` : "");
  const [invalid, setInvalid] = useState(false);
  const save = useMutation({
    mutationFn: async (tg: string | null) => {
      const { error } = await supabase.from("profiles").update({ tg_username: tg }).eq("id", userId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }),
  });
  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 font-display text-xl font-bold"><Send className="h-5 w-5 text-primary" />{t("profileTelegram")}</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{t("profileTelegramHint")}</p>
      <form className="mt-2 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end" onSubmit={(e) => {
        e.preventDefault();
        const tg = cleanTelegram(value);
        if (tg === undefined) return setInvalid(true);
        save.mutate(tg);
      }}>
        <input aria-label={t("profileTelegram")} placeholder="@username" autoCapitalize="none" autoCorrect="off" maxLength={64} className={input} value={value} onChange={(e) => { setValue(e.target.value); setInvalid(false); save.reset(); }} />
        <button disabled={save.isPending} className="primary-button min-h-12 rounded-2xl px-5 text-sm font-semibold disabled:opacity-50">{t("profileSave")}</button>
      </form>
      {invalid && <p role="alert" className="mt-3 text-sm text-destructive">{t("profileTgInvalid")}</p>}
      {save.isError && <p role="alert" className="mt-3 text-sm text-destructive">{t("profileSaveFailed")}</p>}
      {save.isSuccess && <p role="status" className="mt-3 text-sm text-primary">{t("profileSaved")}</p>}
    </section>
  );
}

function PasswordForm() {
  const { t } = useT();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [problem, setProblem] = useState<Key | null>(null);
  const change = useMutation({
    mutationFn: () => changeOwnPassword(supabase.auth, current, password, repeat),
    onSuccess: () => { setCurrent(""); setPassword(""); setRepeat(""); },
    onError: (e) => setProblem(e.message === WRONG_CURRENT_PASSWORD ? "profilePwWrong" : "profilePwFailed"),
  });
  const edit = (set: (v: string) => void) => (e: { target: { value: string } }) => { set(e.target.value); setProblem(null); change.reset(); };
  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 font-display text-xl font-bold"><KeyRound className="h-5 w-5 text-primary" />{t("profilePassword")}</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{t("profilePasswordHint")}</p>
      <form className="mt-4" onSubmit={(e) => {
        e.preventDefault();
        const bad: Key | null = password.length < 8 ? "profilePwShort" : password !== repeat ? "profilePwMismatch" : password === current ? "profilePwSame" : null;
        if (bad) return setProblem(bad);
        change.mutate();
      }}>
        <fieldset disabled={change.isPending} className="space-y-4">
          <label className="block text-sm font-medium">{t("profileCurrent")}<input className={input} type="password" autoComplete="current-password" required value={current} onChange={edit(setCurrent)} /></label>
          <label className="block text-sm font-medium">{t("profileNew")}<input className={input} type="password" autoComplete="new-password" required value={password} onChange={edit(setPassword)} /></label>
          <label className="block text-sm font-medium">{t("profileRepeat")}<input className={input} type="password" autoComplete="new-password" required value={repeat} onChange={edit(setRepeat)} /></label>
          <button className="primary-button min-h-12 w-full rounded-2xl px-5 text-sm font-semibold disabled:opacity-50 sm:w-auto">{t("profilePassword")}</button>
        </fieldset>
        {problem && <p role="alert" className="mt-3 text-sm text-destructive">{t(problem)}</p>}
        {change.isSuccess && <p role="status" className="mt-3 text-sm text-primary">{t("profilePwDone")}</p>}
      </form>
    </section>
  );
}
