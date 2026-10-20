-- Business details: one row per user, shown on invoices
CREATE TABLE public.business_profiles (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  trading_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  vat_number text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_profiles TO authenticated;
GRANT ALL ON public.business_profiles TO service_role;
ALTER TABLE public.business_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "business_profiles_select_own" ON public.business_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "business_profiles_insert_own" ON public.business_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "business_profiles_update_own" ON public.business_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "business_profiles_delete_own" ON public.business_profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Invoices
CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  number text NOT NULL,
  client_name text NOT NULL DEFAULT '',
  client_contact text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','paid')),
  issued_on date NOT NULL DEFAULT CURRENT_DATE,
  due_on date,
  share_token text NOT NULL UNIQUE,
  transaction_id uuid REFERENCES public.transactions(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoices TO authenticated;
GRANT ALL ON public.invoices TO service_role;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "invoices_select_own" ON public.invoices FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "invoices_insert_own" ON public.invoices FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "invoices_update_own" ON public.invoices FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "invoices_delete_own" ON public.invoices FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX invoices_user_created_idx ON public.invoices (user_id, created_at DESC);

-- Invoice line items
CREATE TABLE public.invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  description text NOT NULL DEFAULT '',
  quantity numeric(12,2) NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  unit_price numeric(12,2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoice_items TO authenticated;
GRANT ALL ON public.invoice_items TO service_role;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "invoice_items_select_own" ON public.invoice_items FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "invoice_items_insert_own" ON public.invoice_items FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "invoice_items_update_own" ON public.invoice_items FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "invoice_items_delete_own" ON public.invoice_items FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX invoice_items_invoice_idx ON public.invoice_items (invoice_id);

-- Stock / inventory
CREATE TABLE public.inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  product_name text NOT NULL,
  quantity numeric(12,2) NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  cost_price numeric(12,2) NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
  selling_price numeric(12,2) NOT NULL DEFAULT 0 CHECK (selling_price >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.inventory_items TO authenticated;
GRANT ALL ON public.inventory_items TO service_role;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "inventory_items_select_own" ON public.inventory_items FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "inventory_items_insert_own" ON public.inventory_items FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "inventory_items_update_own" ON public.inventory_items FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "inventory_items_delete_own" ON public.inventory_items FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX inventory_items_user_idx ON public.inventory_items (user_id, created_at DESC);

-- Read-only invoice lookup for a share link (token is unguessable)
CREATE OR REPLACE FUNCTION public.get_invoice_by_token(p_token text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE WHEN inv.id IS NULL THEN NULL ELSE jsonb_build_object(
    'number', inv.number,
    'status', inv.status,
    'issued_on', inv.issued_on,
    'due_on', inv.due_on,
    'client_name', inv.client_name,
    'client_contact', inv.client_contact,
    'notes', inv.notes,
    'business', CASE WHEN bp.user_id IS NULL THEN NULL ELSE jsonb_build_object(
      'trading_name', bp.trading_name,
      'phone', bp.phone,
      'email', bp.email,
      'address', bp.address,
      'vat_number', bp.vat_number) END,
    'items', COALESCE((SELECT jsonb_agg(jsonb_build_object(
        'description', it.description,
        'quantity', it.quantity,
        'unit_price', it.unit_price)
        ORDER BY it.position, it.created_at)
      FROM public.invoice_items it WHERE it.invoice_id = inv.id), '[]'::jsonb)
  ) END
  FROM public.invoices inv
  LEFT JOIN public.business_profiles bp ON bp.user_id = inv.user_id
  WHERE inv.share_token = p_token
  LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION public.get_invoice_by_token(text) TO anon, authenticated;
GRANT ALL ON FUNCTION public.get_invoice_by_token(text) TO service_role;