import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getSiteBackgroundUrl } from "@/lib/shop.functions";
import { applyLook, buildLook, type SiteLook } from "@/lib/site-look";

export const SITE_LOOK_KEY = ["siteLook"] as const;
const HALF_DAY = 12 * 60 * 60 * 1000;

export function useSiteLook() {
  return useQuery({
    queryKey: SITE_LOOK_KEY,
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
    queryFn: async (): Promise<SiteLook> => {
      const { data, error } = await supabase.from("site_settings").select("key,text_value,value").in("key", ["site_theme", "site_background", "site_accent", "site_background_image"]);
      if (error) throw error;
      const row = (key: string) => data.find((x) => x.key === key);
      return buildLook({ theme: row("site_theme")?.text_value, background: row("site_background")?.text_value, accent: row("site_accent")?.text_value, imagePath: row("site_background_image")?.text_value, dim: row("site_background_image")?.value });
    },
  });
}

/** Keeps every visitor on the color theme and background the owner picked in the admin panel. */
export function SiteLookSync() {
  const { data } = useSiteLook();
  const photoUrl = useServerFn(getSiteBackgroundUrl);
  const wantsPhoto = data?.background === "image" && !!data.imagePath;
  // The link is fetched rarely and keyed by the photo, so the picture is not downloaded again on every settings refresh.
  const { data: url } = useQuery({ queryKey: ["siteBgUrl", data?.imagePath ?? ""], queryFn: () => photoUrl(), enabled: wantsPhoto, staleTime: HALF_DAY, refetchInterval: HALF_DAY });
  useEffect(() => { if (data) applyLook(data); }, [data]);
  if (!wantsPhoto || !url) return null;
  return <div aria-hidden className="site-photo" style={{ backgroundImage: `url(${JSON.stringify(url)})`, ["--photo-dim" as string]: `${data.dim}%` }} />;
}
