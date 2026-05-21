-- Per-participant read position for message read receipts.

ALTER TABLE public.business_conversations
    ADD COLUMN IF NOT EXISTS client_last_read_message_id BIGINT
        REFERENCES public.conversation_messages (id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS owner_last_read_message_id BIGINT
        REFERENCES public.conversation_messages (id) ON DELETE SET NULL;

COMMENT ON COLUMN public.business_conversations.client_last_read_message_id IS
    'Latest message id the client has seen in this thread.';
COMMENT ON COLUMN public.business_conversations.owner_last_read_message_id IS
    'Latest message id the owner has seen in this thread.';
