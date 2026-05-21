-- Image attachments for conversation messages.

ALTER TABLE public.conversation_messages
    ADD COLUMN IF NOT EXISTS image_url TEXT;

ALTER TABLE public.conversation_messages
    DROP CONSTRAINT IF EXISTS conversation_messages_body_check;

ALTER TABLE public.conversation_messages
    ADD CONSTRAINT conversation_messages_content_check CHECK (
        char_length(body) <= 2000
        AND (
            char_length(trim(body)) >= 1
            OR NULLIF(trim(image_url), '') IS NOT NULL
        )
    );

COMMENT ON COLUMN public.conversation_messages.image_url IS
    'Public URL of an optional image attachment.';

INSERT INTO storage.buckets (id, name, public)
VALUES ('conversation-images', 'conversation-images', true)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

CREATE POLICY conversation_images_select_public
    ON storage.objects FOR SELECT
    TO anon, authenticated
    USING (bucket_id = 'conversation-images');
