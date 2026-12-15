export function money(value: number | string, currency: "rub" | "tmt"): string {
  return `${Number(value)} ${currency === "rub" ? "₽" : "TMT"}`;
}
