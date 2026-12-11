CREATE OR REPLACE FUNCTION public.admin_adjust_balance(p_user uuid, p_currency text, p_amount numeric)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF p_amount IS NULL OR p_amount = 0 THEN RAISE EXCEPTION 'bad_amount'; END IF;
  IF p_currency = 'rub' THEN
    UPDATE profiles SET balance_rub = balance_rub + p_amount WHERE id = p_user AND balance_rub + p_amount >= 0;
  ELSIF p_currency = 'tmt' THEN
    UPDATE profiles SET balance_tmt = balance_tmt + p_amount WHERE id = p_user AND balance_tmt + p_amount >= 0;
  ELSE RAISE EXCEPTION 'bad_currency'; END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'insufficient_balance'; END IF;
  INSERT INTO topups (user_id, method, amount, status, admin_note) VALUES (p_user, p_currency, p_amount, 'approved', 'manual');
END $$;
REVOKE ALL ON FUNCTION public.admin_adjust_balance(uuid, text, numeric) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_balance(uuid, text, numeric) TO authenticated;