import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const NEW_YEAR_QUERY_KEY = ["siteSetting", "new_year"] as const;

export function useNewYearSetting() {
  return useQuery({
    queryKey: NEW_YEAR_QUERY_KEY,
    refetchInterval: 30000,
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("enabled").eq("key", "new_year").maybeSingle();
      if (error) throw error;
      return data?.enabled ?? false;
    },
  });
}

export function NewYearDecorations() {
  const { data: enabled } = useNewYearSetting();
  if (!enabled) return null;

  return (
    <>
      <div className="new-year-lights" aria-hidden>
        <div className="new-year-wire" />
        <div className="relative mx-auto flex max-w-7xl justify-around px-2">
          {Array.from({ length: 24 }, (_, i) => (
            <span
              key={i}
              className={`new-year-bulb ${i % 3 === 0 ? "bulb-gold" : i % 3 === 1 ? "bulb-red" : "bulb-green"}`}
              style={{ animationDelay: `${(i % 8) * 180}ms` }}
            />
          ))}
        </div>
      </div>
      <div className="new-year-snow" aria-hidden>
        {Array.from({ length: 22 }, (_, i) => (
          <span
            key={i}
            className="new-year-flake"
            style={{
              left: `${(i * 43 + 7) % 100}%`,
              animationDelay: `${-(i % 10) * 1.35}s`,
              animationDuration: `${9 + (i % 7) * 1.4}s`,
              opacity: 0.2 + (i % 4) * 0.12,
            }}
          />
        ))}
      </div>
    </>
  );
}
