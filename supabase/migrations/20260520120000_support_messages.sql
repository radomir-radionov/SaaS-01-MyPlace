-- Platform support / contact form submissions (review in Supabase dashboard).

CREATE TABLE IF NOT EXISTS public.support_messages (
    id BIGSERIAL PRIMARY KEY,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    user_id UUID REFERENCES auth.users (id) ON DELETE SET NULL,
    locale TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS support_messages_created_at_idx
    ON public.support_messages (created_at DESC);

COMMENT ON TABLE public.support_messages IS 'User-submitted help / contact messages from the app.';
