-- Link a shopper request line to a conversation thread (shared by client and owner UIs).

ALTER TABLE public.business_conversations
    ADD COLUMN IF NOT EXISTS requested_item_kind TEXT
        CHECK (requested_item_kind IS NULL OR requested_item_kind IN ('service', 'product')),
    ADD COLUMN IF NOT EXISTS requested_item_id INT;

COMMENT ON COLUMN public.business_conversations.requested_item_kind IS
    'Catalog kind the client is discussing in this thread.';
COMMENT ON COLUMN public.business_conversations.requested_item_id IS
    'Catalog item id the client is discussing in this thread.';
