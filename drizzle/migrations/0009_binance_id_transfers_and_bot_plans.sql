CREATE TABLE public.binance_settings (key text PRIMARY KEY DEFAULT 'main' CHECK(key='main'), receiver_id text NOT NULL, rub_per_usdt numeric, tmt_per_usdt numeric, enabled boolean NOT NULL DEFAULT false, CHECK(rub_per_usdt>0), CHECK(tmt_per_usdt>0));
GRANT SELECT ON public.binance_settings TO authenticated; GRANT UPDATE ON public.binance_settings TO authenticated; GRANT ALL ON public.binance_settings TO service_role;
ALTER TABLE public.binance_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY binance_settings_read ON public.binance_settings FOR SELECT TO authenticated USING(key='main');
CREATE POLICY binance_settings_admin ON public.binance_settings FOR UPDATE TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
INSERT INTO public.binance_settings(key,receiver_id) VALUES('main','1147440391');
CREATE TABLE public.binance_payments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id), currency text NOT NULL CHECK(currency IN ('rub','tmt')), local_amount numeric(18,2) NOT NULL CHECK(local_amount>0), expected_usdt numeric(18,6) NOT NULL CHECK(expected_usdt>0), receiver_id text NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','expired')), transaction_id text UNIQUE, created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL DEFAULT now()+interval '30 minutes');
CREATE INDEX binance_payments_user_idx ON public.binance_payments(user_id,created_at DESC);
CREATE UNIQUE INDEX binance_pending_amount ON public.binance_payments(expected_usdt) WHERE status='pending';
GRANT SELECT ON public.binance_payments TO authenticated; GRANT ALL ON public.binance_payments TO service_role;
ALTER TABLE public.binance_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY binance_own_read ON public.binance_payments FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE FUNCTION public.create_binance_payment(p_currency text,p_amount numeric) RETURNS public.binance_payments LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cfg public.binance_settings; rate numeric; expected numeric; result public.binance_payments; i int;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'forbidden'; END IF;
IF p_amount IS NULL OR p_amount<=0 OR p_amount>100000 OR p_amount<>round(p_amount,2) THEN RAISE EXCEPTION 'bad_amount'; END IF;
SELECT * INTO cfg FROM public.binance_settings WHERE key='main';
rate:=CASE p_currency WHEN 'rub' THEN cfg.rub_per_usdt WHEN 'tmt' THEN cfg.tmt_per_usdt ELSE NULL END;
IF NOT cfg.enabled OR rate IS NULL OR rate<=0 THEN RAISE EXCEPTION 'binance_not_ready'; END IF;
UPDATE public.binance_payments SET status='expired' WHERE user_id=auth.uid() AND status='pending' AND expires_at<now();
IF (SELECT count(*) FROM public.binance_payments WHERE user_id=auth.uid() AND status='pending')>=3 THEN RAISE EXCEPTION 'pending_payment_exists'; END IF;
FOR i IN 1..10 LOOP
expected:=ceil((p_amount/rate)*100)/100 + (floor(random()*9999)+1)/1000000;
BEGIN
INSERT INTO public.binance_payments(user_id,currency,local_amount,expected_usdt,receiver_id) VALUES(auth.uid(),p_currency,p_amount,expected,cfg.receiver_id) RETURNING * INTO result;
RETURN result;
EXCEPTION WHEN unique_violation THEN CONTINUE;
END;
END LOOP;
RAISE EXCEPTION 'try_again';
END $$;
REVOKE ALL ON FUNCTION public.create_binance_payment(text,numeric) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.create_binance_payment(text,numeric) TO authenticated;
CREATE FUNCTION public.complete_binance_payment(p_id uuid,p_transaction text,p_usdt numeric,p_receiver text,p_time timestamptz) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.binance_payments;
BEGIN
SELECT * INTO p FROM public.binance_payments WHERE id=p_id FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'payment_not_found'; END IF;
IF p.status='approved' AND p.transaction_id=p_transaction THEN RETURN; END IF;
IF p.status<>'pending' OR now()>p.expires_at OR p_time<p.created_at OR p_time>p.expires_at OR p_usdt<>p.expected_usdt OR p_receiver<>p.receiver_id OR p_transaction IS NULL OR p_transaction='' THEN RAISE EXCEPTION 'payment_mismatch'; END IF;
UPDATE public.binance_payments SET status='approved',transaction_id=p_transaction WHERE id=p_id;
IF p.currency='rub' THEN UPDATE public.profiles SET balance_rub=balance_rub+p.local_amount WHERE id=p.user_id; ELSE UPDATE public.profiles SET balance_tmt=balance_tmt+p.local_amount WHERE id=p.user_id; END IF;
INSERT INTO public.topups(user_id,method,amount,status,admin_note) VALUES(p.user_id,p.currency,p.local_amount,'approved','Binance ID · '||p_transaction);
END $$;
REVOKE ALL ON FUNCTION public.complete_binance_payment(uuid,text,numeric,text,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.complete_binance_payment(uuid,text,numeric,text,timestamptz) TO service_role;
CREATE FUNCTION public.telegram_plan_action(p_update bigint,p_admin uuid,p_id uuid,p_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE prior jsonb; pl public.plans; result jsonb;
BEGIN
IF NOT public.has_role(p_admin,'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
PERFORM pg_advisory_xact_lock(p_update);
SELECT u.result INTO prior FROM public.telegram_admin_updates u WHERE update_id=p_update; IF FOUND THEN RETURN prior; END IF;
IF p_id IS NULL THEN
INSERT INTO public.plans(title,duration_days,price_rub,price_tmt,traffic_gb_month,active,is_trial,sort,description,badge,features,countries,color,translations)
VALUES(p_data->>'title',(p_data->>'duration_days')::int,(p_data->>'price_rub')::numeric,(p_data->>'price_tmt')::numeric,coalesce((p_data->>'traffic_gb_month')::int,80),coalesce((p_data->>'active')::boolean,true),coalesce((p_data->>'is_trial')::boolean,false),coalesce((p_data->>'sort')::int,100),coalesce(p_data->>'description',''),coalesce(p_data->>'badge',''),coalesce(p_data->>'features',''),coalesce(p_data->>'countries',''),coalesce(p_data->>'color',''),coalesce(p_data->'translations','{}'::jsonb)) RETURNING * INTO pl;
ELSE
SELECT * INTO pl FROM public.plans WHERE id=p_id FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'plan_not_found'; END IF;
SELECT * INTO pl FROM jsonb_populate_record(pl,p_data);
UPDATE public.plans SET title=pl.title,duration_days=pl.duration_days,price_rub=pl.price_rub,price_tmt=pl.price_tmt,traffic_gb_month=pl.traffic_gb_month,active=pl.active,is_trial=pl.is_trial,sort=pl.sort,description=pl.description,badge=pl.badge,features=pl.features,countries=pl.countries,color=pl.color,translations=pl.translations WHERE id=p_id;
END IF;
result:=jsonb_build_object('ok',true,'planId',pl.id);
INSERT INTO public.telegram_admin_updates(update_id,result) VALUES(p_update,result); RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.telegram_plan_action(bigint,uuid,uuid,jsonb) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.telegram_plan_action(bigint,uuid,uuid,jsonb) TO service_role;