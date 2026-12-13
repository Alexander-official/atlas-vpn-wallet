// Talks to the Xray panel (AlexenAPI / Marzban-style) with admin credentials from secrets.
type PanelUser = { username: string; expire: number | null; subscription_url: string; links?: string[] };

export type PanelId = "RU" | "TM";

function cfg(panel: PanelId) {
  const url = process.env[`PANEL_${panel}_URL`]?.replace(/\/+$/, "");
  const username = process.env[`PANEL_${panel}_USERNAME`];
  const password = process.env[`PANEL_${panel}_PASSWORD`];
  if (!url || !username || !password) throw new Error("Panel credentials are not configured");
  return { url, username, password };
}

async function token(panel: PanelId) {
  const c = cfg(panel);
  const res = await fetch(`${c.url}/api/admin/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "password", username: c.username, password: c.password }),
  });
  if (!res.ok) throw new Error(`Panel login failed [${res.status}]: ${await res.text()}`);
  const j = (await res.json()) as { access_token: string };
  if (!j.access_token) throw new Error("Panel login returned no token");
  return { url: c.url, headers: { Authorization: `Bearer ${j.access_token}`, "Content-Type": "application/json" } };
}

/** Creates or extends the panel user; returns the subscription link. */
export async function provisionVpn(opts: { panel: PanelId; panelUsername: string; days: number; trafficGbTotal: number; note: string }) {
  const { url, headers } = await token(opts.panel);
  const now = Math.floor(Date.now() / 1000);
  const addSec = opts.days * 86400;
  const dataLimit = opts.trafficGbTotal * 1024 ** 3;
  const name = encodeURIComponent(opts.panelUsername);

  const existing = await fetch(`${url}/api/user/${name}`, { headers });
  let user: PanelUser;
  if (existing.ok) {
    const cur = (await existing.json()) as PanelUser;
    const base = cur.expire && cur.expire > now ? cur.expire : now;
    const res = await fetch(`${url}/api/user/${name}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ expire: base + addSec, data_limit: dataLimit, data_limit_reset_strategy: "no_reset", status: "active" }),
    });
    if (!res.ok) throw new Error(`Panel modify failed [${res.status}]: ${await res.text()}`);
    user = (await res.json()) as PanelUser;
    const reset = await fetch(`${url}/api/user/${name}/reset`, { method: "POST", headers });
    if (!reset.ok) throw new Error(`Panel reset failed [${reset.status}]`);
  } else {
    if (existing.status !== 404) throw new Error(`Panel user lookup failed [${existing.status}]`);
    const ib = await fetch(`${url}/api/inbounds`, { headers });
    if (!ib.ok) throw new Error(`Panel inbounds failed [${ib.status}]`);
    const inbounds = (await ib.json()) as Record<string, unknown>;
    const proxies = Object.fromEntries(Object.entries(inbounds).filter(([, rows]) => Array.isArray(rows) && rows.length > 0).map(([p]) => [p, {}]));
    if (!Object.keys(proxies).length) throw new Error("Panel has no usable inbounds");
    const res = await fetch(`${url}/api/user`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        username: opts.panelUsername,
        proxies,
        expire: now + addSec,
        data_limit: dataLimit,
        data_limit_reset_strategy: "no_reset",
        status: "active",
        note: opts.note,
      }),
    });
    if (!res.ok) throw new Error(`Panel create failed [${res.status}]: ${await res.text()}`);
    user = (await res.json()) as PanelUser;
  }
  let sub = user.subscription_url || user.links?.[0] || "";
  if (!sub) throw new Error("Panel returned no subscription link");
  if (sub.startsWith("/")) sub = `${url}${sub}`;
  return sub;
}
