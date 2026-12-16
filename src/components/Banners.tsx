import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getBannerImageUrls } from "@/lib/shop.functions";
import { useT } from "@/lib/i18n";
import { safeBannerLink, shopText } from "@/lib/shop";
import { BANNER_STYLES, pick } from "@/lib/site-look";
import { BannerIcon } from "@/components/BannerIcon";

/** Ad banners at the top of the home page. Signed image links last an hour, so the list refreshes before they expire. */
function useBanners() {
  const imageUrls = useServerFn(getBannerImageUrls);
  return useQuery({
    queryKey: ["banners"],
    staleTime: 20 * 60 * 1000,
    refetchInterval: 20 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.from("banners").select("*").eq("active", true).order("sort").order("id");
      if (error) throw error;
      const urls = data.some((b) => b.image_path) ? await imageUrls().catch((): Record<string, string> => ({})) : {};
      return data.map((b) => ({ ...b, image_url: b.image_path ? (urls[b.image_path] ?? null) : null }));
    },
  });
}

export function Banners() {
  const { t, lang } = useT();
  const { data } = useBanners();
  const slides = (data ?? []).flatMap((b) => {
    const title = shopText(b.translations, lang, "title", "");
    const text = shopText(b.translations, lang, "text", "");
    return title || text || b.image_url || b.icon ? [{ ...b, title, text, href: safeBannerLink(b.link) }] : [];
  });
  if (!slides.length) return null;
  const width = slides.length === 1 ? "w-full" : "w-[88%] sm:w-[calc(50%-0.375rem)]";
  return (
    <section aria-label={t("ads")} className="mx-auto max-w-6xl px-3 pt-3 sm:px-4 sm:pt-5">
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto [scrollbar-width:none]">
        {slides.map((b, i) => {
          const body = (
            <>
              {b.image_url && <img src={b.image_url} alt={b.title || t("ads")} width={960} height={384} loading={i === 0 ? "eager" : "lazy"} {...(i === 0 ? { fetchPriority: "high" as const } : {})} className="absolute inset-0 h-full w-full object-cover" />}
              {b.image_url && (b.title || b.text) && <span className="banner-shade absolute inset-0" aria-hidden />}
              <BannerIcon name={b.icon} className="absolute left-4 top-4 h-10 w-10 sm:left-6 sm:top-6 sm:h-12 sm:w-12" />
              <span className="relative flex min-h-40 flex-col justify-end p-4 sm:h-full sm:min-h-0 sm:p-6">
                {b.title && <span className="block max-w-[85%] font-display text-lg font-bold leading-tight tracking-tight sm:text-2xl">{b.title}</span>}
                {b.text && <span className="mt-1.5 block max-w-full text-xs leading-5 opacity-90 sm:max-w-[85%] sm:text-sm">{b.text}</span>}
              </span>
              {b.href && <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-background/25 backdrop-blur-sm" aria-hidden><ArrowUpRight className="h-4 w-4" /></span>}
            </>
          );
          const shape = `banner-slide relative block min-h-40 shrink-0 snap-center overflow-hidden rounded-[24px] border border-border/60 sm:aspect-[5/2] sm:min-h-0 ${width}`;
          const look = pick(BANNER_STYLES, b.style);
          const style = b.color ? { ["--accent-c" as string]: b.color } : undefined;
          // Admin-typed address: in-site paths and https only (safeBannerLink), so a plain anchor is used.
          return b.href ? <a key={b.id} href={b.href} {...(b.href.startsWith("https://") ? { target: "_blank", rel: "noreferrer" } : {})} className={shape} style={style} data-style={look}>{body}</a> : <div key={b.id} className={shape} style={style} data-style={look}>{body}</div>;
        })}
      </div>
    </section>
  );
}
