-- api_rate_limits is service_role-only (Route Handlers). RLS was enabled without
-- policies, which triggers the "RLS Enabled No Policy" advisor. Explicit deny-all
-- for anon/authenticated documents intent; service_role bypasses RLS.

ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS api_rate_limits_api_only ON public.api_rate_limits;
CREATE POLICY api_rate_limits_api_only
  ON public.api_rate_limits
  FOR ALL
  TO authenticated, anon
  USING (false)
  WITH CHECK (false);
