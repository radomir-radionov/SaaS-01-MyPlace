-- Squashed moderation / abuse tables (final state).
-- Rate limits + content reports for Route Handler abuse protection and auto-moderation.
-- Generated: 2026-08-05

-- ---------------------------------------------------------------------------
-- API rate limits
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL,
  count INTEGER NOT NULL DEFAULT 1 CHECK (count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.api_rate_limits IS
  'Fixed-window counters for custom abuse protection in Route Handlers.';

CREATE OR REPLACE FUNCTION public.check_api_rate_limit(
  p_bucket_key TEXT,
  p_window_seconds INTEGER,
  p_max_count INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_window_start TIMESTAMPTZ;
  v_count INTEGER;
BEGIN
  IF p_bucket_key IS NULL OR length(trim(p_bucket_key)) = 0 THEN
    RETURN true;
  END IF;

  IF p_window_seconds IS NULL OR p_window_seconds <= 0 THEN
    RETURN true;
  END IF;

  IF p_max_count IS NULL OR p_max_count <= 0 THEN
    RETURN false;
  END IF;

  SELECT window_start, count
  INTO v_window_start, v_count
  FROM public.api_rate_limits
  WHERE bucket_key = p_bucket_key
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.api_rate_limits (bucket_key, window_start, count)
    VALUES (p_bucket_key, v_now, 1);
    RETURN true;
  END IF;

  IF v_window_start + make_interval(secs => p_window_seconds) <= v_now THEN
    UPDATE public.api_rate_limits
    SET window_start = v_now,
        count = 1,
        updated_at = v_now
    WHERE bucket_key = p_bucket_key;
    RETURN true;
  END IF;

  IF v_count >= p_max_count THEN
    RETURN false;
  END IF;

  UPDATE public.api_rate_limits
  SET count = v_count + 1,
      updated_at = v_now
  WHERE bucket_key = p_bucket_key;

  RETURN true;
END;
$$;

REVOKE ALL ON TABLE public.api_rate_limits FROM PUBLIC;
REVOKE ALL ON FUNCTION public.check_api_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.api_rate_limits TO service_role;
GRANT EXECUTE ON FUNCTION public.check_api_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;

ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS api_rate_limits_api_only ON public.api_rate_limits;
CREATE POLICY api_rate_limits_api_only
  ON public.api_rate_limits
  FOR ALL
  TO authenticated, anon
  USING (false)
  WITH CHECK (false);

-- ---------------------------------------------------------------------------
-- Content reports
-- ---------------------------------------------------------------------------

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
