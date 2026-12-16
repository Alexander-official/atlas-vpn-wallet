import { Bot, Crown, Flame, Gamepad2, Gift, Globe, Heart, Megaphone, Music, Percent, Rocket, ShieldCheck, Sparkles, Star, Tag, Tv, Wallet, Zap, type LucideIcon } from "lucide-react";

export const BANNER_ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  gift: { icon: Gift, label: "Hediye" },
  percent: { icon: Percent, label: "İndirim" },
  tag: { icon: Tag, label: "Etiket" },
  flame: { icon: Flame, label: "Ateş" },
  zap: { icon: Zap, label: "Şimşek" },
  star: { icon: Star, label: "Yıldız" },
  sparkles: { icon: Sparkles, label: "Parıltı" },
  crown: { icon: Crown, label: "Taç" },
  rocket: { icon: Rocket, label: "Roket" },
  megaphone: { icon: Megaphone, label: "Duyuru" },
  shield: { icon: ShieldCheck, label: "VPN" },
  globe: { icon: Globe, label: "Dünya" },
  wallet: { icon: Wallet, label: "Cüzdan" },
  gamepad: { icon: Gamepad2, label: "Oyun" },
  music: { icon: Music, label: "Müzik" },
  tv: { icon: Tv, label: "Dizi/film" },
  bot: { icon: Bot, label: "Yapay zekâ" },
  heart: { icon: Heart, label: "Kalp" },
};

export function BannerIcon({ name, className = "" }: { name: string; className?: string }) {
  const Icon = BANNER_ICONS[name]?.icon;
  if (!Icon) return null;
  return <span className={`banner-icon grid shrink-0 place-items-center ${className}`} aria-hidden><Icon className="h-[55%] w-[55%]" /></span>;
}
