ALTER TABLE public.subscriptions ADD COLUMN is_gift boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.admin_gift_plan(p_user uuid, p_plan uuid, p_currency text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  pl public.plans;
  sid uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  IF p_currency NOT IN ('rub', 'tmt') THEN
    RAISE EXCEPTION 'bad_currency';
  END IF;
  SELECT * INTO pl FROM public.plans WHERE id = p_plan;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'plan_not_found';
  END IF;
  PERFORM 1 FROM public.profiles WHERE id = p_user;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'user_not_found';
  END IF;
  INSERT INTO public.subscriptions (
    user_id, plan_id, plan_title, currency, price, traffic_gb_month, expires_at, is_gift
  ) VALUES (
    p_user, pl.id, pl.title, p_currency, 0, pl.traffic_gb_month,
    now() + make_interval(days => pl.duration_days), true
  ) RETURNING id INTO sid;
  RETURN sid;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.admin_gift_plan(uuid, uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_gift_plan(uuid, uuid, text) TO authenticated, service_role;