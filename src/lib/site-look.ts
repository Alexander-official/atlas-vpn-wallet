/** Site-wide look chosen by the owner in the admin panel; the first entry of each list is the default. */
export const THEMES = ["orange", "crimson", "emerald", "blue", "violet", "gold"] as const;
export const BACKGROUNDS = ["aurora", "spot", "plain", "grid", "dots"] as const;
export const BANNER_STYLES = ["", "glow", "mesh", "stripes", "dark"] as const;
export type Theme = (typeof THEMES)[number];
export type Background = (typeof BACKGROUNDS)[number];
export type BannerStyle = (typeof BANNER_STYLES)[number];
export type SiteLook = { theme: Theme; background: Background };

/** Unknown or missing stored values fall back to the default, so a bad row can never break the page look. */
export function pick<T extends string>(list: readonly [T, ...T[]], value: unknown): T {
  return list.find((x) => x === value) ?? list[0];
}

export const THEME_KEY = "siteTheme";
export const BACKGROUND_KEY = "siteBg";

/** Applies the look to the page and remembers it, so the next visit paints with it before the settings load. */
export function applyLook(look: SiteLook) {
  const root = document.documentElement;
  root.dataset["theme"] = look.theme;
  root.dataset["bg"] = look.background;
  try {
    localStorage.setItem(THEME_KEY, look.theme);
    localStorage.setItem(BACKGROUND_KEY, look.background);
  } catch { /* private mode: the look still applies for this visit */ }
}
