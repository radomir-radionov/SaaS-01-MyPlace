-- Client ↔ business owner messaging (one thread per client per listing).

CREATE TABLE IF NOT EXISTS public.business_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id INT NOT NULL REFERENCES public.businesses (id) ON DELETE CASCADE,
    client_user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    owner_user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT business_conversations_business_client_unique UNIQUE (business_id, client_user_id)
);

CREATE INDEX IF NOT EXISTS business_conversations_client_updated_idx
    ON public.business_conversations (client_user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS business_conversations_owner_updated_idx
    ON public.business_conversations (owner_user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.conversation_messages (
    id BIGSERIAL PRIMARY KEY,
    conversation_id UUID NOT NULL REFERENCES public.business_conversations (id) ON DELETE CASCADE,
    sender_user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    body TEXT NOT NULL CHECK (char_length(body) >= 1 AND char_length(body) <= 2000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS conversation_messages_conversation_created_idx
    ON public.conversation_messages (conversation_id, created_at DESC);

COMMENT ON TABLE public.business_conversations IS 'One messaging thread per signed-in client per business listing.';
COMMENT ON TABLE public.conversation_messages IS 'Messages within a business conversation thread.';

-- RLS (defense in depth; API uses service_role with explicit checks).
ALTER TABLE public.business_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY business_conversations_select_participant ON public.business_conversations
    FOR SELECT
    TO authenticated
    USING (
        auth.uid() = client_user_id
        OR auth.uid() = owner_user_id
    );

CREATE POLICY business_conversations_insert_client ON public.business_conversations
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = client_user_id);

CREATE POLICY business_conversations_update_participant ON public.business_conversations
    FOR UPDATE
    TO authenticated
    USING (
        auth.uid() = client_user_id
        OR auth.uid() = owner_user_id
    )
    WITH CHECK (
        auth.uid() = client_user_id
        OR auth.uid() = owner_user_id
    );

CREATE POLICY conversation_messages_select_participant ON public.conversation_messages
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.business_conversations c
            WHERE c.id = conversation_id
              AND (c.client_user_id = auth.uid() OR c.owner_user_id = auth.uid())
        )
    );

CREATE POLICY conversation_messages_insert_participant ON public.conversation_messages
    FOR INSERT
    TO authenticated
    WITH CHECK (
        sender_user_id = auth.uid()
        AND EXISTS (
            SELECT 1
            FROM public.business_conversations c
            WHERE c.id = conversation_id
              AND (c.client_user_id = auth.uid() OR c.owner_user_id = auth.uid())
        )
    );

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.business_conversations TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.conversation_messages TO service_role;

GRANT SELECT, INSERT, UPDATE ON TABLE public.business_conversations TO authenticated;
GRANT SELECT, INSERT ON TABLE public.conversation_messages TO authenticated;

GRANT USAGE, SELECT ON SEQUENCE public.conversation_messages_id_seq TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.conversation_messages_id_seq TO authenticated;
