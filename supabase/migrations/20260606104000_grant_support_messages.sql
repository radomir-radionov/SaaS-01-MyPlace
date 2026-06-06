-- Ensure API roles used in CI can write support contact submissions.
-- Local environments may work with broader privileges; CI should be explicit.

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.support_messages
    TO service_role;

GRANT USAGE, SELECT ON SEQUENCE public.support_messages_id_seq
    TO service_role;
