/** Presentation only: never infer live VPN connectivity or remaining traffic. */
export function subscriptionDisplay(expiresAt: string, config: string | null, now = Date.now()) {
  const remaining = new Date(expiresAt).getTime() - now;
  const daysLeft = Number.isFinite(remaining) ? Math.max(0, Math.ceil(remaining / 86400000)) : 0;
  const state = !(remaining > 0) ? "expired" : config?.trim() ? "active" : "preparing";
  return { daysLeft, state } as const;
}