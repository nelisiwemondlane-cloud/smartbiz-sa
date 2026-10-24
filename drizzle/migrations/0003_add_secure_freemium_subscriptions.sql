CREATE TABLE public.subscriptions (
 user_id uuid PRIMARY KEY,
 plan_type text NOT NULL DEFAULT 'free' CHECK (plan_type IN ('free','pro')),
 status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','canceled','past_due')),
 current_period_end timestamptz,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY subscriptions_read_own ON public.subscriptions FOR SELECT TO authenticated USING (user_id = auth.uid());
COMMENT ON TABLE public.subscriptions IS 'Only trusted payment verification or privileged administration may write subscriptions. Missing row means Free; never activate from a checkout return URL.';
CREATE FUNCTION public.has_active_pro() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT EXISTS (SELECT 1 FROM public.subscriptions s WHERE s.user_id = auth.uid() AND s.plan_type = 'pro' AND s.status = 'active' AND s.current_period_end > now());
$$;
REVOKE ALL ON FUNCTION public.has_active_pro() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_active_pro() TO authenticated;
CREATE POLICY inventory_pro_insert ON public.inventory_items AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (public.has_active_pro());
CREATE POLICY inventory_pro_update ON public.inventory_items AS RESTRICTIVE FOR UPDATE TO authenticated USING (public.has_active_pro()) WITH CHECK (public.has_active_pro());
CREATE POLICY inventory_pro_delete ON public.inventory_items AS RESTRICTIVE FOR DELETE TO authenticated USING (public.has_active_pro());
ALTER TABLE public.inventory_items ADD COLUMN low_stock_threshold numeric NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0);
CREATE FUNCTION public.invoice_export_allowed(p_token text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT EXISTS (SELECT 1 FROM public.invoices i JOIN public.subscriptions s ON s.user_id = i.user_id WHERE i.share_token = p_token AND s.plan_type = 'pro' AND s.status = 'active' AND s.current_period_end > now());
$$;
REVOKE ALL ON FUNCTION public.invoice_export_allowed(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.invoice_export_allowed(text) TO anon, authenticated;
COMMENT ON FUNCTION public.invoice_export_allowed(text) IS 'Token-scoped export affordance permission only; does not grant invoice table access.';