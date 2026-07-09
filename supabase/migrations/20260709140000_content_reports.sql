-- Countable content reports for auto-moderation (pending catalog / ban user).
-- Unique per reporter + target so one user cannot stack the threshold alone.

CREATE TABLE IF NOT EXISTS public.content_reports (
  id BIGSERIAL PRIMARY KEY,
  reporter_user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  target_type TEXT NOT NULL
    CHECK (
      target_type IN (
        'product',
        'service',
        'user',
        'message',
        'business_profile'
      )
    ),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS content_reports_reporter_target_uidx
  ON public.content_reports (reporter_user_id, target_type, target_id);

CREATE INDEX IF NOT EXISTS content_reports_target_idx
  ON public.content_reports (target_type, target_id);

COMMENT ON TABLE public.content_reports IS
  'In-app content reports. Distinct reporters per target drive auto pending/ban at threshold.';

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.content_reports TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.content_reports_id_seq TO service_role;

ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS content_reports_api_only ON public.content_reports;
CREATE POLICY content_reports_api_only
  ON public.content_reports
  FOR ALL
  TO authenticated, anon
  USING (false)
  WITH CHECK (false);
