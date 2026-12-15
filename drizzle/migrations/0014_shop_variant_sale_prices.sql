ALTER TABLE public.product_variants
  ADD COLUMN sale_price_rub numeric NOT NULL DEFAULT 0 CHECK (sale_price_rub >= 0),
  ADD COLUMN sale_price_tmt numeric NOT NULL DEFAULT 0 CHECK (sale_price_tmt >= 0);

CREATE OR REPLACE FUNCTION public.buy_product(p_variant uuid, p_currency text, p_note text DEFAULT ''::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v public.product_variants; p public.products; pr public.profiles; base numeric; sale numeric; cost numeric; oid uuid; st public.product_stock; has_stock boolean; note text := btrim(coalesce(p_note, ''));
BEGIN
  IF p_currency NOT IN ('rub','tmt') THEN RAISE EXCEPTION 'bad_currency'; END IF;
  SELECT * INTO v FROM public.product_variants WHERE id = p_variant AND active;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_available'; END IF;
  SELECT * INTO p FROM public.products WHERE id = v.product_id AND active;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_available'; END IF;
  base := CASE WHEN p_currency = 'rub' THEN v.price_rub ELSE v.price_tmt END;
  sale := CASE WHEN p_currency = 'rub' THEN v.sale_price_rub ELSE v.sale_price_tmt END;
  IF base <= 0 THEN RAISE EXCEPTION 'not_available'; END IF;
  -- A sale price only counts when it is a real discount on the regular price.
  cost := CASE WHEN sale > 0 AND sale < base THEN sale ELSE base END;
  IF length(note) > 500 THEN RAISE EXCEPTION 'note_too_long'; END IF;
  IF p.needs_note AND note = '' THEN RAISE EXCEPTION 'note_required'; END IF;
  SELECT * INTO pr FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF (CASE WHEN p_currency = 'rub' THEN pr.balance_rub ELSE pr.balance_tmt END) < cost THEN RAISE EXCEPTION 'insufficient_balance'; END IF;
  -- Ready stock is handed over instantly; without stock the order waits for the admin.
  SELECT * INTO st FROM public.product_stock WHERE variant_id = v.id AND order_id IS NULL ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED;
  has_stock := FOUND;
  UPDATE public.profiles SET
    balance_rub = balance_rub - CASE WHEN p_currency = 'rub' THEN cost ELSE 0 END,
    balance_tmt = balance_tmt - CASE WHEN p_currency = 'tmt' THEN cost ELSE 0 END
  WHERE id = pr.id;
  INSERT INTO public.orders (user_id, product_id, variant_id, product_title, variant_label, currency, price, customer_note, status, delivery_content, delivered_at)
  VALUES (pr.id, p.id, v.id, p.title, v.label, p_currency, cost, note,
    CASE WHEN has_stock THEN 'delivered' ELSE 'pending' END,
    CASE WHEN has_stock THEN st.content END,
    CASE WHEN has_stock THEN now() END)
  RETURNING id INTO oid;
  IF has_stock THEN UPDATE public.product_stock SET order_id = oid WHERE id = st.id; END IF;
  RETURN oid;
END $function$;