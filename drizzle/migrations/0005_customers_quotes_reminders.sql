CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY customers_select_own ON public.customers FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY customers_insert_own ON public.customers FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY customers_update_own ON public.customers FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY customers_delete_own ON public.customers FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX customers_user_idx ON public.customers(user_id);

ALTER TABLE public.invoices
  ADD COLUMN customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  ADD COLUMN kind text NOT NULL DEFAULT 'invoice' CHECK (kind IN ('invoice','quote')),
  ADD COLUMN discount numeric(12,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  ADD COLUMN source_quote_number text;

CREATE POLICY invoices_quote_pro_insert ON public.invoices AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (kind = 'invoice' OR public.has_active_pro());

-- Server-assigned numbering per account, so two taps or two devices never share a number.
CREATE OR REPLACE FUNCTION public.assign_document_number()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE prefix text; next_n int;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.kind = OLD.kind THEN NEW.number := OLD.number; RETURN NEW; END IF;
    IF OLD.kind = 'quote' AND NEW.kind = 'invoice' THEN
      NEW.source_quote_number := OLD.number;
    ELSE
      RAISE EXCEPTION 'An invoice cannot be turned back into a quotation';
    END IF;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext(NEW.user_id::text));
  prefix := CASE WHEN NEW.kind = 'quote' THEN 'QUO' ELSE 'INV' END;
  SELECT COALESCE(MAX(substring(number from '(\d+)\s*$')::int), 0) + 1 INTO next_n
    FROM public.invoices WHERE user_id = NEW.user_id AND number LIKE prefix || '-%';
  NEW.number := prefix || '-' || lpad(next_n::text, 4, '0');
  RETURN NEW;
END $$;
CREATE TRIGGER invoices_assign_number BEFORE INSERT OR UPDATE OF kind, number ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.assign_document_number();

CREATE OR REPLACE FUNCTION public.quote_never_paid()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.kind = 'quote' AND NEW.status = 'paid' THEN
    RAISE EXCEPTION 'Convert the quotation to an invoice before marking it paid';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER invoices_quote_never_paid BEFORE INSERT OR UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.quote_never_paid();

CREATE TABLE public.reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  message text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.reminders TO authenticated;
GRANT ALL ON public.reminders TO service_role;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
CREATE POLICY reminders_select_own ON public.reminders FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY reminders_insert_own ON public.reminders FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.invoices i WHERE i.id = invoice_id AND i.user_id = auth.uid()));
CREATE POLICY reminders_delete_own ON public.reminders FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY reminders_pro_insert ON public.reminders AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (public.has_active_pro());
CREATE INDEX reminders_invoice_idx ON public.reminders(invoice_id);

-- Duplicate protection: one saved row per form submission.
ALTER TABLE public.transactions ADD COLUMN client_ref uuid UNIQUE;

CREATE OR REPLACE FUNCTION public.get_invoice_by_token(p_token text)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN inv.id IS NULL THEN NULL ELSE jsonb_build_object(
    'number', inv.number,
    'kind', inv.kind,
    'discount', inv.discount,
    'status', inv.status,
    'issued_on', inv.issued_on,
    'due_on', inv.due_on,
    'client_name', inv.client_name,
    'client_contact', inv.client_contact,
    'notes', inv.notes,
    'business', CASE WHEN bp.user_id IS NULL THEN NULL ELSE jsonb_build_object(
      'trading_name', bp.trading_name, 'phone', bp.phone, 'email', bp.email,
      'address', bp.address, 'vat_number', bp.vat_number) END,
    'items', COALESCE((SELECT jsonb_agg(jsonb_build_object(
        'description', it.description, 'quantity', it.quantity, 'unit_price', it.unit_price)
        ORDER BY it.position, it.created_at)
      FROM public.invoice_items it WHERE it.invoice_id = inv.id), '[]'::jsonb)
  ) END
  FROM public.invoices inv
  LEFT JOIN public.business_profiles bp ON bp.user_id = inv.user_id
  WHERE inv.share_token = p_token
  LIMIT 1;
$function$;