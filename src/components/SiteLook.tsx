import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { applyLook, BACKGROUNDS, pick, THEMES, type SiteLook } from "@/lib/site-look";

export const SITE_LOOK_KEY = ["siteLook"] as const;

export function useSiteLook() {
  return useQuery({
    queryKey: SITE_LOOK_KEY,
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
    queryFn: async (): Promise<SiteLook> => {
      const { data, error } = await supabase.from("site_settings").select("key,text_value").in("key", ["site_theme", "site_background"]);
      if (error) throw error;
      const value = (key: string) => data.find((x) => x.key === key)?.text_value;
      return { theme: pick(THEMES, value("site_theme")), background: pick(BACKGROUNDS, value("site_background")) };
    },
  });
}

/** Keeps every visitor on the color theme and background the owner picked in the admin panel. */
export function SiteLookSync() {
  const { data } = useSiteLook();
  useEffect(() => { if (data) applyLook(data); }, [data]);
  return null;
}
