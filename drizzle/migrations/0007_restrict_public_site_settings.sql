DROP POLICY "Anyone can read site settings" ON public.site_settings;

CREATE POLICY "Anyone can read new year setting"
ON public.site_settings FOR SELECT
TO anon, authenticated
USING (key = 'new_year');