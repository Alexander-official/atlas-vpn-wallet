import type { Lang } from "./i18n";
import type { PlanTr, TrField } from "@/components/Plans";

export type CountryRow = { flag: string; name: string };
export function parseCountries(value: string): CountryRow[] {
  return value.split(",").map((x) => x.trim()).filter(Boolean).map((x) => {
    const match = x.match(/^(\p{Regional_Indicator}{2}|🌐)\s*(.*)$/u);
    return match ? { flag: match[1] ?? "🌐", name: match[2] ?? "" } : { flag: "🌐", name: x };
  });
}
export function serializeCountries(rows: CountryRow[]): string {
  return rows.filter((r) => r.name.trim()).map((r) => `${r.flag} ${r.name.trim()}`).join(", ");
}
export function editorText(plan: Record<TrField, string> & { translations: unknown }, lang: Lang, field: TrField): string {
  const tr = (plan.translations && typeof plan.translations === "object" && !Array.isArray(plan.translations) ? plan.translations : {}) as PlanTr;
  return tr[lang]?.[field] ?? (lang === "ru" ? plan[field] : "");
}