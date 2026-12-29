CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  shop_name text NOT NULL DEFAULT '',
  instagram text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  card_number text NOT NULL DEFAULT '',
  card_holder text NOT NULL DEFAULT '',
  sheba text NOT NULL DEFAULT '',
  default_shipping_fee bigint NOT NULL DEFAULT 0 CHECK (default_shipping_fee >= 0),
  invoice_footer text NOT NULL DEFAULT '',
  next_invoice_number integer NOT NULL DEFAULT 1001,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages own profile" ON public.profiles FOR ALL TO authenticated
  USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  instagram text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  postal_code text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX customers_user_created_idx ON public.customers (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages own customers" ON public.customers FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  price bigint NOT NULL DEFAULT 0 CHECK (price >= 0),
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX products_user_created_idx ON public.products (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages own products" ON public.products FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  number integer NOT NULL,
  status text NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid','claimed','paid','cancelled')),
  subtotal bigint NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount bigint NOT NULL DEFAULT 0 CHECK (discount >= 0),
  shipping_fee bigint NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  total bigint GENERATED ALWAYS AS (subtotal - discount + shipping_fee) STORED,
  note text NOT NULL DEFAULT '',
  public_token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  payment_ref text NOT NULL DEFAULT '',
  claimed_at timestamptz,
  paid_at timestamptz,
  ship_status text NOT NULL DEFAULT 'none' CHECK (ship_status IN ('none','preparing','shipped','delivered')),
  carrier text NOT NULL DEFAULT '',
  tracking_code text NOT NULL DEFAULT '',
  shipped_at timestamptz,
  delivered_at timestamptz,
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT invoices_discount_not_over_subtotal CHECK (discount <= subtotal),
  CONSTRAINT invoices_user_number_key UNIQUE (user_id, number)
);
CREATE INDEX invoices_user_created_idx ON public.invoices (user_id, created_at DESC, id);
CREATE INDEX invoices_user_status_idx ON public.invoices (user_id, status);
CREATE INDEX invoices_user_paid_at_idx ON public.invoices (user_id, paid_at);
CREATE INDEX invoices_customer_idx ON public.invoices (customer_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoices TO authenticated;
GRANT ALL ON public.invoices TO service_role;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages own invoices" ON public.invoices FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price bigint NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  position integer NOT NULL DEFAULT 0
);
CREATE INDEX invoice_items_invoice_idx ON public.invoice_items (invoice_id, position);
CREATE INDEX invoice_items_user_idx ON public.invoice_items (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoice_items TO authenticated;
GRANT ALL ON public.invoice_items TO service_role;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages own invoice items" ON public.invoice_items FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE VIEW public.customers_with_stats WITH (security_invoker = on) AS
SELECT c.id, c.user_id, c.name, c.phone, c.instagram, c.city, c.address, c.postal_code, c.note, c.is_sample, c.created_at,
  count(i.id) FILTER (WHERE i.status <> 'cancelled') AS invoice_count,
  coalesce(sum(i.total) FILTER (WHERE i.status = 'paid'), 0)::bigint AS paid_total,
  coalesce(sum(i.total) FILTER (WHERE i.status IN ('unpaid','claimed')), 0)::bigint AS due_total,
  max(i.created_at) AS last_invoice_at
FROM public.customers c
LEFT JOIN public.invoices i ON i.customer_id = c.id
GROUP BY c.id;
GRANT SELECT ON public.customers_with_stats TO authenticated;
GRANT ALL ON public.customers_with_stats TO service_role;

-- Creates an invoice with its items and the shop's next serial number, in one step.
CREATE FUNCTION public.create_invoice(p_customer_id uuid, p_items jsonb, p_discount bigint, p_shipping_fee bigint, p_note text)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_name text;
  v_num integer;
  v_sub bigint;
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  SELECT name INTO v_name FROM public.customers WHERE id = p_customer_id;
  IF v_name IS NULL THEN RAISE EXCEPTION 'customer not found'; END IF;
  SELECT coalesce(sum((it->>'quantity')::integer * (it->>'unit_price')::bigint), 0) INTO v_sub
    FROM jsonb_array_elements(p_items) it;
  INSERT INTO public.profiles (id) VALUES (v_uid) ON CONFLICT (id) DO NOTHING;
  UPDATE public.profiles SET next_invoice_number = next_invoice_number + 1 WHERE id = v_uid
    RETURNING next_invoice_number - 1 INTO v_num;
  INSERT INTO public.invoices (user_id, customer_id, customer_name, number, subtotal, discount, shipping_fee, note)
    VALUES (v_uid, p_customer_id, v_name, v_num, v_sub, p_discount, p_shipping_fee, coalesce(p_note, ''))
    RETURNING id INTO v_id;
  INSERT INTO public.invoice_items (invoice_id, user_id, title, quantity, unit_price, position)
    SELECT v_id, v_uid, it->>'title', (it->>'quantity')::integer, (it->>'unit_price')::bigint, ord::integer
    FROM jsonb_array_elements(p_items) WITH ORDINALITY AS t(it, ord);
  RETURN v_id;
END $$;

-- Today's desk: what was sold today and what is waiting.
CREATE FUNCTION public.dashboard()
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  WITH mine AS (SELECT * FROM public.invoices WHERE user_id = auth.uid()),
  today AS (SELECT (now() AT TIME ZONE 'Asia/Tehran')::date AS d),
  days AS (SELECT generate_series((SELECT d FROM today) - 6, (SELECT d FROM today), interval '1 day')::date AS day)
  SELECT jsonb_build_object(
    'today_total', (SELECT coalesce(sum(total), 0) FROM mine WHERE status = 'paid' AND (paid_at AT TIME ZONE 'Asia/Tehran')::date = (SELECT d FROM today)),
    'today_count', (SELECT count(*) FROM mine WHERE status = 'paid' AND (paid_at AT TIME ZONE 'Asia/Tehran')::date = (SELECT d FROM today)),
    'unpaid_count', (SELECT count(*) FROM mine WHERE status = 'unpaid'),
    'unpaid_total', (SELECT coalesce(sum(total), 0) FROM mine WHERE status = 'unpaid'),
    'claimed_count', (SELECT count(*) FROM mine WHERE status = 'claimed'),
    'claimed_total', (SELECT coalesce(sum(total), 0) FROM mine WHERE status = 'claimed'),
    'to_ship_count', (SELECT count(*) FROM mine WHERE status = 'paid' AND ship_status IN ('none','preparing')),
    'in_transit_count', (SELECT count(*) FROM mine WHERE status = 'paid' AND ship_status = 'shipped'),
    'has_sample', (SELECT EXISTS (SELECT 1 FROM mine WHERE is_sample) OR EXISTS (SELECT 1 FROM public.customers WHERE user_id = auth.uid() AND is_sample)),
    'invoice_total_count', (SELECT count(*) FROM mine),
    'week', (SELECT jsonb_agg(jsonb_build_object('day', d.day, 'total',
        (SELECT coalesce(sum(total), 0) FROM mine WHERE status = 'paid' AND (paid_at AT TIME ZONE 'Asia/Tehran')::date = d.day)) ORDER BY d.day) FROM days d)
  );
$$;

-- Sales report for a period (paid invoices, by payment time).
CREATE FUNCTION public.sales_report(p_from timestamptz, p_to timestamptz)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  WITH paid AS (
    SELECT * FROM public.invoices
    WHERE user_id = auth.uid() AND status = 'paid' AND paid_at >= p_from AND paid_at < p_to
  )
  SELECT jsonb_build_object(
    'total', (SELECT coalesce(sum(total), 0) FROM paid),
    'count', (SELECT count(*) FROM paid),
    'shipping_total', (SELECT coalesce(sum(shipping_fee), 0) FROM paid),
    'discount_total', (SELECT coalesce(sum(discount), 0) FROM paid),
    'customer_count', (SELECT count(DISTINCT customer_name) FROM paid),
    'open_total', (SELECT coalesce(sum(total), 0) FROM public.invoices
        WHERE user_id = auth.uid() AND status IN ('unpaid','claimed') AND created_at >= p_from AND created_at < p_to),
    'days', coalesce((SELECT jsonb_agg(jsonb_build_object('day', day, 'total', total) ORDER BY day) FROM (
        SELECT (paid_at AT TIME ZONE 'Asia/Tehran')::date AS day, sum(total) AS total FROM paid GROUP BY 1) s), '[]'::jsonb),
    'top_customers', coalesce((SELECT jsonb_agg(jsonb_build_object('name', customer_name, 'total', total, 'count', cnt) ORDER BY total DESC) FROM (
        SELECT customer_name, sum(total) AS total, count(*) AS cnt FROM paid GROUP BY 1 ORDER BY 2 DESC LIMIT 5) s), '[]'::jsonb),
    'top_products', coalesce((SELECT jsonb_agg(jsonb_build_object('title', title, 'quantity', qty, 'total', total) ORDER BY total DESC) FROM (
        SELECT it.title, sum(it.quantity) AS qty, sum(it.quantity * it.unit_price) AS total
        FROM public.invoice_items it JOIN paid p ON p.id = it.invoice_id GROUP BY 1 ORDER BY 3 DESC LIMIT 5) s), '[]'::jsonb)
  );
$$;

-- Example data the seller can load and clear with one tap.
CREATE FUNCTION public.add_sample_data()
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_cids uuid[] := '{}';
  v_cid uuid;
  v_inv uuid;
  v_num integer;
  v_sub bigint;
  v_at timestamptz;
  i integer;
  a integer;
  b integer;
  c_names text[] := ARRAY['نگار احمدی','سارا محمدی','مهسا کریمی','الهام رضایی','زهرا موسوی'];
  c_phones text[] := ARRAY['09121234567','09351112233','09194445566','09127778899','09360001122'];
  c_igs text[] := ARRAY['negar.ahmadi','sara_mhmdi','mahsa.krm','elham.rezaei','zahra_mousavi'];
  c_cities text[] := ARRAY['تهران','اصفهان','شیراز','مشهد','تبریز'];
  c_addrs text[] := ARRAY['سعادت‌آباد، خیابان سرو غربی، پلاک ۱۲، واحد ۳','خیابان چهارباغ بالا، کوچه ۸، پلاک ۴۱','بلوار معالی‌آباد، کوچه ۱۵، پلاک ۷','بلوار وکیل‌آباد، وکیل‌آباد ۲۲، پلاک ۱۹','ولیعصر، خیابان پاستور، پلاک ۶۳'];
  p_names text[] := ARRAY['شال نخی طرح‌دار','کیف چرم دست‌دوز','گردنبند نقره','ست دستبند مهره‌ای','روسری ابریشم'];
  p_prices bigint[] := ARRAY[385000, 1450000, 690000, 240000, 870000];
  d_ago integer[] := ARRAY[20,18,16,13,11,9,7,6,4,3,2,1,1,0,0,0];
  s_pay text[] := ARRAY['paid','paid','paid','paid','paid','paid','paid','paid','paid','paid','paid','paid','claimed','paid','unpaid','unpaid'];
  s_ship text[] := ARRAY['delivered','delivered','delivered','delivered','delivered','delivered','delivered','shipped','shipped','shipped','preparing','none','none','none','none','none'];
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  IF EXISTS (SELECT 1 FROM public.customers WHERE user_id = v_uid AND is_sample) THEN RETURN; END IF;
  INSERT INTO public.profiles (id) VALUES (v_uid) ON CONFLICT (id) DO NOTHING;
  FOR i IN 1..5 LOOP
    INSERT INTO public.customers (user_id, name, phone, instagram, city, address, postal_code, is_sample, created_at)
      VALUES (v_uid, c_names[i], c_phones[i], c_igs[i], c_cities[i], c_addrs[i], (1458800000 + i * 137)::text, true, now() - interval '21 days')
      RETURNING id INTO v_cid;
    v_cids := v_cids || v_cid;
    INSERT INTO public.products (user_id, name, price, is_sample, created_at)
      VALUES (v_uid, p_names[i], p_prices[i], true, now() - interval '21 days' + i * interval '1 minute');
  END LOOP;
  FOR i IN 1..16 LOOP
    a := (i % 5) + 1;
    b := ((i + 2) % 5) + 1;
    v_at := now() - d_ago[i] * interval '1 day' - ((i * 37) % 180) * interval '1 minute';
    v_sub := p_prices[a] * (1 + i % 2) + CASE WHEN i % 3 = 0 THEN p_prices[b] ELSE 0 END;
    UPDATE public.profiles SET next_invoice_number = next_invoice_number + 1 WHERE id = v_uid
      RETURNING next_invoice_number - 1 INTO v_num;
    INSERT INTO public.invoices (user_id, customer_id, customer_name, number, status, subtotal, discount, shipping_fee,
        payment_ref, claimed_at, paid_at, ship_status, carrier, tracking_code, shipped_at, delivered_at, is_sample, created_at)
      VALUES (v_uid, v_cids[((i * 3) % 5) + 1], c_names[((i * 3) % 5) + 1], v_num, s_pay[i], v_sub,
        CASE WHEN i % 4 = 0 THEN 20000 ELSE 0 END, 45000,
        CASE WHEN s_pay[i] = 'claimed' THEN '۴۸۲۱' ELSE '' END,
        CASE WHEN s_pay[i] = 'claimed' THEN v_at + interval '20 minutes' END,
        CASE WHEN s_pay[i] = 'paid' THEN v_at + interval '25 minutes' END,
        s_ship[i],
        CASE WHEN s_ship[i] IN ('shipped','delivered') THEN CASE WHEN i % 4 = 1 THEN 'tipax' ELSE 'post' END ELSE '' END,
        CASE WHEN s_ship[i] IN ('shipped','delivered') THEN (221040310000000000 + i * 7919331)::text ELSE '' END,
        CASE WHEN s_ship[i] IN ('shipped','delivered') THEN v_at + interval '1 day' END,
        CASE WHEN s_ship[i] = 'delivered' THEN v_at + interval '4 days' END,
        true, v_at)
      RETURNING id INTO v_inv;
    INSERT INTO public.invoice_items (invoice_id, user_id, title, quantity, unit_price, position)
      VALUES (v_inv, v_uid, p_names[a], 1 + i % 2, p_prices[a], 1);
    IF i % 3 = 0 THEN
      INSERT INTO public.invoice_items (invoice_id, user_id, title, quantity, unit_price, position)
        VALUES (v_inv, v_uid, p_names[b], 1, p_prices[b], 2);
    END IF;
  END LOOP;
END $$;

CREATE FUNCTION public.clear_sample_data()
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.invoices WHERE user_id = auth.uid() AND is_sample;
  DELETE FROM public.customers WHERE user_id = auth.uid() AND is_sample;
  DELETE FROM public.products WHERE user_id = auth.uid() AND is_sample;
END $$;

REVOKE EXECUTE ON FUNCTION public.create_invoice(uuid, jsonb, bigint, bigint, text), public.dashboard(), public.sales_report(timestamptz, timestamptz), public.add_sample_data(), public.clear_sample_data() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_invoice(uuid, jsonb, bigint, bigint, text), public.dashboard(), public.sales_report(timestamptz, timestamptz), public.add_sample_data(), public.clear_sample_data() TO authenticated, service_role;

-- What a customer sees when they open their invoice link. The link's token is the only key.
CREATE FUNCTION public.public_invoice(p_token uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'shop_name', p.shop_name, 'instagram', p.instagram, 'card_number', p.card_number, 'card_holder', p.card_holder,
    'sheba', p.sheba, 'invoice_footer', p.invoice_footer,
    'number', i.number, 'customer_name', i.customer_name, 'status', i.status,
    'subtotal', i.subtotal, 'discount', i.discount, 'shipping_fee', i.shipping_fee, 'total', i.total,
    'note', i.note, 'ship_status', i.ship_status, 'carrier', i.carrier, 'tracking_code', i.tracking_code,
    'created_at', i.created_at,
    'items', coalesce((SELECT jsonb_agg(jsonb_build_object('title', it.title, 'quantity', it.quantity, 'unit_price', it.unit_price) ORDER BY it.position)
        FROM public.invoice_items it WHERE it.invoice_id = i.id), '[]'::jsonb))
  FROM public.invoices i JOIN public.profiles p ON p.id = i.user_id
  WHERE i.public_token = p_token;
$$;

-- The customer says they paid; the seller confirms it in the app.
CREATE FUNCTION public.public_claim_payment(p_token uuid, p_ref text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_done boolean;
BEGIN
  UPDATE public.invoices SET status = 'claimed', payment_ref = left(coalesce(p_ref, ''), 40), claimed_at = now()
    WHERE public_token = p_token AND status = 'unpaid';
  v_done := FOUND;
  RETURN v_done;
END $$;

REVOKE EXECUTE ON FUNCTION public.public_invoice(uuid), public.public_claim_payment(uuid, text) FROM public;
GRANT EXECUTE ON FUNCTION public.public_invoice(uuid), public.public_claim_payment(uuid, text) TO anon, authenticated, service_role;