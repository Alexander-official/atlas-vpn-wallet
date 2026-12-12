import logo from "@/assets/shopzara-logo-mark.png.asset.json";

export function BrandMark({ className = "" }: { className?: string }) {
  return <img src={logo.url} alt="" aria-hidden="true" draggable="false" className={`shrink-0 select-none object-cover ${className}`} />;
}
