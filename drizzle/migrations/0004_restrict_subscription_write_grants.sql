REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.subscriptions FROM authenticated, anon;
REVOKE SELECT ON public.subscriptions FROM anon;
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
COMMENT ON COLUMN public.subscriptions.user_id IS 'Plain application-owned user UUID. Clients have read-own access only; no subscription self-service mutations.';