INSERT INTO public.site_settings (key, text_value, value, enabled)
SELECT 'site_accent', '', NULL, true WHERE NOT EXISTS (SELECT 1 FROM public.site_settings WHERE key = 'site_accent');
INSERT INTO public.site_settings (key, text_value, value, enabled)
SELECT 'site_background_image', '', 55, true WHERE NOT EXISTS (SELECT 1 FROM public.site_settings WHERE key = 'site_background_image');

DROP POLICY IF EXISTS "Anyone can read public site settings" ON public.site_settings;
CREATE POLICY "Anyone can read public site settings" ON public.site_settings
  FOR SELECT TO anon, authenticated
  USING (key = ANY (ARRAY['new_year'::text, 'usdt_tmt_rate'::text, 'site_theme'::text, 'site_background'::text, 'site_accent'::text, 'site_background_image'::text]));