import { describe, expect, it } from "vitest";
import { featuresForRegion, localizedPlanTitle, planText, type Plan } from "@/components/Plans";

const plan = {
  id: "00000000-0000-0000-0000-000000000001",
  created_at: "2026-01-01T00:00:00Z",
  title: "1",
  duration_days: 90,
  price_rub: 549,
  price_tmt: 430,
  traffic_gb_month: 80,
  is_trial: false,
  active: true,
  sort: 2,
  color: "",
  description: "",
  badge: "Популярный",
  features: "Работает на всех операторах\nБелый список\nLossless TM",
  countries: "🇷🇺 Россия",
  translations: {
    ru: { features: "Работает на всех операторах\nБелый список\nLossless TM", countries: "🇷🇺 Россия" },
    tr: { features: "Tüm operatörlerde çalışır\nBeyaz liste\nLossless TM", countries: "🇷🇺 Rusya" },
    en: { features: "Works on all carriers\nWhitelist\nLossless TM", countries: "🇷🇺 Russia" },
    tk: { features: "Ähli operatorlarda işleýär\nAk sanaw\nLossless TM", countries: "🇷🇺 Russiýa" },
  },
} as Plan;

describe("plan translations", () => {
  it("keeps deleted translated lines empty instead of restoring the default language", () => {
    expect(planText({ ...plan, translations: { tr: { features: "" } } }, "tr", "features")).toBe("");
    expect(planText({ ...plan, translations: {} }, "tr", "badge")).toBe("");
    expect(localizedPlanTitle({ ...plan, title: "Русский заголовок", translations: {} }, "en", "Trial", "mo")).toBe("3 mo");
  });
  it("shows each feature line in the selected language only", () => {
    expect(planText(plan, "ru", "features")).toBe("Работает на всех операторах\nБелый список\nLossless TM");
    expect(planText(plan, "tr", "features")).toBe("Tüm operatörlerde çalışır\nBeyaz liste\nLossless TM");
    expect(planText(plan, "en", "features")).toBe("Works on all carriers\nWhitelist\nLossless TM");
    expect(planText(plan, "tk", "features")).toBe("Ähli operatorlarda işleýär\nAk sanaw\nLossless TM");
  });

  it("adds the translated month unit to numeric plan titles", () => {
    expect(localizedPlanTitle(plan, "tr", "Deneme", "ay")).toBe("1 ay");
    expect(localizedPlanTitle(plan, "ru", "Тест", "мес.")).toBe("1 мес.");
  });

  it("keeps country flags and translates the country name", () => {
    expect(planText(plan, "tr", "countries")).toBe("🇷🇺 Rusya");
    expect(planText(plan, "tk", "countries")).toBe("🇷🇺 Russiýa");
  });
});

describe("region-specific plan features", () => {
  it("shows whitelist without lossless for Russia", () => {
    expect(featuresForRegion("Работает на всех операторах\nБелый список\nLossless TM", "RU")).toEqual([
      "Работает на всех операторах",
      "Белый список",
    ]);
  });

  it("keeps the separate lossless line for Turkmenistan", () => {
    expect(featuresForRegion("Tüm operatörlerde çalışır\nBeyaz liste\nLossless TM", "TM")).toEqual([
      "Tüm operatörlerde çalışır",
      "Beyaz liste",
      "Lossless TM",
    ]);
  });
});
