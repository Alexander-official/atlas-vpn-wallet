ALTER TABLE public.site_settings ADD COLUMN text_value text;
INSERT INTO public.site_settings (key, enabled, text_value) VALUES ('site_theme', true, 'orange'), ('site_background', true, 'aurora') ON CONFLICT (key) DO NOTHING;
DROP POLICY "Anyone can read public site settings" ON public.site_settings;
CREATE POLICY "Anyone can read public site settings" ON public.site_settings FOR SELECT TO anon, authenticated USING (key = ANY (ARRAY['new_year'::text, 'usdt_tmt_rate'::text, 'site_theme'::text, 'site_background'::text]));
ALTER TABLE public.banners ADD COLUMN icon text NOT NULL DEFAULT '';
ALTER TABLE public.banners ADD COLUMN style text NOT NULL DEFAULT '';