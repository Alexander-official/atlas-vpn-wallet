import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { BrandMark } from "@/components/BrandMark";
import { useT } from "@/lib/i18n";
import { zcoinFromTmt } from "@/lib/currency";

export type Region = "RU" | "TM";
export type Currency = "rub" | "tmt";
export const REGION_STORAGE_KEY = "shopzara_region";
export const PLANS_FOCUS_KEY = "shopzara_focus_plans";

export function currencyForRegion(region: Region): Currency {
  return region === "TM" ? "tmt" : "rub";
}

export function priceForRegion(plan: { price_rub: number; price_tmt: number }, region: Region) {
  return currencyForRegion(region) === "tmt" ? zcoinFromTmt(plan.price_tmt) : Number(plan.price_rub);
}

type RegionContextValue = {
  region: Region | null;
  setRegion: (region: Region) => void;
};

const RegionContext = createContext<RegionContextValue | null>(null);

export function useRegion() {
  const value = useContext(RegionContext);
  if (!value) throw new Error("useRegion must be used inside RegionProvider");
  return value;
}

export function RegionProvider({ children }: { children: ReactNode }) {
  const [region, setRegionState] = useState<Region | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REGION_STORAGE_KEY);
      if (saved === "RU" || saved === "TM") setRegionState(saved);
    } catch {
      // Storage can be unavailable in private browsing; the chooser still works.
    }
    setReady(true);
  }, []);

  const setRegion = (next: Region) => {
    try {
      localStorage.setItem(REGION_STORAGE_KEY, next);
    } catch {
      // Keep the selection for this session even when storage is unavailable.
    }
    setRegionState(next);
  };

  return (
    <RegionContext.Provider value={{ region, setRegion }}>
      {children}
      {ready && !region && <CountryGate />}
    </RegionContext.Provider>
  );
}

function CountryGate() {
  const { t } = useT();
  const { setRegion } = useRegion();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const choose = async (region: Region) => {
    setRegion(region);
    if (pathname !== "/" && pathname !== "/auth") return;
    try {
      sessionStorage.setItem(PLANS_FOCUS_KEY, "1");
    } catch {
      // Navigation still works when session storage is unavailable.
    }
    if (pathname === "/auth") await navigate({ to: "/" });
  };
  const countries: { id: Region; name: string; flag: string; currency: string }[] = [
    { id: "RU", name: t("russia"), flag: "🇷🇺", currency: "RUB · ₽" },
    { id: "TM", name: t("turkmenistan"), flag: "🇹🇲", currency: "Zcoin · 1 TMT" },
  ];

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/80 p-4 backdrop-blur-xl" role="dialog" aria-modal="true" aria-labelledby="country-title">
      <div className="glass-card relative w-full max-w-lg overflow-hidden rounded-[30px] p-6 sm:p-8">
        <div className="card-sheen" aria-hidden />
        <div className="relative">
          <BrandMark className="h-12 w-12 rounded-2xl border border-border/60" />
          <div className="mt-6 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">ShopZara / VPN</div>
          <h2 id="country-title" className="mt-2 font-display text-3xl font-bold tracking-tight">{t("chooseCountry")}</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{t("countryHint")}</p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {countries.map((country) => (
              <button
                key={country.id}
                type="button"
                autoFocus={country.id === "RU"}
                onClick={() => { void choose(country.id); }}
                className="group rounded-2xl border border-border bg-secondary/35 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/10"
              >
                <span className="block text-4xl" aria-hidden>{country.flag}</span>
                <span className="mt-4 block font-display text-xl font-bold">{country.name}</span>
                <span className="mt-1 block font-mono text-xs text-muted-foreground group-hover:text-primary">{country.currency}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CountrySwitcher() {
  const { t } = useT();
  const { region, setRegion } = useRegion();
  if (!region) return null;

  return (
    <div className="flex items-center gap-0.5 rounded-xl border border-border bg-secondary/50 p-1" aria-label={t("chooseCountry")}>
      {(["RU", "TM"] as const).map((item) => (
        <button
          key={item}
          type="button"
          title={item === "RU" ? t("russia") : t("turkmenistan")}
          aria-label={item === "RU" ? t("russia") : t("turkmenistan")}
          aria-pressed={region === item}
          onClick={() => setRegion(item)}
          className={`rounded-lg px-2 py-1 text-base leading-none transition-colors ${region === item ? "bg-card shadow-sm" : "opacity-45 hover:opacity-100"}`}
        >
          <span aria-hidden>{item === "RU" ? "🇷🇺" : "🇹🇲"}</span>
        </button>
      ))}
    </div>
  );
}
