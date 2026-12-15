CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL DEFAULT 'other',
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  image_path text,
  color text NOT NULL DEFAULT '',
  badge text NOT NULL DEFAULT '',
  translations jsonb NOT NULL DEFAULT '{}'::jsonb,
  delivery text NOT NULL DEFAULT 'manual' CHECK (delivery IN ('auto','manual')),
  needs_note boolean NOT NULL DEFAULT false,
  note_label text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT false,
  sort integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  label text NOT NULL,
  translations jsonb NOT NULL DEFAULT '{}'::jsonb,
  price_rub numeric NOT NULL DEFAULT 0 CHECK (price_rub >= 0),
  price_tmt numeric NOT NULL DEFAULT 0 CHECK (price_tmt >= 0),
  active boolean NOT NULL DEFAULT true,
  sort integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_variants_product_idx ON public.product_variants (product_id, sort);
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_title text NOT NULL,
  variant_label text NOT NULL,
  currency text NOT NULL CHECK (currency IN ('rub','tmt')),
  price numeric NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','delivered','cancelled')),
  customer_note text NOT NULL DEFAULT '',
  delivery_content text,
  admin_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  delivered_at timestamptz
);
CREATE INDEX orders_user_idx ON public.orders (user_id, created_at DESC);
CREATE INDEX orders_status_idx ON public.orders (status, created_at DESC);
CREATE INDEX orders_product_idx ON public.orders (product_id);
CREATE INDEX orders_variant_idx ON public.orders (variant_id);
CREATE TABLE public.product_stock (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  content text NOT NULL,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_stock_variant_idx ON public.product_stock (variant_id, created_at);
CREATE INDEX product_stock_order_idx ON public.product_stock (order_id);
CREATE TABLE public.exchange_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_code text NOT NULL,
  to_code text NOT NULL,
  chain text NOT NULL DEFAULT '',
  rate numeric NOT NULL DEFAULT 0 CHECK (rate >= 0),
  min_amount numeric NOT NULL DEFAULT 0 CHECK (min_amount >= 0),
  max_amount numeric CHECK (max_amount IS NULL OR max_amount > 0),
  note text NOT NULL DEFAULT '',
  translations jsonb NOT NULL DEFAULT '{}'::jsonb,
  active boolean NOT NULL DEFAULT false,
  sort integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.exchange_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  rate_id uuid REFERENCES public.exchange_rates(id) ON DELETE SET NULL,
  from_code text NOT NULL,
  to_code text NOT NULL,
  chain text NOT NULL DEFAULT '',
  amount numeric NOT NULL,
  rate numeric NOT NULL,
  receive_amount numeric NOT NULL,
  details text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','done','rejected')),
  admin_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX exchange_requests_user_idx ON public.exchange_requests (user_id, created_at DESC);
CREATE INDEX exchange_requests_status_idx ON public.exchange_requests (status, created_at DESC);
CREATE INDEX exchange_requests_rate_idx ON public.exchange_requests (rate_id);

GRANT SELECT ON public.products, public.product_variants, public.exchange_rates TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products, public.product_variants, public.exchange_rates, public.product_stock TO authenticated;
GRANT SELECT ON public.orders TO authenticated;
GRANT SELECT, UPDATE ON public.exchange_requests TO authenticated;
GRANT ALL ON public.products, public.product_variants, public.product_stock, public.orders, public.exchange_rates, public.exchange_requests TO service_role;

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_stock ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exchange_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exchange_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "products public read" ON public.products FOR SELECT TO anon USING (active);
CREATE POLICY "products read" ON public.products FOR SELECT TO authenticated USING (active OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "products admin insert" ON public.products FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "products admin update" ON public.products FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "products admin delete" ON public.products FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "variants public read" ON public.product_variants FOR SELECT TO anon USING (active AND product_id IN (SELECT id FROM public.products WHERE active));
CREATE POLICY "variants read" ON public.product_variants FOR SELECT TO authenticated USING ((active AND product_id IN (SELECT id FROM public.products WHERE active)) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "variants admin insert" ON public.product_variants FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "variants admin update" ON public.product_variants FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "variants admin delete" ON public.product_variants FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "stock admin read" ON public.product_stock FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "stock admin insert" ON public.product_stock FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "stock admin update" ON public.product_stock FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "stock admin delete" ON public.product_stock FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "orders read own or admin" ON public.orders FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "rates public read" ON public.exchange_rates FOR SELECT TO anon USING (active);
CREATE POLICY "rates read" ON public.exchange_rates FOR SELECT TO authenticated USING (active OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "rates admin insert" ON public.exchange_rates FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "rates admin update" ON public.exchange_rates FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "rates admin delete" ON public.exchange_rates FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "exchange requests read own or admin" ON public.exchange_requests FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "exchange requests admin update" ON public.exchange_requests FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

-- Unsold stock per variant; exposes counts only, never account contents.
CREATE FUNCTION public.product_stock_counts() RETURNS TABLE (variant_id uuid, available bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.variant_id, count(*) FROM public.product_stock s WHERE s.order_id IS NULL GROUP BY s.variant_id
$$;
REVOKE EXECUTE ON FUNCTION public.product_stock_counts() FROM public;
GRANT EXECUTE ON FUNCTION public.product_stock_counts() TO anon, authenticated, service_role;

CREATE FUNCTION public.buy_product(p_variant uuid, p_currency text, p_note text DEFAULT '') RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v public.product_variants; p public.products; pr public.profiles; cost numeric; oid uuid; st public.product_stock; note text := btrim(coalesce(p_note, ''));
BEGIN
  IF p_currency NOT IN ('rub','tmt') THEN RAISE EXCEPTION 'bad_currency'; END IF;
  SELECT * INTO v FROM public.product_variants WHERE id = p_variant AND active;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_available'; END IF;
  SELECT * INTO p FROM public.products WHERE id = v.product_id AND active;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_available'; END IF;
  cost := CASE WHEN p_currency = 'rub' THEN v.price_rub ELSE v.price_tmt END;
  IF cost <= 0 THEN RAISE EXCEPTION 'not_available'; END IF;
  IF length(note) > 500 THEN RAISE EXCEPTION 'note_too_long'; END IF;
  IF p.needs_note AND note = '' THEN RAISE EXCEPTION 'note_required'; END IF;
  SELECT * INTO pr FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF (CASE WHEN p_currency = 'rub' THEN pr.balance_rub ELSE pr.balance_tmt END) < cost THEN RAISE EXCEPTION 'insufficient_balance'; END IF;
  IF p.delivery = 'auto' THEN
    SELECT * INTO st FROM public.product_stock WHERE variant_id = v.id AND order_id IS NULL ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED;
    IF NOT FOUND THEN RAISE EXCEPTION 'out_of_stock'; END IF;
  END IF;
  UPDATE public.profiles SET
    balance_rub = balance_rub - CASE WHEN p_currency = 'rub' THEN cost ELSE 0 END,
    balance_tmt = balance_tmt - CASE WHEN p_currency = 'tmt' THEN cost ELSE 0 END
  WHERE id = pr.id;
  INSERT INTO public.orders (user_id, product_id, variant_id, product_title, variant_label, currency, price, customer_note, status, delivery_content, delivered_at)
  VALUES (pr.id, p.id, v.id, p.title, v.label, p_currency, cost, note,
    CASE WHEN p.delivery = 'auto' THEN 'delivered' ELSE 'pending' END,
    CASE WHEN p.delivery = 'auto' THEN st.content END,
    CASE WHEN p.delivery = 'auto' THEN now() END)
  RETURNING id INTO oid;
  IF p.delivery = 'auto' THEN UPDATE public.product_stock SET order_id = oid WHERE id = st.id; END IF;
  RETURN oid;
END $$;
REVOKE EXECUTE ON FUNCTION public.buy_product(uuid, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.buy_product(uuid, text, text) TO authenticated;

CREATE FUNCTION public.admin_deliver_order(p_order uuid, p_content text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF btrim(coalesce(p_content, '')) = '' THEN RAISE EXCEPTION 'content_required'; END IF;
  UPDATE public.orders SET status = 'delivered', delivery_content = btrim(p_content), delivered_at = now() WHERE id = p_order AND status = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'order_not_pending'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_deliver_order(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_deliver_order(uuid, text) TO authenticated;

-- Cancelling a pending order returns exactly what was paid, once.
CREATE FUNCTION public.admin_cancel_order(p_order uuid, p_note text DEFAULT '') RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.orders SET status = 'cancelled', admin_note = btrim(coalesce(p_note, '')) WHERE id = p_order AND status = 'pending' RETURNING * INTO o;
  IF NOT FOUND THEN RAISE EXCEPTION 'order_not_pending'; END IF;
  UPDATE public.profiles SET
    balance_rub = balance_rub + CASE WHEN o.currency = 'rub' THEN o.price ELSE 0 END,
    balance_tmt = balance_tmt + CASE WHEN o.currency = 'tmt' THEN o.price ELSE 0 END
  WHERE id = o.user_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_cancel_order(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_cancel_order(uuid, text) TO authenticated;

CREATE FUNCTION public.create_exchange_request(p_rate uuid, p_amount numeric, p_details text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.exchange_rates; rid uuid; uid uuid := auth.uid(); det text := btrim(coalesce(p_details, ''));
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  SELECT * INTO r FROM public.exchange_rates WHERE id = p_rate AND active AND rate > 0;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_available'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR p_amount < r.min_amount OR (r.max_amount IS NOT NULL AND p_amount > r.max_amount) THEN RAISE EXCEPTION 'bad_amount'; END IF;
  IF det = '' OR length(det) > 500 THEN RAISE EXCEPTION 'details_required'; END IF;
  IF (SELECT count(*) FROM public.exchange_requests WHERE user_id = uid AND status = 'pending') >= 3 THEN RAISE EXCEPTION 'too_many_pending'; END IF;
  INSERT INTO public.exchange_requests (user_id, rate_id, from_code, to_code, chain, amount, rate, receive_amount, details)
  VALUES (uid, r.id, r.from_code, r.to_code, r.chain, p_amount, r.rate, round(p_amount * r.rate, 2), det)
  RETURNING id INTO rid;
  RETURN rid;
END $$;
REVOKE EXECUTE ON FUNCTION public.create_exchange_request(uuid, numeric, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_exchange_request(uuid, numeric, text) TO authenticated;

CREATE POLICY "product images admin insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "product images admin update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin'))) WITH CHECK (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "product images admin delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin')));

INSERT INTO public.products (id, category, title, delivery, needs_note, note_label, translations, sort) VALUES
  ('10000000-0000-4000-8000-000000000001', 'streaming', 'Netflix', 'manual', false, '', '{}', 10),
  ('10000000-0000-4000-8000-000000000002', 'music', 'Spotify Premium', 'manual', false, '', '{}', 20),
  ('10000000-0000-4000-8000-000000000003', 'streaming', 'Amazon Prime Video', 'manual', false, '', '{}', 30),
  ('10000000-0000-4000-8000-000000000004', 'ai', 'ChatGPT Plus', 'manual', false, '', '{}', 40),
  ('10000000-0000-4000-8000-000000000005', 'ai', 'Claude Pro', 'manual', false, '', '{}', 50),
  ('10000000-0000-4000-8000-000000000006', 'games', 'PUBG Mobile UC', 'manual', true, 'ID игрока PUBG', '{"ru":{"note":"ID игрока PUBG"},"tr":{"note":"PUBG oyuncu ID"},"en":{"note":"PUBG player ID"},"tk":{"note":"PUBG oýunçy ID"}}', 60);
INSERT INTO public.product_variants (product_id, label, translations, sort)
SELECT p.id, m.label, m.tr::jsonb, m.sort FROM public.products p
CROSS JOIN (VALUES
  ('1 месяц', '{"ru":{"label":"1 месяц"},"tr":{"label":"1 ay"},"en":{"label":"1 month"},"tk":{"label":"1 aý"}}', 10),
  ('3 месяца', '{"ru":{"label":"3 месяца"},"tr":{"label":"3 ay"},"en":{"label":"3 months"},"tk":{"label":"3 aý"}}', 20),
  ('6 месяцев', '{"ru":{"label":"6 месяцев"},"tr":{"label":"6 ay"},"en":{"label":"6 months"},"tk":{"label":"6 aý"}}', 30)
) AS m(label, tr, sort) WHERE p.category <> 'games';
INSERT INTO public.product_variants (product_id, label, sort) VALUES
  ('10000000-0000-4000-8000-000000000006', '60 UC', 10),
  ('10000000-0000-4000-8000-000000000006', '325 UC', 20),
  ('10000000-0000-4000-8000-000000000006', '660 UC', 30);
INSERT INTO public.exchange_rates (from_code, to_code, chain, sort) VALUES ('RUB', 'TMT', '', 10), ('USDT', 'TMT', 'TRC20', 20);