-- Server-side API rate limiting (service role only; used by Route Handlers).

CREATE TABLE IF NOT EXISTS public.api_rate_limits (
    bucket_key text PRIMARY KEY,
    window_start timestamptz NOT NULL,
    count integer NOT NULL DEFAULT 1 CHECK (count >= 0),
    updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.api_rate_limits IS
    'Fixed-window counters for custom abuse protection in Route Handlers.';

CREATE OR REPLACE FUNCTION public.check_api_rate_limit(
    p_bucket_key text,
    p_window_seconds integer,
    p_max_count integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_now timestamptz := now();
    v_window_start timestamptz;
    v_count integer;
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
REVOKE ALL ON FUNCTION public.check_api_rate_limit(text, integer, integer) FROM PUBLIC;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.api_rate_limits TO service_role;
GRANT EXECUTE ON FUNCTION public.check_api_rate_limit(text, integer, integer) TO service_role;

ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;
