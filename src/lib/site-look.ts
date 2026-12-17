/** Site-wide look chosen by the owner in the admin panel; the first entry of each list is the default. */
export const THEMES = ["orange", "crimson", "emerald", "blue", "violet", "gold", "custom"] as const;
export const BACKGROUNDS = ["aurora", "spot", "plain", "grid", "dots", "image"] as const;
export const BANNER_STYLES = ["", "glow", "mesh", "stripes", "dark"] as const;
export type Theme = (typeof THEMES)[number];
export type Background = (typeof BACKGROUNDS)[number];
export type BannerStyle = (typeof BANNER_STYLES)[number];
/** accent: the owner's own color (#rrggbb, "" when none); imagePath: the uploaded background photo ("" when none); dim: how strongly the photo is covered, in percent. */
export type SiteLook = { theme: Theme; background: Background; accent: string; imagePath: string; dim: number };

export const DEFAULT_DIM = 55;
export const MAX_DIM = 85;
/** Folder of the private image bucket that holds the owner's background photo. */
export const SITE_IMAGE_PREFIX = "site/";

/** Unknown or missing stored values fall back to the default, so a bad row can never break the page look. */
export function pick<T extends string>(list: readonly [T, ...T[]], value: unknown): T {
  return list.find((x) => x === value) ?? list[0];
}

/** Only a full #rrggbb color is accepted; anything else counts as "no color". */
export function validAccent(value: unknown): string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value.trim()) ? value.trim().toLowerCase() : "";
}

export function clampDim(value: unknown): number {
  const n = Number(value);
  return value === null || value === undefined || !Number.isFinite(n) ? DEFAULT_DIM : Math.min(MAX_DIM, Math.max(0, Math.round(n)));
}

/** Dark text goes on light accents, white on the rest, so buttons stay readable with any color. */
export function accentNeedsDarkText(hex: string): boolean {
  const lin = (i: number) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(1) + 0.7152 * lin(3) + 0.0722 * lin(5) > 0.42;
}

/** CSS variables that turn the owner's color into a full accent (button gradient, focus ring, text on buttons). */
export function accentVars(value: unknown): Record<string, string> | null {
  const hex = validAccent(value);
  if (!hex) return null;
  return {
    "--primary": hex,
    "--primary-deep": `color-mix(in oklab, ${hex} 78%, black)`,
    "--ring": hex,
    "--primary-foreground": accentNeedsDarkText(hex) ? "oklch(0.2 0.02 70)" : "oklch(0.99 0.003 75)",
  };
}

/** Builds the look from stored values. A custom theme without a color, or a photo background without a photo, falls back to the default. */
export function buildLook(raw: { theme?: unknown; background?: unknown; accent?: unknown; imagePath?: unknown; dim?: unknown }): SiteLook {
  const accent = validAccent(raw.accent);
  const imagePath = typeof raw.imagePath === "string" && raw.imagePath.startsWith(SITE_IMAGE_PREFIX) ? raw.imagePath : "";
  let theme = pick(THEMES, raw.theme);
  let background = pick(BACKGROUNDS, raw.background);
  if (theme === "custom" && !accent) theme = THEMES[0];
  if (background === "image" && !imagePath) background = BACKGROUNDS[0];
  return { theme, background, accent, imagePath, dim: clampDim(raw.dim) };
}

/** Largest size that fits inside max×max while keeping the picture's proportions; small pictures are not enlarged. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height, 1));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export const THEME_KEY = "siteTheme";
export const BACKGROUND_KEY = "siteBg";
export const ACCENT_KEY = "siteAccent";
const ACCENT_PROPS = ["--primary", "--primary-deep", "--ring", "--primary-foreground"] as const;

/** Applies the look to the page and remembers it, so the next visit paints with it before the settings load. */
export function applyLook(look: SiteLook) {
  const root = document.documentElement;
  root.dataset["theme"] = look.theme;
  root.dataset["bg"] = look.background;
  const vars = look.theme === "custom" ? accentVars(look.accent) : null;
  for (const prop of ACCENT_PROPS) {
    const v = vars?.[prop];
    if (v) root.style.setProperty(prop, v); else root.style.removeProperty(prop);
  }
  try {
    localStorage.setItem(THEME_KEY, look.theme);
    localStorage.setItem(BACKGROUND_KEY, look.background);
    localStorage.setItem(ACCENT_KEY, vars ? look.accent : "");
  } catch { /* private mode: the look still applies for this visit */ }
}
