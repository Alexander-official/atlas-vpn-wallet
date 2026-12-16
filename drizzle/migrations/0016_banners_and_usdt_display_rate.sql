CREATE TABLE public.banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  image_path text,
  link text NOT NULL DEFAULT '',
  translations jsonb NOT NULL DEFAULT '{}'::jsonb,
  color text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  sort integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX banners_active_sort_idx ON public.banners (active, sort);
GRANT SELECT ON public.banners TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.banners TO authenticated;
GRANT ALL ON public.banners TO service_role;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
CREATE POLICY "banners public read" ON public.banners FOR SELECT TO anon USING (active);
CREATE POLICY "banners read" ON public.banners FOR SELECT TO authenticated USING (active OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "banners admin insert" ON public.banners FOR INSERT TO authenticated WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "banners admin update" ON public.banners FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "banners admin delete" ON public.banners FOR DELETE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

INSERT INTO public.banners (link, sort, translations) VALUES
  ('/#plans', 10, '{"ru":{"title":"VPN от 199 ₽ / 150 TMT","text":"Германия, Нидерланды, Франция, США и Турция. Ключ сразу после оплаты."},"tr":{"title":"VPN 199 ₽ / 150 TMT''den","text":"Almanya, Hollanda, Fransa, ABD ve Türkiye. Anahtar ödemeden hemen sonra."},"en":{"title":"VPN from 199 ₽ / 150 TMT","text":"Germany, Netherlands, France, USA and Turkey. Your key right after payment."},"tk":{"title":"VPN 199 ₽ / 150 TMT-den","text":"Germaniýa, Niderlandlar, Fransiýa, ABŞ we Türkiýe. Açar tölegden soň derrew."}}'::jsonb),
  ('/exchange', 20, '{"ru":{"title":"Обмен валют","text":"USDT и рубли в манаты по понятному курсу."},"tr":{"title":"Döviz","text":"USDT ve rubleyi açık kurla manata çevir."},"en":{"title":"Currency exchange","text":"USDT and rubles to manats at a clear rate."},"tk":{"title":"Walýuta alyş-çalşy","text":"USDT we rubly aýdyň kurs bilen manada öwür."}}'::jsonb);

ALTER TABLE public.site_settings ADD COLUMN value numeric;
DROP POLICY "Anyone can read new year setting" ON public.site_settings;
CREATE POLICY "Anyone can read public site settings" ON public.site_settings FOR SELECT TO anon, authenticated USING (key IN ('new_year', 'usdt_tmt_rate'));