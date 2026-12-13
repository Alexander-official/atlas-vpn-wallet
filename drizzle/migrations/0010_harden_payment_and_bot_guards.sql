DO $$ DECLARE def text; BEGIN
SELECT pg_get_functiondef('public.telegram_plan_action(bigint,uuid,uuid,jsonb)'::regprocedure) INTO def;
EXECUTE replace(def,'IF p_id IS NULL THEN','IF p_id IS NULL OR p_id=''00000000-0000-0000-0000-000000000000''::uuid THEN');
SELECT pg_get_functiondef('public.complete_binance_payment(uuid,text,numeric,text,timestamptz)'::regprocedure) INTO def;
EXECUTE replace(def,'IF p.status<>''pending'' OR','IF p_usdt IS NULL OR p_receiver IS NULL OR p_time IS NULL OR p.status<>''pending'' OR');
END $$;
ALTER POLICY binance_settings_admin ON public.binance_settings USING((select public.has_role((select auth.uid()),'admin'))) WITH CHECK((select public.has_role((select auth.uid()),'admin')));
ALTER POLICY binance_own_read ON public.binance_payments USING(user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));