CREATE TABLE public.telegram_admin_updates (update_id bigint PRIMARY KEY, result jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.telegram_admin_updates TO service_role;
ALTER TABLE public.telegram_admin_updates ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.telegram_admin_action(p_update bigint, p_admin uuid, p_action text, p_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE prior jsonb; result jsonb := '{"ok":true}'::jsonb; sid uuid;
BEGIN
IF NOT public.has_role(p_admin,'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
PERFORM pg_advisory_xact_lock(p_update);
SELECT u.result INTO prior FROM public.telegram_admin_updates u WHERE update_id=p_update;
IF FOUND THEN RETURN prior; END IF;
PERFORM set_config('request.jwt.claim.sub',p_admin::text,true);
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',p_admin,'role','authenticated')::text,true);
CASE p_action
WHEN 'approve' THEN PERFORM public.approve_topup((p_data->>'id')::uuid);
WHEN 'reject' THEN UPDATE public.topups SET status='rejected' WHERE id=(p_data->>'id')::uuid AND status='pending'; IF NOT FOUND THEN RAISE EXCEPTION 'not_pending'; END IF;
WHEN 'balance' THEN PERFORM public.admin_adjust_balance((p_data->>'user')::uuid,p_data->>'currency',(p_data->>'amount')::numeric);
WHEN 'gift' THEN sid := public.admin_gift_plan((p_data->>'user')::uuid,(p_data->>'plan')::uuid,p_data->>'currency'); result := jsonb_build_object('ok',true,'subscriptionId',sid);
WHEN 'reply' THEN INSERT INTO public.messages(user_id,sender_id,body) VALUES ((p_data->>'user')::uuid,p_admin,p_data->>'text');
WHEN 'hide' THEN UPDATE public.plans SET active=false WHERE id=(p_data->>'id')::uuid; IF NOT FOUND THEN RAISE EXCEPTION 'plan_not_found'; END IF;
WHEN 'show' THEN UPDATE public.plans SET active=true WHERE id=(p_data->>'id')::uuid; IF NOT FOUND THEN RAISE EXCEPTION 'plan_not_found'; END IF;
ELSE RAISE EXCEPTION 'bad_action';
END CASE;
INSERT INTO public.telegram_admin_updates(update_id,result) VALUES (p_update,result);
RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.telegram_admin_action(bigint,uuid,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.telegram_admin_action(bigint,uuid,text,jsonb) TO service_role;