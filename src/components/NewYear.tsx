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
        <div className="relative mx-auto flex max-w-6xl justify-around px-5">
          {Array.from({ length: 16 }, (_, i) => (
            <span
              key={i}
              className="new-year-bulb"
              style={{ animationDelay: `${(i % 8) * 420}ms` }}
            />
          ))}
        </div>
      </div>
      <div className="new-year-snow" aria-hidden>
        {Array.from({ length: 14 }, (_, i) => (
          <span
            key={i}
            className="new-year-flake"
            style={{
              left: `${(i * 43 + 7) % 100}%`,
              animationDelay: `${-(i % 10) * 1.35}s`,
              animationDuration: `${15 + (i % 7) * 1.8}s`,
              opacity: 0.1 + (i % 3) * 0.06,
            }}
          />
        ))}
      </div>
    </>
  );
}
