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
      <div className="new-year-lights" aria-hidden data-testid="holiday-decorations">
        <div className="new-year-halo" />
        <div className="new-year-wire" />
        <HolidayCorner side="left" />
        <HolidayCorner side="right" />
        {Array.from({ length: 20 }, (_, i) => (
          <span key={i} className="new-year-bulb" style={{ left: `${3 + i * 4.95}%`, animationDelay: `${(i % 8) * 420}ms` }} />
        ))}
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

function HolidayCorner({ side }: { side: "left" | "right" }) {
  return (
    <div className={`holiday-corner holiday-corner-${side}`}>
      <svg className="holiday-evergreen" viewBox="0 0 340 180" fill="none">
        {Array.from({ length: 8 }, (_, branch) => {
          const x = branch * 38 - 32;
          const y = 12 + (branch % 3) * 9;
          return (
            <g key={branch} transform={`translate(${x} ${y}) rotate(${12 + branch * 4})`}>
              <path className="holiday-stem" d="M0 0 Q60 20 125 0" />
              {Array.from({ length: 16 }, (_, needle) => {
                const n = needle * 7;
                return <path key={needle} className={`holiday-needle holiday-needle-${needle % 3}`} d={`M${n} ${Math.sin(needle / 5) * 8} l-21 -${18 + needle % 4 * 4} M${n} ${Math.sin(needle / 5) * 8} l-15 ${23 + needle % 3 * 5}`} />;
              })}
            </g>
          );
        })}
      </svg>
      <span className="holiday-ornament holiday-ornament-large"><span /></span>
      <span className="holiday-ornament holiday-ornament-small"><span /></span>
      <span className="holiday-star" />
    </div>
  );
}
