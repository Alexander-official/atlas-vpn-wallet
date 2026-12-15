export const ZCOIN_PER_TMT = 1;

/** Stored TMT amounts are shown as Zcoin at the owner's fixed one-to-one rate. */
export function zcoinFromTmt(value: number | string): number {
  return Number(value) * ZCOIN_PER_TMT;
}

export function money(value: number | string, currency: "rub" | "tmt"): string {
  const amount = currency === "tmt" ? zcoinFromTmt(value) : Number(value);
  return `${amount} ${currency === "rub" ? "₽" : "Zcoin"}`;
}
